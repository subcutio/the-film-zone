import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Movie } from '../types';
import { discoverMovies, getImageUrl, IMAGE_SIZES } from '../services/tmdbApi';
import { getCustomGenreMovies, CustomMovie } from '../services/customGenreMovies';
import { useScreenTracking, useBrowseTracking } from '../hooks/useAnalytics';

interface GenrePageProps {
  genre: {
    id: number;
    name: string;
    color: string;
  };
  onBack: () => void;
  onPressMovie?: (movie: Movie) => void;
  isMovieSaved?: (id: string) => boolean;
  isMovieWatched?: (id: string) => boolean;
  getMovieRating?: (id: string) => "loved" | "liked" | "disliked" | null;
  getRatingIcon?: (rating: "loved" | "liked" | "disliked" | null) => string;
}

const GenrePage: React.FC<GenrePageProps> = ({
  genre,
  onBack,
  onPressMovie,
  isMovieSaved,
  isMovieWatched,
  getMovieRating,
  getRatingIcon,
}) => {
  const navigation = useNavigation();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Analytics hooks
  useScreenTracking(`Genre_${genre.name}`);
  const { trackGenreBrowse } = useBrowseTracking();


    const fetchGenreMovies = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      // Check if we have custom movies for this genre
      const customMovies = getCustomGenreMovies(genre.name);
      
      if (customMovies.length > 0 && genre.name.toLowerCase() !== 'action') {
        // Use custom curated movies for non-action genres - convert to Movie interface format
        console.log(`Using custom ${genre.name} movies: ${customMovies.length} movies`);
        const convertedMovies = customMovies.map(customMovie => ({
          id: customMovie.id,
          title: customMovie.title,
          year: customMovie.year,
          poster: customMovie.poster,
          rating: 8.0, // Default rating for custom movies
          genre: ['Action'], // Default genre
          director: customMovie.director,
          runtime: '120', // Default runtime
          overview: '', // Empty overview for custom movies
          releaseDate: `${customMovie.year}-01-01`, // Approximate release date
        }));
        setMovies(convertedMovies);
      } else if (customMovies.length > 0) {
        // Use custom curated movies - convert to Movie interface format
        console.log(`Using custom ${genre.name} movies: ${customMovies.length} movies`);
        const convertedMovies = customMovies.map(customMovie => ({
          id: customMovie.id,
          title: customMovie.title,
          year: customMovie.year,
          poster: customMovie.poster,
          rating: 8.0, // Default rating for custom movies
          genre: ['Action'], // Default genre
          director: customMovie.director,
          runtime: '120', // Default runtime
          overview: '', // Empty overview for custom movies
          releaseDate: `${customMovie.year}-01-01`, // Approximate release date
        }));
        setMovies(convertedMovies);
      } else {
        // Fall back to TMDB API for other genres
        const response = await discoverMovies({
          withGenres: genre.id.toString(),
          sortBy: 'popularity.desc' as any,
          withReleaseDateLte: '2020-12-31',
          withVoteAverageGte: 6.5,
          withVoteCountGte: 100,
          page: 1
        });

        // Client-side filtering to ensure older movies AND good quality
        const filteredMovies = response.movies.filter(movie => {
          // Check release date first
          let isOldMovie = false;
          if (movie.release_date) {
            const releaseYear = new Date(movie.release_date).getFullYear();
            console.log(`Movie: ${movie.title}, Release Date: ${movie.release_date}, Year: ${releaseYear}`);
            isOldMovie = releaseYear <= 2020;
          } else if (movie.year) {
            console.log(`Movie: ${movie.title}, Year: ${movie.year}`);
            isOldMovie = movie.year <= 2020;
          } else {
            console.log(`Movie: ${movie.title}, No clear date info - including it`);
            isOldMovie = true; // Include if we can't determine date
          }

          // Check rating quality
          let isGoodMovie = true;
          if (movie.rating && typeof movie.rating === 'number') {
            console.log(`Movie: ${movie.title}, Rating: ${movie.rating}`);
            isGoodMovie = movie.rating >= 6.5;
          } else if (movie.vote_average && typeof movie.vote_average === 'number') {
            console.log(`Movie: ${movie.title}, Vote Average: ${movie.vote_average}`);
            isGoodMovie = movie.vote_average >= 6.5;
          } else {
            console.log(`Movie: ${movie.title}, No rating info - excluding it`);
            isGoodMovie = false; // Exclude movies without rating info
          }

          // Movie must be both old AND good
          const shouldInclude = isOldMovie && isGoodMovie;
          console.log(`Movie: ${movie.title} - Old: ${isOldMovie}, Good: ${isGoodMovie}, Include: ${shouldInclude}`);
          
          return shouldInclude;
        });

        console.log(`Genre ${genre.name}: Found ${response.movies.length} movies, filtered to ${filteredMovies.length} movies from 2020 and earlier`);
        
        // Always show the filtered results, even if fewer than 5
        setMovies(filteredMovies);
      }
    } catch (error) {
      console.error(`Error fetching ${genre.name} movies:`, error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchGenreMovies();
    // Track genre browse
    trackGenreBrowse(genre.name);
  }, [genre.id]);

  const handleRefresh = () => {
    fetchGenreMovies(true);
  };

  const renderMovie = ({ item, index }: { item: Movie; index: number }) => (
    <TouchableOpacity
      style={styles.movieItem}
      onPress={() => onPressMovie?.(item)}
      activeOpacity={0.8}
    >
      <Image
        source={{ uri: getImageUrl(item.poster, IMAGE_SIZES.poster?.medium || 'w342') || '' }}
        style={styles.moviePoster}
        resizeMode="cover"
      />
      
      {/* Status icons */}
      <View style={styles.statusIcons}>
        {isMovieSaved?.(item.id) && (
          <View style={styles.statusIcon}>
            <Ionicons name="bookmark" size={14} color="#fff" />
          </View>
        )}
        
        {isMovieWatched?.(item.id) && getMovieRating?.(item.id) && (
          <View style={styles.statusIcon}>
            <Ionicons 
              name={getRatingIcon?.(getMovieRating(item.id)) || 'star' as any} 
              size={14} 
              color="#fff" 
            />
          </View>
        )}
      </View>
      
      {/* Movie info */}
      <View style={styles.movieInfo}>
        <Text style={styles.movieTitle} numberOfLines={1} ellipsizeMode="tail">
          {item.title}
        </Text>
        {item.director && (
          <Text style={styles.movieDirector} numberOfLines={1}>
            {item.director}
          </Text>
        )}

      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{genre.name}</Text>
        </View>
        

        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading {genre.name} movies...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{genre.name}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={movies}
        renderItem={renderMovie}
        keyExtractor={(item) => item.id}
        numColumns={3}
        contentContainerStyle={styles.movieList}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        style={{ flex: 1 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000', // Dark background like the main app
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
    fontFamily: 'monospace',
  },
  movieList: {
    paddingHorizontal: 8,
    paddingBottom: 100,
  },
  movieItem: {
    flex: 1,
    marginHorizontal: 4,
    marginVertical: 8,
    alignItems: 'flex-start',
    maxWidth: '32%',
  },
  moviePoster: {
    width: '100%',
    aspectRatio: 0.66, // slightly wider (was 2/3)
    borderRadius: 7,
    backgroundColor: '#222',
    marginBottom: 6,
    borderWidth: 1.5,
    borderColor: '#333',
  },
  statusIcons: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 4,
  },
  statusIcon: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: 4,
  },
  movieInfo: {
    width: '100%',
  },
  movieTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  movieDirector: {
    color: '#888',
    fontSize: 11,
    textAlign: 'left',
    fontFamily: 'monospace',
  },
  movieYear: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    fontFamily: 'monospace',
  },
  filterTabsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#000',
  },
  filterTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#333',
  },
  filterTabActive: {
    backgroundColor: '#333',
    borderColor: '#666',
  },
  filterTabText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  filterTabTextActive: {
    color: '#fff',
  },
});

export default GenrePage;
