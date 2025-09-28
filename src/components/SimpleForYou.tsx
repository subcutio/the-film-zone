import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  FlatList,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSimpleRecommendations } from '../hooks/useSimpleRecommendations';
import { useLibrary } from '../context/LibraryContext';
import { SimpleRecommendation } from '../services/simpleRecommendationService';
import { Movie } from '../types';

interface SimpleForYouProps {
  onPressMovie?: (movie: Movie) => void;
  isMovieSaved?: (id: string) => boolean;
  isMovieWatched?: (id: string) => boolean;
  getMovieRating?: (id: string) => "loved" | "liked" | "disliked" | null;
  getRatingIcon?: (rating: "loved" | "liked" | "disliked" | null) => string;
}

export const SimpleForYou: React.FC<SimpleForYouProps> = ({
  onPressMovie,
  isMovieSaved,
  isMovieWatched,
  getMovieRating,
  getRatingIcon
}) => {
  const { recommendations, loading, error, refreshRecommendations } = useSimpleRecommendations();
  const { addToLibrary, updateMovieRating } = useLibrary();

  // Convert recommendation to Movie format
  const convertRecommendationToMovie = (rec: SimpleRecommendation): Movie => ({
    id: rec.id,
    title: rec.title,
    year: rec.year,
    director: rec.director,
    poster: rec.poster,
    genre: rec.genre.join(', '),
    runtime: rec.runtime.toString(),
    dateAdded: new Date().toISOString(),
    isWatched: false,
    watchStatus: 'plan' as const,
    rating: null,
  });

  // Handle movie press
  const handleMoviePress = (recommendation: SimpleRecommendation) => {
    if (onPressMovie) {
      const movie = convertRecommendationToMovie(recommendation);
      onPressMovie(movie);
    }
  };

  // Handle rating
  const handleRating = async (recommendation: SimpleRecommendation, rating: 'loved' | 'liked' | 'disliked') => {
    try {
      // Add to library with rating
      const movie = convertRecommendationToMovie(recommendation);
      await addToLibrary({
        ...movie,
        isWatched: true,
        watchStatus: 'watched' as const,
        rating,
      });

      Alert.alert(
        'Rating Saved!',
        `You ${rating} "${recommendation.title}". We'll use this to improve your recommendations!`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error saving rating:', error);
      Alert.alert('Error', 'Failed to save rating. Please try again.');
    }
  };

  // Handle save
  const handleSave = async (recommendation: SimpleRecommendation) => {
    try {
      const movie = convertRecommendationToMovie(recommendation);
      await addToLibrary({
        ...movie,
        isWatched: false,
        watchStatus: 'plan' as const,
      });

      Alert.alert(
        'Movie Saved!',
        `"${recommendation.title}" has been added to your watchlist.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error saving movie:', error);
      Alert.alert('Error', 'Failed to save movie. Please try again.');
    }
  };

  // Render individual recommendation item
  const renderRecommendationItem = ({ item }: { item: SimpleRecommendation }) => {
    const isWatched = isMovieWatched ? isMovieWatched(item.id) : false;
    const isSaved = isMovieSaved ? isMovieSaved(item.id) : false;
    const currentRating = getMovieRating ? getMovieRating(item.id) : null;

    return (
      <View style={styles.recommendationItem}>
        <TouchableOpacity
          style={styles.posterContainer}
          onPress={() => handleMoviePress(item)}
          activeOpacity={0.8}
        >
          <Image
            source={{ uri: item.poster }}
            style={styles.poster}
            resizeMode="cover"
          />
        </TouchableOpacity>

        <View style={styles.movieInfo}>
          <Text style={styles.movieTitle} numberOfLines={2}>
            {item.title}
          </Text>
          
          {item.year > 0 && (
            <Text style={styles.movieYear}>{item.year}</Text>
          )}


        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.title}>For You</Text>
            <Text style={styles.movieCount}>0 movies</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Finding movies for you...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.title}>For You</Text>
            <Text style={styles.movieCount}>0 movies</Text>
          </View>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </View>
    );
  }

  if (recommendations.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.title}>For You</Text>
            <Text style={styles.movieCount}>0 movies</Text>
          </View>
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No recommendations yet. Start watching and rating movies to discover your favorite genres!</Text>
        </View>
      </View>
    );
  }

    return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>For You</Text>
          <Text style={styles.movieCount}>
            {Math.min(recommendations.length, 6)} movies
          </Text>
        </View>
      </View>

      <FlatList
        data={recommendations.slice(0, 6)}
        renderItem={renderRecommendationItem}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 32,
  },
  header: {
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  movieCount: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  listContainer: {
    paddingHorizontal: 8,
  },
  recommendationItem: {
    width: 120,
    marginRight: 12,
  },
  posterContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: 0.66,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#181818',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#333',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
  },
  poster: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },

  movieInfo: {
    marginTop: 8,
  },
  movieTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  movieYear: {
    color: '#888',
    fontSize: 11,
    textAlign: 'left',
    fontFamily: 'monospace',
  },


  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontFamily: 'monospace',
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorText: {
    color: '#e74c3c',
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'monospace',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#ccc',
    textAlign: 'center',
    fontFamily: 'monospace',
  },
});
