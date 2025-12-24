import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Image,
  ActivityIndicator,
  Alert,
  Dimensions,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ENV } from '../config/env';
import * as Haptics from 'expo-haptics';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  release_date: string;
  vote_average: number;
  runtime?: number;
  genre?: string;
  director?: string;
  year?: number;
}

interface WatchedMoviesScreenProps {
  onComplete: (watchedMovies: Movie[], totalMinutes: number) => void;
  onBack: () => void;
}

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export default function WatchedMoviesScreen({ onComplete, onBack }: WatchedMoviesScreenProps) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [selectedMovies, setSelectedMovies] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  // Double tap detection refs
  const lastTapRef = useRef<{ time: number; movieId: number | null }>({ time: 0, movieId: null });
  const tapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Animation state for double-tap feedback (Instagram-style)
  const [doubleTapAnimation, setDoubleTapAnimation] = useState<{
    visible: boolean;
    x: number;
    y: number;
    movieId: number;
    isWatching: boolean;
  } | null>(null);
  const doubleTapAnimValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchMovies();
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (tapTimeoutRef.current) {
        clearTimeout(tapTimeoutRef.current);
      }
    };
  }, []);

  const fetchMovies = async () => {
    try {
      setLoading(true);
      
      // Fetch popular movies (2 pages)
      const popularResponse1 = await fetch(
        `${TMDB_BASE_URL}/movie/popular?api_key=${ENV.TMDB_API_KEY}&language=en-US&page=1`
      );
      const popularData1 = await popularResponse1.json();
      
      const popularResponse2 = await fetch(
        `${TMDB_BASE_URL}/movie/popular?api_key=${ENV.TMDB_API_KEY}&language=en-US&page=2`
      );
      const popularData2 = await popularResponse2.json();
      
      // Fetch top rated movies (2 pages)
      const topRatedResponse1 = await fetch(
        `${TMDB_BASE_URL}/movie/top_rated?api_key=${ENV.TMDB_API_KEY}&language=en-US&page=1`
      );
      const topRatedData1 = await topRatedResponse1.json();
      
      const topRatedResponse2 = await fetch(
        `${TMDB_BASE_URL}/movie/top_rated?api_key=${ENV.TMDB_API_KEY}&language=en-US&page=2`
      );
      const topRatedData2 = await topRatedResponse2.json();
      
      // Combine and shuffle the movies
      const allMovies = [...popularData1.results, ...popularData2.results, ...topRatedData1.results, ...topRatedData2.results];
      const shuffledMovies = allMovies.sort(() => Math.random() - 0.5).slice(0, 96);
      
      // Fetch complete movie details for each movie
      const moviesWithDetails = await Promise.all(
        shuffledMovies.map(async (movie) => {
          try {
            const detailsResponse = await fetch(
              `${TMDB_BASE_URL}/movie/${movie.id}?api_key=${ENV.TMDB_API_KEY}&language=en-US&append_to_response=credits`
            );
            const details = await detailsResponse.json();
            
            // Get director from credits
            const director = details.credits?.crew?.find((person: any) => person.job === 'Director');
            
            // Get genres
            const genres = details.genres?.map((genre: any) => genre.name).join(', ') || '';
            
            return {
              ...movie,
              runtime: details.runtime || 0,
              genre: genres,
              director: director?.name || '',
              year: new Date(movie.release_date).getFullYear()
            };
          } catch (error) {
            console.error(`Error fetching details for movie ${movie.id}:`, error);
            return {
              ...movie,
              runtime: 0,
              genre: '',
              director: '',
              year: new Date(movie.release_date).getFullYear()
            };
          }
        })
      );
      
      setMovies(moviesWithDetails);
    } catch (error) {
      console.error('Error fetching movies:', error);
      Alert.alert('Error', 'Failed to load movies. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger Instagram-style double-tap animation
  const triggerDoubleTapAnimation = (x: number, y: number, movieId: number, isWatching: boolean) => {
    // Center the animation on the poster (Instagram-style)
    setDoubleTapAnimation({ visible: true, x: 50, y: 50, movieId, isWatching });
    
    // Reset animation value
    doubleTapAnimValue.setValue(0);
    
    // Animate: scale up then fade out (Instagram-style)
    Animated.sequence([
      Animated.spring(doubleTapAnimValue, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(doubleTapAnimValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setDoubleTapAnimation(null);
    });
  };

  // Handle double-tap to toggle movie selection
  const handleDoubleTap = (movie: Movie, event?: any) => {
    const movieId = movie.id;
    const now = Date.now();
    const lastTap = lastTapRef.current;

    // Clear any pending single tap timeout
    if (tapTimeoutRef.current) {
      clearTimeout(tapTimeoutRef.current);
      tapTimeoutRef.current = null;
    }

    // Check if this is a double tap (same movie, within 300ms)
    if (lastTap.movieId === movieId && (now - lastTap.time) < 300) {
      // Double tap detected - toggle selection
    const newSelected = new Set(selectedMovies);
    if (newSelected.has(movieId)) {
      newSelected.delete(movieId);
        // Haptic feedback for unselect
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        triggerDoubleTapAnimation(50, 50, movieId, false);
      } else {
        newSelected.add(movieId);
        // Haptic feedback for select
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        triggerDoubleTapAnimation(50, 50, movieId, true);
      }
      setSelectedMovies(newSelected);
      
      // Reset the tap tracker
      lastTapRef.current = { time: 0, movieId: null };
    } else {
      // First tap - store time and movie ID, then wait for potential second tap
      lastTapRef.current = { time: now, movieId: movieId };
      
      // Set timeout to handle single tap if no second tap comes
      // For onboarding, we don't want single tap to do anything
      tapTimeoutRef.current = setTimeout(() => {
        // Single tap - do nothing, just reset
        lastTapRef.current = { time: 0, movieId: null };
        tapTimeoutRef.current = null;
      }, 300);
    }
  };

  const handleContinue = () => {
    const selectedMovieObjects = movies.filter(movie => selectedMovies.has(movie.id));
    
    // Add "No Date" to all selected movies since we don't know when they watched them
    const moviesWithNoDate = selectedMovieObjects.map(movie => ({
      ...movie,
      watchedDates: ['No Date']
    }));
    
    // Calculate total hours watched
    const totalMinutes = selectedMovieObjects.reduce((total, movie) => {
      return total + (movie.runtime || 0);
    }, 0);
    
    const totalHours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;
    
    console.log(`Total hours watched: ${totalHours}h ${remainingMinutes}m (${totalMinutes} minutes)`);
    console.log(`Movies with "No Date": ${moviesWithNoDate.length}`);
    
    onComplete(moviesWithNoDate, totalMinutes);
  };

  const renderMovie = ({ item }: { item: Movie }) => {
    const isSelected = selectedMovies.has(item.id);
    const posterUrl = `https://image.tmdb.org/t/p/w500${item.poster_path}`;

    return (
      <View style={styles.gridItem}>
        <TouchableOpacity 
          activeOpacity={0.7}
          onPress={(e) => handleDoubleTap(item, e)}
        >
          <Image source={{ uri: posterUrl }} style={styles.gridPoster} />
          
          {/* Instagram-style double-tap animation overlay */}
          {doubleTapAnimation && doubleTapAnimation.movieId === item.id && (
            <Animated.View
              style={[
                styles.doubleTapOverlay,
                {
                  left: '50%',
                  top: '50%',
                  marginLeft: -30,
                  marginTop: -30,
                  opacity: doubleTapAnimValue,
                  transform: [
                    {
                      scale: doubleTapAnimValue.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [0, 1.2, 1],
                      }),
                    },
                  ],
                },
              ]}
              pointerEvents="none"
            >
              <Ionicons
                name={doubleTapAnimation.isWatching ? "checkmark-circle" : "close-circle"}
                size={60}
                color="#fff"
                style={{
                  textShadowColor: 'rgba(0, 0, 0, 0.8)',
                  textShadowOffset: { width: 0, height: 2 },
                  textShadowRadius: 4,
                }}
              />
            </Animated.View>
          )}
          
          {/* Selection checkmark */}
          {isSelected && (
            <View style={styles.checkmark}>
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
            </View>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.loadingText}>Loading movies...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>How many watched movies can you select?</Text>
        <Text style={styles.subtitle}>Double tap on the film to mark as watched.</Text>
      </View>

      {/* Movie Grid */}
      <FlatList
        data={movies}
        renderItem={renderMovie}
        keyExtractor={(item) => item.id.toString()}
        numColumns={4}
        contentContainerStyle={styles.gridContainer}
        showsVerticalScrollIndicator={false}
      />

      {/* Continue Button */}
      {selectedMovies.size > 0 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.continueButton}
            onPress={handleContinue}
          >
            <Text style={styles.continueButtonText}>
              ({selectedMovies.size}) Next
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#ccc',
    fontFamily: 'monospace',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
  },
  backButton: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#ccc',
    fontFamily: 'monospace',
  },
  gridContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 8,
  },
  gridItem: {
    // Calculate width for 4 columns with 16px horizontal padding and 8px gap between items
    width: (Dimensions.get('window').width - 16 * 2 - 8 * 3) / 4,
    marginRight: 8,
    marginBottom: 6,
  },
  gridInfo: {
    paddingHorizontal: 4,
    paddingTop: 6,
  },
  gridPoster: {
    width: '100%',
    height: ((Dimensions.get('window').width - 16 * 2 - 8 * 3) / 4) * 1.5, // Fixed height for poster
    borderRadius: 8,
    resizeMode: 'cover',
    borderWidth: 2,
    borderColor: '#333',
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
  movieInfo: {
    padding: 12,
  },
  gridDateText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
    marginBottom: 4,
  },
  gridYearText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '400',
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  doubleTapOverlay: {
    position: 'absolute',
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#000',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  continueButton: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  continueButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
}); 