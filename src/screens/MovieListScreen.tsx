import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { Movie as LibraryMovie } from '../context/LibraryContext';

interface MovieListScreenProps {
  title: string;
  movies: LibraryMovie[];
  onPressMovie?: (movie: LibraryMovie) => void;
  onBack: () => void;
}

export const MovieListScreen: React.FC<MovieListScreenProps> = ({
  title,
  movies,
  onPressMovie,
  onBack,
}) => {
  const [sortBy, setSortBy] = useState<'date' | 'title' | 'rating'>('date');

  const sortedMovies = [...movies].sort((a, b) => {
    switch (sortBy) {
      case 'date':
        return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
      case 'title':
        return a.title.localeCompare(b.title);
      case 'rating':
        const ratingOrder = { 'loved': 3, 'liked': 2, 'disliked': 1, undefined: 0 };
        return (ratingOrder[b.rating as keyof typeof ratingOrder] || 0) - (ratingOrder[a.rating as keyof typeof ratingOrder] || 0);
      default:
        return 0;
    }
  });

  const renderMovieItem = ({ item }: { item: LibraryMovie }) => {
    const getRatingIcon = (rating: 'loved' | 'liked' | 'disliked') => {
      switch (rating) {
        case 'loved': return 'heart';
        case 'liked': return 'thumbs-up';
        case 'disliked': return 'thumbs-down';
        default: return 'help-circle';
      }
    };

    const getRatingColor = (rating: 'loved' | 'liked' | 'disliked') => {
      switch (rating) {
        case 'loved': return '#FF6B6B';
        case 'liked': return '#4ECDC4';
        case 'disliked': return '#95A5A6';
        default: return '#666';
      }
    };

    const formatDate = (dateString: string) => {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      });
    };

    return (
      <TouchableOpacity
        style={styles.movieItem}
        onPress={() => onPressMovie?.(item)}
        activeOpacity={0.7}
      >
        <Image 
          source={{ uri: item.poster }} 
          style={styles.moviePoster}
          resizeMode="cover"
        />
        <View style={styles.movieInfo}>
          <Text style={styles.movieTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.movieYear}>{item.year}</Text>
          {item.director && (
            <Text style={styles.movieDirector}>by {item.director}</Text>
          )}
          <View style={styles.movieMeta}>
            {item.rating && (
              <View style={styles.ratingContainer}>
                <Ionicons 
                  name={getRatingIcon(item.rating)} 
                  size={16} 
                  color={getRatingColor(item.rating)} 
                />
                <Text style={[styles.ratingText, { color: getRatingColor(item.rating) }]}>
                  {item.rating.charAt(0).toUpperCase() + item.rating.slice(1)}
                </Text>
              </View>
            )}
            <Text style={styles.dateText}>
              {formatDate(item.dateAdded)}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#666" />
      </TouchableOpacity>
    );
  };

  const renderSortButton = (type: 'date' | 'title' | 'rating', label: string) => (
    <TouchableOpacity
      style={[styles.sortButton, sortBy === type && styles.sortButtonActive]}
      onPress={() => setSortBy(type)}
    >
      <Text style={[styles.sortButtonText, sortBy === type && styles.sortButtonTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Header title={title} showNotifications={false} />
      
      {/* Sort Options */}
      <View style={styles.sortContainer}>
        {renderSortButton('date', 'Date Added')}
        {renderSortButton('title', 'Title')}
        {renderSortButton('rating', 'Rating')}
      </View>

      {/* Movie Count */}
      <View style={styles.countContainer}>
        <Text style={styles.countText}>
          {movies.length} {movies.length === 1 ? 'movie' : 'movies'}
        </Text>
      </View>

      <FlatList
        data={sortedMovies}
        keyExtractor={(item) => item.id}
        renderItem={renderMovieItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="film-outline" size={48} color="#666" />
            <Text style={styles.emptyStateTitle}>No Movies Found</Text>
            <Text style={styles.emptyStateText}>
              Your {title.toLowerCase()} movies will appear here
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  sortContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
  },
  sortButtonActive: {
    backgroundColor: '#333',
    borderColor: '#fff',
  },
  sortButtonText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  sortButtonTextActive: {
    color: '#fff',
  },
  countContainer: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  countText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  movieItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  moviePoster: {
    width: 50,
    height: 75,
    borderRadius: 4,
  },
  movieInfo: {
    flex: 1,
    marginLeft: 12,
  },
  movieTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  movieYear: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  movieDirector: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  movieMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  dateText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
});

export default MovieListScreen; 