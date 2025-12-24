import axios from 'axios';
import { ENV } from '../config/env';

// Use environment configuration
const ACCESS_TOKEN = ENV.TMDB_ACCESS_TOKEN;
const BASE_URL = ENV.TMDB_BASE_URL;
const IMAGE_BASE_URL = ENV.TMDB_IMAGE_BASE_URL;

// Debug environment configuration
console.log('TMDB API Configuration:', {
  hasAccessToken: !!ACCESS_TOKEN,
  baseUrl: BASE_URL,
  imageBaseUrl: IMAGE_BASE_URL,
  enableRealApi: ENV.ENABLE_REAL_API
});

// Create axios instance with v4 authentication
const tmdbApi = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Authorization': `Bearer ${ACCESS_TOKEN}`,
    'Content-Type': 'application/json',
  },
});

// Image size configurations
export const IMAGE_SIZES = {
  poster: {
    small: 'w185',
    medium: 'w342',
    large: 'w500',
    original: 'original',
  },
  backdrop: {
    small: 'w300',
    medium: 'w780',
    large: 'w1280',
    original: 'original',
  },
  profile: {
    small: 'w45',
    medium: 'w185',
    large: 'h632',
    original: 'original',
  },
};

// Helper function to get full image URL
export const getImageUrl = (path: string, size: string, type: 'poster' | 'backdrop' | 'profile' = 'poster') => {
  if (!path) {
    console.log('TMDB API Debug - No path provided for image URL');
    return null;
  }
  
  // If path is already a full URL, return it as is
  if (path.startsWith('http')) {
    console.log('TMDB API Debug - Path is already a full URL:', path);
    return path;
  }
  
  // Ensure path starts with '/' if it doesn't already
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const fullUrl = `${IMAGE_BASE_URL}/${size}${cleanPath}`;
  
  console.log('TMDB API Debug - Constructed image URL:', {
    path,
    cleanPath,
    size,
    type,
    fullUrl,
    imageBaseUrl: IMAGE_BASE_URL
  });
  return fullUrl;
};

// Helper function to format movie data
const formatMovie = (movie: any) => ({
  id: movie.id.toString(),
  title: movie.title,
  year: new Date(movie.release_date).getFullYear(),
  rating: movie.vote_average,
  genre: movie.genre_ids || [], // We'll need to map these to genre names
  director: '', // TMDB doesn't provide director in search results, need separate call
  poster: getImageUrl(movie.poster_path, IMAGE_SIZES.poster.medium),
  backdrop: getImageUrl(movie.backdrop_path, IMAGE_SIZES.backdrop.medium),
  runtime: '', // Need separate call for runtime
  overview: movie.overview,
  releaseDate: movie.release_date,
  voteCount: movie.vote_count,
  popularity: movie.popularity,
});

// Helper function to format person data
const formatPerson = (person: any) => ({
  id: person.id.toString(),
  name: person.name,
  knownFor: person.known_for_department,
  profile: getImageUrl(person.profile_path, IMAGE_SIZES.profile.medium),
  popularity: person.popularity,
  knownForTitles: Array.isArray(person.known_for)


    ? person.known_for.slice(0, 2).map((work: any) => work.title || work.name).filter(Boolean)
    : [],
});



// Helper function to find movie ID by title (for debugging)
export const findMovieIdByTitle = async (title: string) => {
  try {
    console.log(`TMDB API - Finding ID for movie: "${title}"`);
    const result = await searchMovies(title, 1);
    
    if (result.movies.length > 0) {
      const movie = result.movies[0];
      console.log(`TMDB API - Found movie ID: ${movie.id} for "${movie.title}" (${movie.year})`);
      return {
        id: movie.id,
        title: movie.title,
        year: movie.year,
        poster: movie.poster
      };
    } else {
      console.log(`TMDB API - No movies found for "${title}"`);
      return null;
    }
  } catch (error) {
    console.error('TMDB API - Error finding movie ID:', error);
    return null;
  }
};

// Helper function to format TV show data
const formatTVShow = (show: any) => ({
  id: show.id.toString(),
  title: show.name,
  year: new Date(show.first_air_date).getFullYear(),
  rating: show.vote_average,
  genre: show.genre_ids || [],
  creator: '', // We'll need to map these to creator names
  poster: getImageUrl(show.poster_path, IMAGE_SIZES.poster.medium),
  backdrop: getImageUrl(show.backdrop_path, IMAGE_SIZES.backdrop.medium),
  runtime: '', // Need separate call for runtime
  overview: show.overview,
  firstAirDate: show.first_air_date,
  voteCount: show.vote_count,
  popularity: show.popularity,
  numberOfSeasons: show.number_of_seasons || 0,
  numberOfEpisodes: show.number_of_episodes || 0,
});

// API Functions

// Search movies
export const searchMovies = async (query: string, page: number = 1) => {
  try {
    console.log('TMDB API: Searching for movies with query:', query);
    console.log('TMDB API: Using access token:', ACCESS_TOKEN ? 'Present' : 'Missing');
    
    const response = await tmdbApi.get('/search/movie', {
      params: {
        query,
        page,
        include_adult: false,
      },
    });

    console.log('TMDB API: Response received:', {
      status: response.status,
      resultsCount: response.data.results?.length || 0,
      totalResults: response.data.total_results
    });

    // Get director information for each movie
    const moviesWithDirectors = await Promise.all(
      response.data.results.slice(0, 10).map(async (movie: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/movie/${movie.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const director = detailsResponse.data.credits?.crew?.find((person: any) => person.job === 'Director');
          return {
            ...formatMovie(movie),
            director: director?.name || 'Unknown Director',
          };
        } catch (error) {
          console.error(`Error fetching director for movie ${movie.id}:`, error);
          return {
            ...formatMovie(movie),
            director: 'Unknown Director',
          };
        }
      })
    );

    return {
      movies: moviesWithDirectors,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error searching movies:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      response: (error as any)?.response?.data
    });
    throw error;
  }
};

// Get trending movies
export const getTrendingMovies = async (timeWindow: 'day' | 'week' = 'week', page: number = 1) => {
  try {
    const response = await tmdbApi.get(`/trending/movie/${timeWindow}`, {
      params: { page },
    });

    // Get director information for each movie
    const moviesWithDirectors = await Promise.all(
      response.data.results.slice(0, 18).map(async (movie: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/movie/${movie.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const director = detailsResponse.data.credits?.crew?.find((person: any) => person.job === 'Director');
          return {
            ...formatMovie(movie),
            director: director?.name || 'Unknown Director',
          };
        } catch (error) {
          console.error(`Error fetching director for movie ${movie.id}:`, error);
          return {
            ...formatMovie(movie),
            director: 'Unknown Director',
          };
        }
      })
    );

    return {
      movies: moviesWithDirectors,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error getting trending movies:', error);
    throw error;
  }
};

// Get movie details (including director and runtime)
export const getMovieDetails = async (movieId: string) => {
  try {
    const response = await tmdbApi.get(`/movie/${movieId}`, {
      params: {
        append_to_response: 'credits,videos,images,reviews,similar,external_ids',
      },
    });

    const movie = response.data;
    const director = movie.credits?.crew?.find((person: any) => person.job === 'Director');
    const genres = movie.genres?.map((genre: any) => genre.name) || [];
    const cast = movie.credits?.cast?.slice(0, 10).map((person: any) => ({
      id: person.id.toString(),
      name: person.name,
      character: person.character,
      photo: getImageUrl(person.profile_path, IMAGE_SIZES.profile.medium),
      knownFor: person.known_for_department,
    })) || [];
    const crew = movie.credits?.crew?.slice(0, 10).map((person: any) => ({
      id: person.id.toString(),
      name: person.name,
      role: person.job,
      photo: getImageUrl(person.profile_path, IMAGE_SIZES.profile.medium),
    })) || [];
    const trailer = movie.videos?.results?.find((video: any) => 
      video.type === 'Trailer' && video.site === 'YouTube'
    );
    const similarMovies = movie.similar?.results?.slice(0, 10).map(formatMovie) || [];

    return {
      ...formatMovie(movie),
      director: director?.name || '',
      directorId: director?.id?.toString() || null,
      runtime: movie.runtime || '',
      genre: genres,
      budget: movie.budget ? `$${(movie.budget / 1000000).toFixed(1)}M` : '',
      revenue: movie.revenue ? `$${(movie.revenue / 1000000).toFixed(1)}M` : '',
      status: movie.status,
      tagline: movie.tagline,
      cast,
      crew,
      trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
      similarMovies,
      overview: movie.overview,
      voteCount: movie.vote_count,
      popularity: movie.popularity,
      releaseDate: movie.release_date,
      productionCompanies: movie.production_companies?.map((company: any) => company.name) || [],
      spokenLanguages: movie.spoken_languages?.map((lang: any) => lang.english_name) || [],
      backdrop: getImageUrl(movie.backdrop_path, IMAGE_SIZES.backdrop.large),
      poster: getImageUrl(movie.poster_path, IMAGE_SIZES.poster.large),
      // Collection/Franchise data
      belongsToCollection: movie.belongs_to_collection ? {
        id: movie.belongs_to_collection.id,
        name: movie.belongs_to_collection.name,
        poster: getImageUrl(movie.belongs_to_collection.poster_path, IMAGE_SIZES.poster.medium),
        backdrop: getImageUrl(movie.belongs_to_collection.backdrop_path, IMAGE_SIZES.backdrop.large),
      } : null,
      // Technical Details
      originalLanguage: movie.original_language,
      productionCountries: movie.production_countries?.map((country: any) => country.name) || [],
      filmingLocations: movie.production_countries?.map((country: any) => country.name) || [], // TMDb doesn't provide specific filming locations
      aspectRatio: '2.39:1', // Mock data - TMDb doesn't provide this
      // Awards & Recognition (Mock data since TMDb doesn't provide awards)
      awards: {
        academyAwards: {
          nominations: movie.vote_average > 7.5 ? Math.floor(Math.random() * 5) + 1 : 0,
          wins: movie.vote_average > 8.0 ? Math.floor(Math.random() * 3) + 1 : 0,
        },
        goldenGlobes: {
          nominations: movie.vote_average > 7.0 ? Math.floor(Math.random() * 4) + 1 : 0,
          wins: movie.vote_average > 7.5 ? Math.floor(Math.random() * 2) + 1 : 0,
        },
        criticsChoice: {
          nominations: movie.vote_average > 6.5 ? Math.floor(Math.random() * 6) + 1 : 0,
          wins: movie.vote_average > 7.0 ? Math.floor(Math.random() * 3) + 1 : 0,
        },
        filmFestivals: movie.vote_average > 7.0 ? ['Cannes Film Festival', 'Sundance Film Festival'] : [],
      },
      // External IDs for additional data sources
      externalIds: movie.external_ids || {},
    };
  } catch (error) {
    console.error('Error getting movie details:', error);
    throw error;
  }
};

// Get collection details (all movies in a franchise/collection)
export const getCollectionDetails = async (collectionId: number) => {
  try {
    const response = await tmdbApi.get(`/collection/${collectionId}`);
    const collection = response.data;
    
    // Format all movies in the collection
    const collectionMovies = (collection.parts || []).map((movie: any) => ({
      ...formatMovie(movie),
      director: '', // Would need separate call for director
    }));
    
    return {
      id: collection.id,
      name: collection.name,
      overview: collection.overview,
      poster: getImageUrl(collection.poster_path, IMAGE_SIZES.poster.large),
      backdrop: getImageUrl(collection.backdrop_path, IMAGE_SIZES.backdrop.large),
      movies: collectionMovies.sort((a: any, b: any) => {
        // Sort by release date
        const dateA = a.releaseDate ? new Date(a.releaseDate).getTime() : 0;
        const dateB = b.releaseDate ? new Date(b.releaseDate).getTime() : 0;
        return dateA - dateB;
      }),
    };
  } catch (error) {
    console.error('Error getting collection details:', error);
    throw error;
  }
};

// Get movie recommendations
export const getMovieRecommendations = async (movieId: string, page: number = 1) => {
  try {
    const response = await tmdbApi.get(`/movie/${movieId}/recommendations`, {
      params: { page },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error getting movie recommendations:', error);
    throw error;
  }
};

// Search people (actors, directors)
export const searchPeople = async (query: string, page: number = 1) => {
  try {
    const response = await tmdbApi.get('/search/person', {
      params: {
        query,
        page,
        include_adult: false,
      },
    });

    // Get biography information for each person
    const peopleWithBios = await Promise.all(
      response.data.results.slice(0, 10).map(async (person: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/person/${person.id}`);
          
          return {
            ...formatPerson(person),
            biography: detailsResponse.data.biography || 'No biography available',
          };
        } catch (error) {
          console.error(`Error fetching biography for person ${person.id}:`, error);
          return {
            ...formatPerson(person),
            biography: 'No biography available',
          };
        }
      })
    );

    return {
      people: peopleWithBios,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error searching people:', error);
    throw error;
  }
};

// Get person details
export const getPersonDetails = async (personId: string) => {
  try {
    const response = await tmdbApi.get(`/person/${personId}`, {
      params: {
        append_to_response: 'movie_credits,tv_credits,external_ids,images,videos',
      },
    });

    const person = response.data;
    
    // Determine what type of filmography to show based on known_for_department
    const knownForDepartment = person.known_for_department;
    
    let combinedFilmography = [];
    
    if (knownForDepartment === 'Directing') {
      // For directors, show only directing credits
      const movieDirectingCredits = person.movie_credits?.crew?.filter((movie: any) => 
        movie.job === 'Director'
      ).map((movie: any) => ({
        id: movie.id.toString(),
        title: movie.title,
        poster: getImageUrl(movie.poster_path, IMAGE_SIZES.poster.small),
        year: movie.release_date ? new Date(movie.release_date).getFullYear() : 'Unknown',
        role: 'Director',
        mediaType: 'movie',
        popularity: movie.popularity || 0,
      })) || [];

      const tvDirectingCredits = person.tv_credits?.crew?.filter((show: any) => 
        show.job === 'Director'
      ).map((show: any) => ({
        id: show.id.toString(),
        title: show.name,
        poster: getImageUrl(show.poster_path, IMAGE_SIZES.poster.small),
        year: show.first_air_date ? new Date(show.first_air_date).getFullYear() : 'Unknown',
        role: 'Director',
        mediaType: 'tv',
        popularity: show.popularity || 0,
      })) || [];

      combinedFilmography = [...movieDirectingCredits, ...tvDirectingCredits]
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 15);
        
    } else if (knownForDepartment === 'Acting') {
      // For actors, show only acting credits (filter out "Self" appearances)
      const movieActingCredits = person.movie_credits?.cast?.filter((movie: any) => 
        movie.character && movie.character.toLowerCase() !== 'self'
      ).map((movie: any) => ({
        id: movie.id.toString(),
        title: movie.title,
        poster: getImageUrl(movie.poster_path, IMAGE_SIZES.poster.small),
        year: movie.release_date ? new Date(movie.release_date).getFullYear() : 'Unknown',
        role: movie.character || 'Actor',
        mediaType: 'movie',
        popularity: movie.popularity || 0,
      })) || [];

      const tvActingCredits = person.tv_credits?.cast?.filter((show: any) => 
        show.character && show.character.toLowerCase() !== 'self'
      ).map((show: any) => ({
        id: show.id.toString(),
        title: show.name,
        poster: getImageUrl(show.poster_path, IMAGE_SIZES.poster.small),
        year: show.first_air_date ? new Date(show.first_air_date).getFullYear() : 'Unknown',
        role: show.character || 'Actor',
        mediaType: 'tv',
        popularity: show.popularity || 0,
      })) || [];

      combinedFilmography = [...movieActingCredits, ...tvActingCredits]
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 15);
        
    } else if (knownForDepartment === 'Writing') {
      // For writers, show only writing credits
      const movieWritingCredits = person.movie_credits?.crew?.filter((movie: any) => 
        movie.job === 'Writer' || movie.job === 'Screenplay' || movie.job === 'Story' || movie.job === 'Novel'
      ).map((movie: any) => ({
        id: movie.id.toString(),
        title: movie.title,
        poster: getImageUrl(movie.poster_path, IMAGE_SIZES.poster.small),
        year: movie.release_date ? new Date(movie.release_date).getFullYear() : 'Unknown',
        role: movie.job || 'Writer',
        mediaType: 'movie',
        popularity: movie.popularity || 0,
      })) || [];

      const tvWritingCredits = person.tv_credits?.crew?.filter((show: any) => 
        show.job === 'Writer' || show.job === 'Screenplay' || show.job === 'Story' || show.job === 'Novel'
      ).map((show: any) => ({
        id: show.id.toString(),
        title: show.name,
        poster: getImageUrl(show.poster_path, IMAGE_SIZES.poster.small),
        year: show.first_air_date ? new Date(show.first_air_date).getFullYear() : 'Unknown',
        role: show.job || 'Writer',
        mediaType: 'tv',
        popularity: show.popularity || 0,
      })) || [];

      combinedFilmography = [...movieWritingCredits, ...tvWritingCredits]
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 15);
        
    } else {
      // For other departments (Production, etc.), show relevant crew credits
      const movieCrewCredits = person.movie_credits?.crew?.map((movie: any) => ({
        id: movie.id.toString(),
        title: movie.title,
        poster: getImageUrl(movie.poster_path, IMAGE_SIZES.poster.small),
        year: movie.release_date ? new Date(movie.release_date).getFullYear() : 'Unknown',
        role: movie.job || 'Crew',
        mediaType: 'movie',
        popularity: movie.popularity || 0,
      })) || [];

      const tvCrewCredits = person.tv_credits?.crew?.map((show: any) => ({
        id: show.id.toString(),
        title: show.name,
        poster: getImageUrl(show.poster_path, IMAGE_SIZES.poster.small),
        year: show.first_air_date ? new Date(show.first_air_date).getFullYear() : 'Unknown',
        role: show.job || 'Crew',
        mediaType: 'tv',
        popularity: show.popularity || 0,
      })) || [];

      combinedFilmography = [...movieCrewCredits, ...tvCrewCredits]
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 15);
    }

    // Get images
    const images = person.images?.profiles?.slice(0, 10).map((image: any) => ({
      url: getImageUrl(image.file_path, IMAGE_SIZES.profile.large),
      aspectRatio: image.aspect_ratio,
    })) || [];

    // Get videos (interviews, behind-the-scenes, etc.)
    const videos = person.videos?.results?.slice(0, 5).map((video: any) => ({
      id: video.id,
      key: video.key,
      name: video.name,
      site: video.site,
      type: video.type,
      official: video.official,
    })) || [];

    // Get social links from external IDs
    const socialLinks = {
      instagram: person.external_ids?.instagram_id ? `https://instagram.com/${person.external_ids.instagram_id}` : null,
      twitter: person.external_ids?.twitter_id ? `https://twitter.com/${person.external_ids.twitter_id}` : null,
      facebook: person.external_ids?.facebook_id ? `https://facebook.com/${person.external_ids.facebook_id}` : null,
      imdb: person.external_ids?.imdb_id ? `https://www.imdb.com/name/${person.external_ids.imdb_id}` : null,
      wikipedia: person.external_ids?.wikipedia_id ? `https://en.wikipedia.org/wiki/${person.external_ids.wikipedia_id}` : null,
      youtube: person.external_ids?.youtube_id ? `https://www.youtube.com/${person.external_ids.youtube_id}` : null,
      tiktok: person.external_ids?.tiktok_id ? `https://www.tiktok.com/@${person.external_ids.tiktok_id}` : null,
    };

    // Calculate career statistics
    const totalMovies = person.movie_credits?.cast?.length || 0;
    const totalTVShows = person.tv_credits?.cast?.length || 0;
    const totalCrewCredits = (person.movie_credits?.crew?.length || 0) + (person.tv_credits?.crew?.length || 0);

    return {
      ...formatPerson(person),
      biography: person.biography,
      birthday: person.birthday,
      deathday: person.deathday,
      placeOfBirth: person.place_of_birth,
      gender: person.gender === 1 ? 'Female' : person.gender === 2 ? 'Male' : 'Other',
      knownForDepartments: person.known_for_department ? [person.known_for_department] : [],
      socialLinks,
      filmography: combinedFilmography,
      crewCredits: [], // Crew credits are now handled in filmography based on department
      images,
      videos,
      careerStats: {
        totalMovies,
        totalTVShows,
        totalCrewCredits,
        totalProjects: totalMovies + totalTVShows + totalCrewCredits,
      },
      // Additional personal info that might be available
      height: person.height || null,
      spouse: person.spouse || null,
      children: person.children || null,
      education: person.education || null,
      nationality: person.nationality || null,
      languages: person.languages || null,
    };
  } catch (error) {
    console.error('Error getting person details:', error);
    throw error;
  }
};

// Get popular movies
export const getPopularMovies = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/movie/popular', {
      params: { page },
    });

    // Get director information for each movie
    const moviesWithDirectors = await Promise.all(
      response.data.results.slice(0, 18).map(async (movie: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/movie/${movie.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const director = detailsResponse.data.credits?.crew?.find((person: any) => person.job === 'Director');
    return {
            ...formatMovie(movie),
            director: director?.name || 'Unknown Director',
    };
  } catch (error) {
          console.error(`Error fetching director for movie ${movie.id}:`, error);
          return {
            ...formatMovie(movie),
            director: 'Unknown Director',
          };
        }
      })
    );

    return {
      movies: moviesWithDirectors,
      totalPages: page1Response.data.total_pages,
      totalResults: page1Response.data.total_results,
    };
  } catch (error) {
    console.error('Error getting top rated movies:', error);
    throw error;
  }
};

// Get top rated movies
export const getTopRatedMovies = async (page: number = 1, customPage1?: number, customPage2?: number, customPage3?: number) => {
  try {
    // Fetch 3 pages to get 60 movies (20 per page)
    // Use custom pages if provided, otherwise use sequential pages starting from 'page'
    const page1 = customPage1 || page;
    const page2 = customPage2 || (page + 1);
    const page3 = customPage3 || (page + 2);
    
    const [page1Response, page2Response, page3Response] = await Promise.all([
      tmdbApi.get('/movie/top_rated', { params: { page: page1 } }),
      tmdbApi.get('/movie/top_rated', { params: { page: page2 } }),
      tmdbApi.get('/movie/top_rated', { params: { page: page3 } }),
    ]);

    // Combine results from all pages
    const allMovies = [
      ...page1Response.data.results,
      ...page2Response.data.results,
      ...page3Response.data.results
    ].slice(0, 60);

    // Get director information for each movie (limit to 60 for performance)
    const moviesWithDirectors = await Promise.all(
      allMovies.slice(0, 60).map(async (movie: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/movie/${movie.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const director = detailsResponse.data.credits?.crew?.find((person: any) => person.job === 'Director');
    return {
            ...formatMovie(movie),
            director: director?.name || 'Unknown Director',
          };
        } catch (error) {
          console.error(`Error fetching director for movie ${movie.id}:`, error);
          return {
            ...formatMovie(movie),
            director: 'Unknown Director',
          };
        }
      })
    );

    return {
      movies: moviesWithDirectors,
      totalPages: page1Response.data.total_pages,
      totalResults: page1Response.data.total_results,
    };
  } catch (error) {
    console.error('Error getting top rated movies:', error);
    throw error;
  }
};

// Get upcoming movies
export const getUpcomingMovies = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/movie/upcoming', {
      params: { page },
    });

    // Get director information for each movie
    const moviesWithDirectors = await Promise.all(
      response.data.results.map(async (movie: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/movie/${movie.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const director = detailsResponse.data.credits?.crew?.find((person: any) => person.job === 'Director');
          const directorName = director?.name?.trim();
          const formattedMovie = formatMovie(movie);
    return {
            ...formattedMovie,
            director: directorName || 'Unknown Director',
          };
        } catch (error) {
          console.error(`Error fetching director for movie ${movie.id}:`, error);
          const formattedMovie = formatMovie(movie);
          return {
            ...formattedMovie,
            director: 'Unknown Director',
          };
        }
      })
    );

    return {
      movies: moviesWithDirectors,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error getting upcoming movies:', error);
    throw error;
  }
};

// Get this year's best movies (highest rated from current year)
export const getThisYearsBestMovies = async (page: number = 1) => {
  try {
    const currentYear = new Date().getFullYear();
    const yearStart = `${currentYear}-01-01`;
    const yearEnd = `${currentYear}-12-31`;
    
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        page,
        sort_by: 'vote_average.desc',
        'primary_release_date.gte': yearStart,
        'primary_release_date.lte': yearEnd,
        'vote_count.gte': 100, // Minimum vote count to ensure quality
        include_adult: false,
        include_video: false,
      },
    });

    // Get director information for each movie
    const moviesWithDirectors = await Promise.all(
      response.data.results.map(async (movie: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/movie/${movie.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const director = detailsResponse.data.credits?.crew?.find((person: any) => person.job === 'Director');
          const directorName = director?.name?.trim();
          const formattedMovie = formatMovie(movie);
          return {
            ...formattedMovie,
            director: directorName || 'Unknown Director',
          };
        } catch (error) {
          console.error(`Error fetching director for movie ${movie.id}:`, error);
          const formattedMovie = formatMovie(movie);
          return {
            ...formattedMovie,
            director: 'Unknown Director',
          };
        }
      })
    );

    return {
      movies: moviesWithDirectors,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error getting this year\'s best movies:', error);
    throw error;
  }
};

// Get genres
export const getGenres = async () => {
  try {
    const response = await tmdbApi.get('/genre/movie/list');
    return response.data.genres;
  } catch (error) {
    console.error('Error getting genres:', error);
    throw error;
  }
};

// Search TV shows
export const searchTVShows = async (query: string, page: number = 1) => {
  try {
    console.log('TMDB API: Searching for TV shows with query:', query);
    
    const response = await tmdbApi.get('/search/tv', {
      params: {
        query,
        page,
        include_adult: false,
      },
    });

    console.log('TMDB API: TV Response received:', {
      status: response.status,
      resultsCount: response.data.results?.length || 0,
      totalResults: response.data.total_results
    });

    // Get creator information for each TV show
    const showsWithCreators = await Promise.all(
      response.data.results.slice(0, 10).map(async (show: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/tv/${show.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const creator = detailsResponse.data.created_by?.[0];
          return {
            ...formatTVShow(show),
            creator: creator?.name || 'Unknown Creator',
            numberOfSeasons: detailsResponse.data.number_of_seasons || 0,
            numberOfEpisodes: detailsResponse.data.number_of_episodes || 0,
          };
        } catch (error) {
          console.error(`Error fetching creator for TV show ${show.id}:`, error);
          return {
            ...formatTVShow(show),
            creator: 'Unknown Creator',
          };
        }
      })
    );

    return {
      tvShows: showsWithCreators,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error searching TV shows:', error);
    throw error;
  }
};

// Get TV show details
export const getTVShowDetails = async (tvId: string) => {
  try {
    const response = await tmdbApi.get(`/tv/${tvId}`, {
      params: {
        append_to_response: 'credits,videos,images,reviews,similar',
      },
    });

    const show = response.data;
    const creator = show.created_by?.[0]?.name || '';
    const genres = show.genres?.map((genre: any) => genre.name) || [];
    const cast = show.credits?.cast?.slice(0, 10).map((person: any) => ({
      id: person.id.toString(),
      name: person.name,
      character: person.character,
      photo: getImageUrl(person.profile_path, IMAGE_SIZES.profile.medium),
      knownFor: person.known_for_department,
    })) || [];
    const crew = show.credits?.crew?.slice(0, 10).map((person: any) => ({
      id: person.id.toString(),
      name: person.name,
      role: person.job,
      photo: getImageUrl(person.profile_path, IMAGE_SIZES.profile.medium),
    })) || [];
    const trailer = show.videos?.results?.find((video: any) => 
      video.type === 'Trailer' && video.site === 'YouTube'
    );
    const similarShows = show.similar?.results?.slice(0, 10).map(formatTVShow) || [];

    return {
      ...formatTVShow(show),
      creator,
      runtime: show.episode_run_time?.[0] ? `${show.episode_run_time[0]}m` : '',
      genre: genres,
      cast,
      crew,
      trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
      similarShows,
      overview: show.overview,
      voteCount: show.vote_count,
      popularity: show.popularity,
      firstAirDate: show.first_air_date,
      lastAirDate: show.last_air_date,
      numberOfSeasons: show.number_of_seasons,
      numberOfEpisodes: show.number_of_episodes,
      status: show.status,
      type: show.type,
      productionCompanies: show.production_companies?.map((company: any) => company.name) || [],
      spokenLanguages: show.spoken_languages?.map((lang: any) => lang.english_name) || [],
      backdrop: getImageUrl(show.backdrop_path, IMAGE_SIZES.backdrop.large),
      poster: getImageUrl(show.poster_path, IMAGE_SIZES.poster.large),
    };
  } catch (error) {
    console.error('Error getting TV show details:', error);
    throw error;
  }
};

// Get TV show seasons information
export const getTVShowSeasons = async (tvId: string) => {
  try {
    const response = await tmdbApi.get(`/tv/${tvId}`);
    const numberOfSeasons = response.data.number_of_seasons;
    
    // Fetch details for each season
    const seasonsPromises = Array.from({ length: numberOfSeasons }, (_, i) => 
      tmdbApi.get(`/tv/${tvId}/season/${i + 1}`)
    );
    
    const seasonsResponses = await Promise.all(seasonsPromises);
    
    const seasons = seasonsResponses.map((seasonResponse, index) => {
      const season = seasonResponse.data;
      return {
        seasonNumber: season.season_number,
        name: season.name,
        overview: season.overview,
        airDate: season.air_date,
        episodeCount: season.episodes?.length || 0,
        poster: getImageUrl(season.poster_path, IMAGE_SIZES.poster.medium),
        episodes: season.episodes?.map((episode: any) => ({
          episodeNumber: episode.episode_number,
          name: episode.name,
          overview: episode.overview,
          airDate: episode.air_date,
          runtime: episode.runtime,
          rating: episode.vote_average,
          still: getImageUrl(episode.still_path, IMAGE_SIZES.backdrop.small),
        })) || [],
      };
    });
    
    return seasons;
  } catch (error) {
    console.error('Error getting TV show seasons:', error);
    return [];
  }
};

// Get search suggestions (autocomplete)
export const getSearchSuggestions = async (query: string) => {
  try {
    if (!query || query.length < 2) {
      return { suggestions: [] };
    }

    console.log('TMDB API: Getting search suggestions for:', query);
    
    // Get suggestions from multiple endpoints
    const [moviesResponse, peopleResponse] = await Promise.all([
      tmdbApi.get('/search/movie', {
        params: {
          query,
          page: 1,
          include_adult: false,
        },
      }),
      tmdbApi.get('/search/person', {
        params: {
          query,
          page: 1,
          include_adult: false,
        },
      }),
    ]);

    // Combine and format suggestions
    const movieSuggestions = moviesResponse.data.results.slice(0, 2).map((movie: any) => ({
      id: `movie_${movie.id}`,
      title: movie.title,
      type: 'Movie',
      year: new Date(movie.release_date).getFullYear(),
      poster: getImageUrl(movie.poster_path, IMAGE_SIZES.poster.small),
    }));



    const peopleSuggestions = peopleResponse.data.results.slice(0, 2).map((person: any) => ({
      id: `person_${person.id}`,
      title: person.name,
      type: 'Person',
      year: person.known_for_department,
      poster: getImageUrl(person.profile_path, IMAGE_SIZES.profile.small),
    }));

    // Combine all suggestions and sort by relevance
    const allSuggestions = [...movieSuggestions, ...peopleSuggestions];
    
    // Sort by how well the title matches the query (case-insensitive)
    const sortedSuggestions = allSuggestions.sort((a, b) => {
      const queryLower = query.toLowerCase();
      const aTitleLower = a.title.toLowerCase();
      const bTitleLower = b.title.toLowerCase();
      
      // Exact match gets highest priority
      const aExact = aTitleLower === queryLower;
      const bExact = bTitleLower === queryLower;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;
      
      // Starts with query gets second priority
      const aStartsWith = aTitleLower.startsWith(queryLower);
      const bStartsWith = bTitleLower.startsWith(queryLower);
      if (aStartsWith && !bStartsWith) return -1;
      if (!aStartsWith && bStartsWith) return 1;
      
      // Contains query gets third priority
      const aContains = aTitleLower.includes(queryLower);
      const bContains = bTitleLower.includes(queryLower);
      if (aContains && !bContains) return -1;
      if (!aContains && bContains) return 1;
      
      // If both have same match level, prioritize movies, then people
      const typePriority = { 'Movie': 2, 'Person': 1 };
      const aPriority = typePriority[a.type as keyof typeof typePriority] || 0;
      const bPriority = typePriority[b.type as keyof typeof typePriority] || 0;
      
      return bPriority - aPriority;
    });

    return {
      suggestions: sortedSuggestions.slice(0, 8), // Limit to 8 total suggestions (2 from each category)
    };
    } catch (error) {
    console.error('Error getting search suggestions:', error);
    return { suggestions: [] };
  }
};

// Fetch watch providers for a movie
export const getMovieWatchProviders = async (movieId: string, region: string = 'US') => {
  try {
    const response = await tmdbApi.get(`/movie/${movieId}/watch/providers`);
    // Return providers for the specified region, or an empty object if not found
    return response.data.results?.[region] || {};
  } catch (error) {
    console.error('Error fetching watch providers:', error);
    return {};
  }
};

// Fetch all available watch providers
export const getWatchProviders = async (region: string = 'US') => {
  try {
    const response = await tmdbApi.get('/watch/providers/movie', {
      params: { watch_region: region }
    });
    console.log('Available watch providers:', response.data.results?.slice(0, 10));
    return response.data.results || [];
  } catch (error) {
    console.error('Error fetching watch providers:', error);
    return [];
  }
};

// Get specific provider ID by name
export const getProviderIdByName = async (providerName: string, region: string = 'US') => {
  try {
    const providers = await getWatchProviders(region);
    const provider = providers.find((p: any) => 
      p.provider_name?.toLowerCase().includes(providerName.toLowerCase())
    );
    return provider?.provider_id;
  } catch (error) {
    console.error('Error getting provider ID:', error);
    return null;
  }
};

// Discover API Functions
export interface DiscoverFilters {
  sortBy?: 'popularity.desc' | 'vote_average.desc' | 'release_date.desc' | 'title.asc';
  withGenres?: string;
  withKeywords?: string;
  withCast?: string;
  withCrew?: string;
  withCompanies?: string;
  withRuntimeGte?: number;
  withRuntimeLte?: number;
  withReleaseDateGte?: string;
  withReleaseDateLte?: string;
  withVoteAverageGte?: number;
  withVoteAverageLte?: number;
  withVoteCountGte?: number;
  withOriginalLanguage?: string;
  withWatchProviders?: string;
  withWatchMonetizationTypes?: string;
  certificationCountry?: string;
  certification?: string;
  includeAdult?: boolean;
  includeVideo?: boolean;
  page?: number;
  region?: string;
}

export const discoverMovies = async (filters: DiscoverFilters = {}) => {
  try {
    console.log('TMDB API: Discovering movies with filters:', filters);
    
    const params: any = {
      sort_by: filters.sortBy || 'popularity.desc',
      page: filters.page || 1,
      include_adult: filters.includeAdult || false,
      include_video: filters.includeVideo || true,
    };

    // Add optional filters
    if (filters.withGenres) params.with_genres = filters.withGenres;
    if (filters.withKeywords) params.with_keywords = filters.withKeywords;
    if (filters.withCast) params.with_cast = filters.withCast;
    if (filters.withCrew) params.with_crew = filters.withCrew;
    if (filters.withCompanies) params.with_companies = filters.withCompanies;
    if (filters.withRuntimeGte) params['with_runtime.gte'] = filters.withRuntimeGte;
    if (filters.withRuntimeLte) params['with_runtime.lte'] = filters.withRuntimeLte;
    if (filters.withReleaseDateGte) params['with_release_date.gte'] = filters.withReleaseDateGte;
    if (filters.withReleaseDateLte) params['with_release_date.lte'] = filters.withReleaseDateLte;
    if (filters.withVoteAverageGte) params['with_vote_average.gte'] = filters.withVoteAverageGte;
    if (filters.withVoteAverageLte) params['with_vote_average.lte'] = filters.withVoteAverageLte;
    if (filters.withVoteCountGte) params['with_vote_count.gte'] = filters.withVoteCountGte;
    if (filters.withOriginalLanguage) params.with_original_language = filters.withOriginalLanguage;
    if (filters.withWatchProviders) params.with_watch_providers = filters.withWatchProviders;
    if (filters.withWatchMonetizationTypes) params.with_watch_monetization_types = filters.withWatchMonetizationTypes;
    if (filters.certificationCountry) params.certification_country = filters.certificationCountry;
    if (filters.certification) params.certification = filters.certification;
    if (filters.region) params.region = filters.region;

    const response = await tmdbApi.get('/discover/movie', { params });

    console.log('TMDB API: Discover response received:', {
      status: response.status,
      resultsCount: response.data.results?.length || 0,
      totalResults: response.data.total_results
    });

    // Get director information for each movie
    const moviesWithDirectors = await Promise.all(
      response.data.results.slice(0, 18).map(async (movie: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/movie/${movie.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const director = detailsResponse.data.credits?.crew?.find((person: any) => person.job === 'Director');
          return {
            ...formatMovie(movie),
            director: director?.name || 'Unknown Director',
          };
        } catch (error) {
          console.error(`Error fetching director for movie ${movie.id}:`, error);
          return {
            ...formatMovie(movie),
            director: 'Unknown Director',
          };
        }
      })
    );

    return {
      movies: moviesWithDirectors,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error discovering movies:', error);
    throw error;
  }
};

export const discoverTVShows = async (filters: DiscoverFilters = {}) => {
  try {
    console.log('TMDB API: Discovering TV shows with filters:', filters);
    
    const params: any = {
      sort_by: filters.sortBy || 'popularity.desc',
      page: filters.page || 1,
      include_adult: filters.includeAdult || false,
      include_null_first_air_dates: false,
    };

    // Add optional filters
    if (filters.withGenres) params.with_genres = filters.withGenres;
    if (filters.withKeywords) params.with_keywords = filters.withKeywords;
    if (filters.withCast) params.with_cast = filters.withCast;
    if (filters.withCrew) params.with_crew = filters.withCrew;
    if (filters.withCompanies) params.with_companies = filters.withCompanies;
    if (filters.withRuntimeGte) params['with_runtime.gte'] = filters.withRuntimeGte;
    if (filters.withRuntimeLte) params['with_runtime.lte'] = filters.withRuntimeLte;
    if (filters.withReleaseDateGte) params['with_first_air_date.gte'] = filters.withReleaseDateGte;
    if (filters.withReleaseDateLte) params['with_first_air_date.lte'] = filters.withReleaseDateLte;
    if (filters.withVoteAverageGte) params['with_vote_average.gte'] = filters.withVoteAverageGte;
    if (filters.withVoteAverageLte) params['with_vote_average.lte'] = filters.withVoteAverageLte;
    if (filters.withVoteCountGte) params['with_vote_count.gte'] = filters.withVoteCountGte;
    if (filters.withOriginalLanguage) params.with_original_language = filters.withOriginalLanguage;
    if (filters.withWatchProviders) params.with_watch_providers = filters.withWatchProviders;
    if (filters.withWatchMonetizationTypes) params.with_watch_monetization_types = filters.withWatchMonetizationTypes;
    if (filters.region) params.region = filters.region;

    const response = await tmdbApi.get('/discover/tv', { params });

    console.log('TMDB API: Discover TV response received:', {
      status: response.status,
      resultsCount: response.data.results?.length || 0,
      totalResults: response.data.total_results
    });

    return {
      tvShows: response.data.results.map(formatTVShow),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error discovering TV shows:', error);
    throw error;
  }
};

// Get popular genres for filtering
export const getPopularGenres = async () => {
  try {
    const response = await tmdbApi.get('/genre/movie/list');
    return response.data.genres;
  } catch (error) {
    console.error('Error fetching genres:', error);
    throw error;
  }
};

// Get popular keywords for filtering
export const getPopularKeywords = async () => {
  try {
    const response = await tmdbApi.get('/keyword/popular');
    return response.data.results;
  } catch (error) {
    console.error('Error fetching keywords:', error);
    throw error;
  }
};

// Get fan favorite movies (high popularity + high ratings + high vote count)
export const getFanFavoriteMovies = async (page: number = 1) => {
  try {
    // Get popular movies with high vote counts
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        page,
        sort_by: 'popularity.desc',
        'vote_count.gte': 1000, // Minimum vote count for "fan favorite" status
        'vote_average.gte': 7.0, // Minimum rating for "fan favorite" status
        'popularity.gte': 50, // Minimum popularity score
        include_adult: false,
      },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error getting fan favorite movies:', error);
    throw error;
  }
};

// Get movies with highest social engagement (vote count)
export const getMostWatchedMovies = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        page,
        sort_by: 'vote_count.desc', // Sort by number of people who rated
        'vote_count.gte': 500, // Minimum vote count
        include_adult: false,
      },
    });

    // Get director information for each movie
    const moviesWithDirectors = await Promise.all(
      response.data.results.slice(0, 18).map(async (movie: any) => {
        try {
          const detailsResponse = await tmdbApi.get(`/movie/${movie.id}`, {
            params: {
              append_to_response: 'credits',
            },
          });
          
          const director = detailsResponse.data.credits?.crew?.find((person: any) => person.job === 'Director');
    return {
            ...formatMovie(movie),
            director: director?.name || 'Unknown Director',
          };
        } catch (error) {
          console.error(`Error fetching director for movie ${movie.id}:`, error);
          return {
            ...formatMovie(movie),
            director: 'Unknown Director',
          };
        }
      })
    );

    return {
      movies: moviesWithDirectors,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error getting most watched movies:', error);
    throw error;
  }
};

// Curated category functions for discover tab
export const getHiddenGems = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        sort_by: 'vote_average.desc',
        'vote_average.gte': 7.5,
        'vote_count.gte': 100,
        'vote_count.lte': 5000, // Not too popular
        'with_runtime.gte': 80, // Feature length
        'with_runtime.lte': 180,
        include_adult: false,
        include_video: false,
        page,
        language: 'en-US',
      },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error fetching hidden gems:', error);
    throw error;
  }
};

export const getClassicCinema = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        sort_by: 'vote_average.desc',
        'vote_average.gte': 7.0,
        'vote_count.gte': 500,
        'primary_release_date.gte': '1950-01-01',
        'primary_release_date.lte': '1999-12-31',
        include_adult: false,
        include_video: false,
        page,
        language: 'en-US',
      },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error fetching classic cinema:', error);
    throw error;
  }
};

export const getInternationalFilms = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        sort_by: 'vote_average.desc',
        'vote_average.gte': 7.0,
        'vote_count.gte': 200,
        'with_original_language': 'ja|ko|fr|de|es|it|ru|zh|hi|ar', // Non-English
        'with_runtime.gte': 80,
        include_adult: false,
        include_video: false,
        page,
        language: 'en-US',
      },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error fetching international films:', error);
    throw error;
  }
};

export const getIndieFavorites = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        sort_by: 'vote_average.desc',
        'vote_average.gte': 6.5,
        'vote_count.gte': 50,
        'with_companies': '420|7505|10163|10104|10105', // Independent studios
        'with_runtime.gte': 70,
        include_adult: false,
        include_video: false,
        page,
        language: 'en-US',
      },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error fetching indie favorites:', error);
    throw error;
  }
};

export const getCultClassics = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        sort_by: 'vote_average.desc',
        'vote_average.gte': 6.0,
        'vote_count.gte': 100,
        'with_keywords': '9715|9717|9719|9720|9721', // Cult film keywords
        'with_runtime.gte': 80,
        include_adult: false,
        include_video: false,
        page,
        language: 'en-US',
      },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error fetching cult classics:', error);
    throw error;
  }
};

export const getAwardWinners = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        sort_by: 'vote_average.desc',
        'vote_average.gte': 7.5,
        'vote_count.gte': 1000,
        'with_keywords': '207317|207318|207319|207320', // Award keywords
        'with_runtime.gte': 80,
        include_adult: false,
        include_video: false,
        page,
        language: 'en-US',
      },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error fetching award winners:', error);
    throw error;
  }
};

export const getFeelGoodMovies = async (page: number = 1) => {
  try {
    const response = await tmdbApi.get('/discover/movie', {
      params: {
        sort_by: 'vote_average.desc',
        'vote_average.gte': 6.5,
        'vote_count.gte': 200,
        'with_genres': '35|10751', // Comedy and Family
        'with_runtime.gte': 80,
        'with_runtime.lte': 140,
        include_adult: false,
        include_video: false,
        page,
        language: 'en-US',
      },
    });

    return {
      movies: response.data.results.map(formatMovie),
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('Error fetching feel good movies:', error);
    throw error;
  }
};

// Get similar movies for a given movie ID
export const getSimilarMovies = async (movieId: string, page: number = 1) => {
  try {
    const response = await tmdbApi.get(`/movie/${movieId}/similar`, {
      params: {
        page,
        language: 'en-US',
      },
    });

    return response.data.results.map(formatMovie);
  } catch (error) {
    console.error('Error fetching similar movies:', error);
    throw error;
  }
};

// Get recommendations for a given movie ID
export const getMovieRecommendationsById = async (movieId: string, page: number = 1) => {
  try {
    const response = await tmdbApi.get(`/movie/${movieId}/recommendations`, {
      params: {
        page,
        language: 'en-US',
      },
    });

    return response.data.results.map(formatMovie);
  } catch (error) {
    console.error('Error fetching movie recommendations:', error);
    throw error;
  }
};

// Get trending movies in a specific genre
export const getRecommendations = async (genre: string, page: number = 1) => {
  try {
    // Map genre names to TMDB genre IDs
    const genreMap: { [key: string]: string } = {
      'Action': '28',
      'Adventure': '12',
      'Animation': '16',
      'Comedy': '35',
      'Crime': '80',
      'Documentary': '99',
      'Drama': '18',
      'Family': '10751',
      'Fantasy': '14',
      'History': '36',
      'Horror': '27',
      'Music': '10402',
      'Mystery': '9648',
      'Romance': '10749',
      'Science Fiction': '878',
      'TV Movie': '10770',
      'Thriller': '53',
      'War': '10752',
      'Western': '37'
    };

    const genreId = genreMap[genre] || '28'; // Default to Action if genre not found

    const response = await tmdbApi.get('/discover/movie', {
      params: {
        with_genres: genreId,
        sort_by: 'popularity.desc',
        'vote_average.gte': 6.0,
        'vote_count.gte': 100,
        include_adult: false,
        include_video: false,
        page,
        language: 'en-US',
      },
    });

    return response.data.results.map(formatMovie);
  } catch (error) {
    console.error('Error fetching genre recommendations:', error);
    throw error;
  }
};

export default tmdbApi; 