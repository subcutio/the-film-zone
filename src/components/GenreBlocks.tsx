import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface GenreBlock {
  id: number;
  name: string;
  color: string;
  posterUrl?: string;
}

interface GenreBlocksProps {
  onGenrePress: (genre: GenreBlock) => void;
}

const GENRE_BLOCKS: GenreBlock[] = [
  { id: 28, name: 'ACTION', color: '#000000' },
  { id: 12, name: 'ADVENTURE', color: '#000000' },
  { id: 35, name: 'COMEDY', color: '#000000' },
  { id: 18, name: 'DRAMA', color: '#000000' },
  { id: 27, name: 'HORROR', color: '#000000' },
  { id: 878, name: 'SCI-FI', color: '#000000' },
  { id: 53, name: 'THRILLER', color: '#000000' },
  { id: 9648, name: 'MYSTERY', color: '#000000' },
  { id: 14, name: 'FANTASY', color: '#000000' },
  { id: 16, name: 'ANIMATION', color: '#000000' },
  { id: 10749, name: 'ROMANCE', color: '#000000' },
  { id: 10751, name: 'FAMILY', color: '#000000' },
];

const GenreBlocks: React.FC<GenreBlocksProps> = ({ onGenrePress }) => {

  const renderGenreBlock = (genre: GenreBlock) => {
    // Get the appropriate icon for each genre
    const getGenreIcon = (genreName: string) => {
      switch (genreName) {
        case 'ACTION': return 'flash';
        case 'ADVENTURE': return 'compass';
        case 'COMEDY': return 'happy';
        case 'DRAMA': return 'help-circle';
        case 'HORROR': return 'skull';
        case 'SCI-FI': return 'rocket';
        case 'THRILLER': return 'eye';
        case 'MYSTERY': return 'search';
        case 'FANTASY': return 'star';
        case 'ANIMATION': return 'color-palette';
        case 'ROMANCE': return 'heart';
        case 'FAMILY': return 'home';
        default: return 'film';
      }
    };

    return (
      <TouchableOpacity
        key={genre.id}
        style={styles.genreBlock}
        onPress={() => onGenrePress(genre)}
        activeOpacity={0.8}
      >
        <View style={styles.genreContent}>
          <Ionicons 
            name={getGenreIcon(genre.name) as any} 
            size={24} 
            color="#fff" 
            style={styles.genreIcon}
          />
          <Text style={styles.genreName}>{genre.name}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Browse by Genre</Text>
      <View style={styles.genreGrid}>
        {GENRE_BLOCKS.map(renderGenreBlock)}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  genreBlock: {
    width: '48%',
    height: 100,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  genreContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  genreIcon: {
    marginBottom: 8,
  },
  genreName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
    textAlign: 'center',
    textTransform: 'uppercase',
  },

});

export default GenreBlocks;
