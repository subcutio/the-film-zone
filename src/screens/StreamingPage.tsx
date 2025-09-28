import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  FlatList, 
  Image, 
  ActivityIndicator,
  SafeAreaView 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Movie } from '../types';
import { discoverMovies, getImageUrl, IMAGE_SIZES, getProviderIdByName, getMovieWatchProviders } from '../services/tmdbApi';

interface StreamingBlock {
  id: string;
  name: string;
  color: string;
  providerId: number; // TMDB watch provider ID
}

interface StreamingPageProps {
  streaming: StreamingBlock;
  onBack: () => void;
  onPressMovie?: (movie: Movie) => void;
  isMovieSaved?: (id: string) => boolean;
  isMovieWatched?: (id: string) => boolean;
  getMovieRating?: (id: string) => "loved" | "liked" | "disliked" | null;
  getRatingIcon?: (rating: "loved" | "liked" | "disliked" | null) => string;
}

const StreamingPage: React.FC<StreamingPageProps> = ({
  streaming,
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
  const [checkingProviders, setCheckingProviders] = useState(false);

  const fetchStreamingMovies = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      console.log(`Fetching movies for ${streaming.name} (Provider ID: ${streaming.providerId})`);
      
      // Get popular movies first
      const response = await discoverMovies({
        sortBy: 'popularity.desc' as any,
        page: 1,
        region: 'US'
      });

      console.log(`Found ${response.movies.length} total movies, checking watch providers...`);
      
      setCheckingProviders(true);
      
      // Check watch providers for each movie and filter for this streaming service
      const streamingMovies: Movie[] = [];
      
      for (const movie of response.movies.slice(0, 20)) { // Check first 20 movies for performance
        try {
          const watchProviders = await getMovieWatchProviders(movie.id, 'US');
          
          // Check if this streaming service is in the flatrate (streaming) providers
          const flatrateProviders = watchProviders.flatrate || [];
          const isAvailable = flatrateProviders.some((provider: any) => 
            provider.provider_id === streaming.providerId
          );
          
          if (isAvailable) {
            streamingMovies.push(movie);
            console.log(`✅ ${movie.title} is available on ${streaming.name}`);
          }
          
          // Limit to 12 movies for performance
          if (streamingMovies.length >= 12) break;
          
        } catch (error) {
          console.error(`Error checking watch providers for ${movie.title}:`, error);
        }
      }

      console.log(`Found ${streamingMovies.length} movies available on ${streaming.name}`);
      
      // If we didn't find any movies through watch provider checking, 
      // fall back to a simple approach for demonstration
      if (streamingMovies.length === 0) {
        console.log(`No movies found through watch provider checking, using fallback for ${streaming.name}`);
        const fallbackMovies = response.movies.slice(0, 12).map((movie, index) => ({
          ...movie
        }));
        setMovies(fallbackMovies);
      } else {
        setMovies(streamingMovies);
      }
    } catch (error) {
      console.error(`Error fetching ${streaming.name} movies:`, error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setCheckingProviders(false);
    }
  };

  useEffect(() => {
    // Verify provider ID on component mount
    const verifyProviderId = async () => {
      const actualProviderId = await getProviderIdByName(streaming.name);
      console.log(`Provider verification for ${streaming.name}:`, {
        expected: streaming.providerId,
        actual: actualProviderId
      });
    };
    
    verifyProviderId();
    fetchStreamingMovies();
  }, [streaming.providerId]);

  const handleRefresh = () => {
    fetchStreamingMovies(true);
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
          <Text style={styles.headerTitle}>{streaming.name}</Text>
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>
            {checkingProviders 
              ? `Checking ${streaming.name} availability...` 
              : `Loading ${streaming.name} movies...`
            }
          </Text>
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
        <Text style={styles.headerTitle}>{streaming.name}</Text>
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
});

export default StreamingPage;
