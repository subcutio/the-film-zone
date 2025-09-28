import { getRecommendations, getMoviesByGenre } from './tmdbApi';

export interface SimpleRecommendation {
  id: string;
  title: string;
  poster: string;
  year: number;
  genre: string[];
  director: string;
  rating: number;
  runtime: number;
  reason: string;
}

export class SimpleRecommendationService {
  // Get user's favorite genres from their library
  static getUserFavoriteGenres(library: any[]): string[] {
    const genreCounts: { [key: string]: number } = {};
    
    // Count genres from watched and liked movies
    library.forEach(movie => {
      if (movie.isWatched || movie.rating === 'loved' || movie.rating === 'liked') {
        if (movie.genre) {
          const genres = movie.genre.split(', ').map((g: string) => g.trim());
          genres.forEach(genre => {
            genreCounts[genre] = (genreCounts[genre] || 0) + 1;
          });
        }
      }
    });
    
    // Return top 3 genres
    return Object.entries(genreCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([genre]) => genre);
  }

  // Get recommendations for a user based on their library
  static async getRecommendations(library: any[]): Promise<SimpleRecommendation[]> {
    try {
      const favoriteGenres = this.getUserFavoriteGenres(library);
      
      if (favoriteGenres.length === 0) {
        // If no favorite genres, use default genres
        favoriteGenres.push('Action', 'Drama', 'Comedy');
      }
      
      console.log('🎯 User favorite genres:', favoriteGenres);
      console.log('📚 User library size:', library.length);
      console.log('📚 User library details:', library.map(movie => ({
        id: movie.id,
        title: movie.title,
        isWatched: movie.isWatched,
        watchStatus: movie.watchStatus,
        rating: movie.rating
      })));
      
      // Get movies from each favorite genre
      const allRecommendations: SimpleRecommendation[] = [];
      
      for (const genre of favoriteGenres) {
        try {
          const genreMovies = await getRecommendations(genre);
          
          // Filter out movies the user already has in their library (watched, saved, or rated)
          const userMovieIds = library.map(movie => movie.id.toString());
          console.log(`🔍 Checking ${genre} movies against user library...`);
          console.log(`📚 User movie IDs:`, userMovieIds);
          
          const newMovies = genreMovies.filter(movie => {
            const movieId = movie.id.toString();
            const isDuplicate = userMovieIds.includes(movieId);
            console.log(`🔍 Checking movie: ${movie.title} (ID: ${movieId}) - Duplicate: ${isDuplicate}`);
            if (isDuplicate) {
              console.log(`🚫 Filtered out duplicate: ${movie.title} (${movieId})`);
            }
            return !isDuplicate;
          });
          
          console.log(`📊 ${genre} genre: Found ${genreMovies.length} movies, filtered to ${newMovies.length} new movies`);
          
          // Convert to SimpleRecommendation format and filter by rating
          const genreRecommendations = newMovies
            .filter(movie => (movie.rating || 0) >= 7.5) // Only movies with rating 7.5 or higher
            .slice(0, 8)
            .map(movie => ({
              id: movie.id,
              title: movie.title,
              poster: movie.poster || '',
              year: movie.year || 0,
              genre: movie.genre || [],
              director: movie.director || '',
              rating: movie.rating || 0,
              runtime: movie.runtime || 0,
              reason: `Popular ${genre} movies`
            }));
          
          allRecommendations.push(...genreRecommendations);
          
          // If we don't have enough recommendations, try to get more from this genre
          if (newMovies.length < 4) {
            console.log(`⚠️ Not enough ${genre} movies, trying to get more...`);
            try {
              // Try to get more movies from this genre (page 2)
              const moreGenreMovies = await getRecommendations(genre, 2);
              const moreNewMovies = moreGenreMovies.filter(movie => {
                const movieId = movie.id.toString();
                return !userMovieIds.includes(movieId);
              });
              
              const additionalRecommendations = moreNewMovies
                .filter(movie => (movie.rating || 0) >= 7.5) // Only movies with rating 7.5 or higher
                .slice(0, 4)
                .map(movie => ({
                  id: movie.id,
                  title: movie.title,
                  poster: movie.poster || '',
                  year: movie.year || 0,
                  genre: movie.genre || [],
                  director: movie.director || '',
                  rating: movie.rating || 0,
                  runtime: movie.runtime || 0,
                  reason: `Popular ${genre} movies`
                }));
              
              allRecommendations.push(...additionalRecommendations);
              console.log(`✅ Added ${additionalRecommendations.length} more ${genre} movies`);
            } catch (error) {
              console.error(`Error getting more ${genre} movies:`, error);
            }
          }
        } catch (error) {
          console.error(`Error getting recommendations for ${genre}:`, error);
        }
      }
      
      // Remove duplicates and limit to 12 recommendations
      const uniqueRecommendations = allRecommendations.filter((rec, index, self) => 
        index === self.findIndex(r => r.id === rec.id)
      );
      
      console.log(`✅ Generated ${uniqueRecommendations.length} recommendations from genres:`, favoriteGenres);
      return uniqueRecommendations.slice(0, 6);
      
    } catch (error) {
      console.error('❌ Error getting recommendations:', error);
      return [];
    }
  }
}
