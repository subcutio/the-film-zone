import React from 'react';
import { View, Text, Image, StyleSheet, FlatList, TouchableOpacity, Platform, StatusBar, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Movie } from '../types';
import { formatRuntime } from '../utils/runtimeUtils';

interface TrendingMoviesScreenProps {
  navigation: any;
  onPressMovie?: (movie: Movie) => void;
}

const trendingMovies: Movie[] = [
  { 
    id: '1',
    title: 'Inception',
    year: 2010,
    rating: 8.8,
    genre: ['Action', 'Adventure', 'Sci-Fi'],
    director: 'Christopher Nolan',
    poster: 'https://m.media-amazon.com/images/I/51v5ZpFyaFL._AC_SY679_.jpg',
    runtime: '2h 28m'
  },
  { 
    id: '2',
    title: 'Barbie',
    year: 2023,
    rating: 7.0,
    genre: ['Adventure', 'Comedy', 'Fantasy'],
    director: 'Greta Gerwig',
    poster: 'https://m.media-amazon.com/images/I/81U3l6vKQbL._AC_SY679_.jpg',
    runtime: '1h 54m'
  },
  { 
    id: '3',
    title: 'Oppenheimer',
    year: 2023,
    rating: 8.4,
    genre: ['Biography', 'Drama', 'History'],
    director: 'Christopher Nolan',
    poster: 'https://m.media-amazon.com/images/I/91Tq3pVwK6L._AC_SY679_.jpg',
    runtime: '3h 0m'
  },
  { 
    id: '4',
    title: 'Dune',
    year: 2021,
    rating: 8.0,
    genre: ['Action', 'Adventure', 'Drama'],
    director: 'Denis Villeneuve',
    poster: 'https://m.media-amazon.com/images/I/71niXI3lxlL._AC_SY679_.jpg',
    runtime: '2h 35m'
  },
  { 
    id: '5',
    title: 'The Dark Knight',
    year: 2008,
    rating: 9.0,
    genre: ['Action', 'Crime', 'Drama'],
    director: 'Christopher Nolan',
    poster: 'https://m.media-amazon.com/images/I/81p+xe8cbnL._AC_SY679_.jpg',
    runtime: '2h 32m'
  },
  { 
    id: '6',
    title: 'Interstellar',
    year: 2014,
    rating: 8.6,
    genre: ['Adventure', 'Drama', 'Sci-Fi'],
    director: 'Christopher Nolan',
    poster: 'https://m.media-amazon.com/images/I/81A-mvlo+QL._AC_SY679_.jpg',
    runtime: '2h 49m'
  },
  { 
    id: '7',
    title: 'Avatar',
    year: 2009,
    rating: 7.8,
    genre: ['Action', 'Adventure', 'Fantasy'],
    director: 'James Cameron',
    poster: 'https://m.media-amazon.com/images/I/91zAyR2QpRL._AC_SY679_.jpg',
    runtime: '2h 42m'
  },
  { 
    id: '8',
    title: 'Joker',
    year: 2019,
    rating: 8.4,
    genre: ['Crime', 'Drama', 'Thriller'],
    director: 'Todd Phillips',
    poster: 'https://m.media-amazon.com/images/I/81G+eA4lJ-L._AC_SY679_.jpg',
    runtime: '2h 2m'
  },
  { 
    id: '9',
    title: 'Parasite',
    year: 2019,
    rating: 8.5,
    genre: ['Comedy', 'Drama', 'Thriller'],
    director: 'Bong Joon-ho',
    poster: 'https://m.media-amazon.com/images/I/81nCqY2FJGL._AC_SY679_.jpg',
    runtime: '2h 12m'
  },
  { 
    id: '10',
    title: 'Avengers: Endgame',
    year: 2019,
    rating: 8.4,
    genre: ['Action', 'Adventure', 'Drama'],
    director: 'Anthony Russo',
    poster: 'https://m.media-amazon.com/images/I/91z5KuonXrL._AC_SY679_.jpg',
    runtime: '3h 1m'
  },
];

export const TrendingMoviesScreen = ({ navigation, onPressMovie }: TrendingMoviesScreenProps) => {
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    // Simulate fetching new data (in a real app, this would fetch from an API)
    setTimeout(() => {
      setRefreshing(false);
    }, 1500); // 1.5 second delay to show the refresh indicator
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        contentContainerStyle={{ paddingTop: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#fff"
            colors={["#fff"]}
            progressBackgroundColor="#000"
          />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.listHeaderTitle}>#TrendingToday</Text>
            <Text style={styles.listHeaderSubtitle}>Today's most popular titles.</Text>
          </View>
        }
        data={trendingMovies}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.trendingMovieCard}
            onPress={() => {
              if (onPressMovie) {
                onPressMovie(item);
              }
            }}
          >
            <Text style={styles.trendingRank}>#{item.id}</Text>
            <Image source={{ uri: item.poster }} style={styles.trendingPoster} />
            <View style={{ flex: 1 }}>
              <Text style={styles.trendingTitle}>{item.title}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  trendingMovieCard: {
    flexDirection: 'row',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 12,
    marginBottom: 4,
    alignItems: 'center',
  },
  trendingRank: { color: '#1DA1F2', fontWeight: 'bold', fontSize: 18, width: 40 },
  trendingPoster: { width: 48, height: 72, borderRadius: 8, marginRight: 12 },
  trendingTitle: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  listHeader: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 20,
  },
  listHeaderTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  listHeaderSubtitle: {
    color: '#888',
    fontSize: 16,
    lineHeight: 22,
  },
}); 