import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ENV } from '../config/env';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  release_date: string;
  vote_average: number;
}

interface WatchlistScreenProps {
  onComplete: (watchlistMovies: Movie[]) => void;
  onBack: () => void;
}

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export default function WatchlistScreen({ onComplete, onBack }: WatchlistScreenProps) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [selectedMovies, setSelectedMovies] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMovies();
  }, []);

  const fetchMovies = async () => {
    try {
      setLoading(true);
      
      // Fetch trending movies (2 pages)
      const trendingResponse1 = await fetch(
        `${TMDB_BASE_URL}/trending/movie/week?api_key=${ENV.TMDB_API_KEY}&language=en-US&page=1`
      );
      const trendingData1 = await trendingResponse1.json();
      
      const trendingResponse2 = await fetch(
        `${TMDB_BASE_URL}/trending/movie/week?api_key=${ENV.TMDB_API_KEY}&language=en-US&page=2`
      );
      const trendingData2 = await trendingResponse2.json();
      
      // Combine and shuffle the movies
      const allMovies = [...trendingData1.results, ...trendingData2.results];
      const shuffledMovies = allMovies.sort(() => Math.random() - 0.5).slice(0, 96);
      
      setMovies(shuffledMovies);
    } catch (error) {
      console.error('Error fetching movies:', error);
      Alert.alert('Error', 'Failed to load movies. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMovieSelection = (movieId: number) => {
    const newSelected = new Set(selectedMovies);
    if (newSelected.has(movieId)) {
      newSelected.delete(movieId);
    } else {
      newSelected.add(movieId);
    }
    setSelectedMovies(newSelected);
  };

  const handleContinue = () => {
    const selectedMovieObjects = movies.filter(movie => selectedMovies.has(movie.id));
    onComplete(selectedMovieObjects);
  };

  const renderMovie = ({ item }: { item: Movie }) => {
    const isSelected = selectedMovies.has(item.id);
    const posterUrl = `https://image.tmdb.org/t/p/w500${item.poster_path}`;

    return (
      <View style={styles.gridItem}>
        <TouchableOpacity 
          activeOpacity={0.7}
          onPress={() => toggleMovieSelection(item.id)}
        >
          <Image source={{ uri: posterUrl }} style={styles.gridPoster} />
          
          {/* Checkmark */}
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
        <Text style={styles.title}>Select what you haven't watched but would like to</Text>
        <Text style={styles.subtitle}>These will save to your watchlist</Text>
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
  gridPoster: {
    width: '100%',
    height: ((Dimensions.get('window').width - 16 * 2 - 8 * 3) / 4) * 1.5, // Fixed height for poster
    borderRadius: 8,
    resizeMode: 'cover',
    borderWidth: 2,
    borderColor: '#333',
  },
  movieCard: {
    flex: 1,
    margin: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  movieCardSelected: {
    borderColor: '#fff',
    backgroundColor: '#333',
  },
  moviePoster: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  movieInfo: {
    padding: 12,
  },
  movieTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  movieYear: {
    fontSize: 12,
    color: '#ccc',
    fontFamily: 'monospace',
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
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
  selectionCount: {
    fontSize: 14,
    color: '#ccc',
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 16,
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
  continueButtonDisabled: {
    backgroundColor: '#333',
  },
  continueButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
}); 