import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width: screenWidth } = Dimensions.get('window');

interface GenreSquare {
  id: number;
  name: string;
  icon: string;
  color: string;
  imageUrl?: string;
}

interface GenreSquaresProps {
  onGenrePress: (genre: GenreSquare) => void;
}

const GENRE_SQUARES: GenreSquare[] = [
  {
    id: 53,
    name: 'Thriller',
    icon: 'flash',
    color: '#000000',
    imageUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' // Blade Runner 2049
  },
  {
    id: 27,
    name: 'Horror',
    icon: 'skull',
    color: '#000000',
    imageUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' // Placeholder
  },
  {
    id: 14,
    name: 'Fantasy',
    icon: 'sparkles',
    color: '#000000',
    imageUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' // Placeholder
  },
  {
    id: 35,
    name: 'Comedy',
    icon: 'happy',
    color: '#000000',
    imageUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' // Placeholder
  },
  {
    id: 9648,
    name: 'Mystery',
    icon: 'search',
    color: '#000000',
    imageUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' // Placeholder
  },
  {
    id: 80,
    name: 'Crime',
    icon: 'shield',
    color: '#000000',
    imageUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' // Placeholder
  },
  {
    id: 28,
    name: 'Action',
    icon: 'flame',
    color: '#000000',
    imageUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' // Placeholder
  },
  {
    id: 18,
    name: 'Drama',
    icon: 'theater-masks',
    color: '#000000',
    imageUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' // Placeholder
  }
];

const GenreSquares: React.FC<GenreSquaresProps> = ({ onGenrePress }) => {
  const posterWidth = (screenWidth - 128) / 4; // 4 posters per row with padding and margins
  const posterHeight = (posterWidth / 0.66) * 0.34; // 66% reduction in height (34% of original height)

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Genres</Text>
      <View style={styles.gridContainer}>
        {GENRE_SQUARES.map((genre, index) => (
          <TouchableOpacity
            key={genre.id}
            style={[
              styles.genreSquare,
              {
                width: posterWidth,
                height: posterHeight,
                backgroundColor: genre.color,
              }
            ]}
            onPress={() => onGenrePress(genre)}
            activeOpacity={0.8}
          >
            <Text style={styles.genreName}>{genre.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  genreSquare: {
    borderRadius: 10, // Match the For You posters border radius
    marginBottom: 12,
    marginHorizontal: 8, // Add horizontal spacing between posters
    overflow: 'hidden',
    position: 'relative',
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
  genreImage: {
    width: '100%',
    height: '100%',
  },
  iconContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  genreName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    fontFamily: 'monospace',
  },
});

export default GenreSquares;
