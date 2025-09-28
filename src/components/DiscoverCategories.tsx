import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Movie } from '../types';
import { getMovieDetails, discoverMovies } from '../services/tmdbApi';
import { DiscoverCategory, getActiveCategories } from '../config/discoverCategories';

interface DiscoverCategoriesProps {
  onPressMovie?: (movie: Movie) => void;
  isMovieSaved?: (id: string) => boolean;
  isMovieWatched?: (id: string) => boolean;
  getMovieRating?: (id: string) => "loved" | "liked" | "disliked" | null;
  getMovieRecommendation?: (id: string) => "loved" | "liked" | "disliked" | null;
  getRatingIcon?: (rating: "loved" | "liked" | "disliked" | null) => string;
  getRecommendationIcon?: (wouldRecommend: "loved" | "liked" | "disliked" | null) => string;
}

const DiscoverCategories: React.FC<DiscoverCategoriesProps> = ({
  onPressMovie,
  isMovieSaved,
  isMovieWatched,
  getMovieRating,
  getMovieRecommendation,
  getRatingIcon,
  getRecommendationIcon
}) => {
  const [categoryData, setCategoryData] = useState<{ [key: string]: Movie[] }>({});
  const [loading, setLoading] = useState<{ [key: string]: boolean }>({});
  const [usedMovieIds, setUsedMovieIds] = useState<Set<string>>(new Set());

  const categories = getActiveCategories();

  // Fetch movies for a category
  const fetchCategoryMovies = async (category: DiscoverCategory) => {
    if (categoryData[category.id] || loading[category.id]) return;
    
    setLoading(prev => ({ ...prev, [category.id]: true }));
    
    try {
      let movies: Movie[] = [];

      if (category.type === 'curated') {
        // Fetch specific movies by ID
        const moviePromises = category.movieIds.map(async (movieId: string) => {
          try {
            const movieData = await getMovieDetails(movieId);
            return movieData;
          } catch (error) {
            console.error(`Error fetching movie ${movieId}:`, error);
            return null;
          }
        });
        
        const fetchedMovies = await Promise.all(moviePromises);
        movies = fetchedMovies.filter(movie => movie !== null);
      } else {
        // Fetch movies based on filters/genre
        const response = await discoverMovies({
          withGenres: category.genreId,
          sortBy: category.filters?.sortBy || 'popularity.desc',
          'vote_average.gte': category.filters?.voteAverageMin || 7.0,
          'vote_count.gte': category.filters?.voteCountMin || 100,
          'primary_release_date.gte': category.filters?.releaseDateMin,
          'primary_release_date.lte': category.filters?.releaseDateMax,
          page: 1
        });
        
        movies = response.movies.slice(0, category.maxMovies || 6);
      }

      // Filter out duplicates for non-curated categories
      if (category.type !== 'curated') {
        const availableMovies = movies.filter(movie => !usedMovieIds.has(movie.id));
        movies = availableMovies.slice(0, category.maxMovies || 6);
        
        // Add to used set
        setUsedMovieIds(prev => {
          const newSet = new Set(prev);
          movies.forEach(movie => newSet.add(movie.id));
          return newSet;
        });
      }

      setCategoryData(prev => ({ 
        ...prev, 
        [category.id]: movies
      }));
      
      console.log(`✅ ${category.title} loaded:`, {
        categoryId: category.id,
        totalResults: movies.length,
        movies: movies.map(m => ({ id: m.id, title: m.title, rating: m.rating, year: m.year }))
      });
      
    } catch (error) {
      console.error(`Error fetching ${category.title}:`, error);
    } finally {
      setLoading(prev => ({ ...prev, [category.id]: false }));
    }
  };

  // Fetch all categories on mount
  useEffect(() => {
    categories.forEach(category => {
      fetchCategoryMovies(category);
    });
  }, []);

  // Render movie item for horizontal layout
  const renderHorizontalMovie = ({ item, index, categoryId }: { item: Movie; index: number; categoryId: string }) => (
    <View style={[
      styles.genreRowItemContainer,
      // Staff Picks gets larger size, others use smaller size
      categoryId === 'staff-picks' ? { width: 150 } : { width: 90 }, // Staff Picks: 150px, Others: 90px
    ]}>
      <TouchableOpacity 
        style={styles.genreRowItem}
        activeOpacity={0.8}
        onPress={() => onPressMovie?.(item)}
      >
        <Image source={{ uri: item.poster }} style={styles.genreRowPoster} />
        
        {/* Status icons */}
        <View style={styles.genreRowTopIcons}>
          {isMovieSaved?.(item.id) && (
            <View style={styles.genreRowStatusIconContainer}>
              <Ionicons name="bookmark" size={14} color="#fff" />
            </View>
          )}
          
          {isMovieWatched?.(item.id) && getMovieRating?.(item.id) && 
           getMovieRating(item.id) !== getMovieRecommendation?.(item.id) && (
            <View style={styles.genreRowStatusIconContainer}>
              <Ionicons 
                name={getRatingIcon?.(getMovieRating(item.id)) || 'star'} 
                size={14} 
                color="#fff" 
              />
            </View>
          )}
          
          {isMovieWatched?.(item.id) && getMovieRecommendation?.(item.id) && (
            <View style={styles.genreRowStatusIconContainer}>
              <Ionicons 
                name={getRecommendationIcon?.(getMovieRecommendation(item.id)) || 'star'} 
                size={14} 
                color="#fff" 
              />
            </View>
          )}
        </View>
      </TouchableOpacity>
      
      {/* Movie info underneath poster */}
      <View style={styles.genreRowTextContainer}>
        <Text style={styles.genreRowTitle} numberOfLines={1} ellipsizeMode="tail">
          {item.title}
        </Text>
        {item.director && (
          <Text style={styles.genreRowDirector} numberOfLines={1}>
            {item.director}
          </Text>
        )}
      </View>
    </View>
  );

  // Render movie item for grid layout
  const renderGridMovie = ({ item, index }: { item: Movie; index: number }) => (
    <View style={styles.gridItemContainer}>
      <TouchableOpacity 
        style={styles.genreRowItem}
        activeOpacity={0.8}
        onPress={() => onPressMovie?.(item)}
      >
        <Image source={{ uri: item.poster }} style={styles.genreRowPoster} />
        
        {/* Status icons */}
        <View style={styles.genreRowTopIcons}>
          {isMovieSaved?.(item.id) && (
            <View style={styles.genreRowStatusIconContainer}>
              <Ionicons name="bookmark" size={14} color="#fff" />
            </View>
          )}
          
          {isMovieWatched?.(item.id) && getMovieRating?.(item.id) && 
           getMovieRating(item.id) !== getMovieRecommendation?.(item.id) && (
            <View style={styles.genreRowStatusIconContainer}>
              <Ionicons 
                name={getRatingIcon?.(getMovieRating(item.id)) || 'star'} 
                size={14} 
                color="#fff" 
              />
            </View>
          )}
          
          {isMovieWatched?.(item.id) && getMovieRecommendation?.(item.id) && (
            <View style={styles.genreRowStatusIconContainer}>
              <Ionicons 
                name={getRecommendationIcon?.(getMovieRecommendation(item.id)) || 'star'} 
                size={14} 
                color="#fff" 
              />
            </View>
          )}
        </View>
      </TouchableOpacity>
      
      {/* Movie info underneath poster */}
      <View style={styles.genreRowTextContainer}>
        <Text style={styles.genreRowTitle} numberOfLines={1} ellipsizeMode="tail">
          {item.title}
        </Text>
        {item.director && (
          <Text style={styles.genreRowDirector} numberOfLines={1}>
            {item.director}
          </Text>
        )}
      </View>
    </View>
  );

  // Render category section
  const renderCategory = ({ item: category }: { item: DiscoverCategory }) => {
    const movies = categoryData[category.id] || [];
    const isLoading = loading[category.id];

    if (isLoading) {
      return (
        <View style={styles.categoryContainer}>
          <View style={styles.categoryHeader}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <Text style={styles.categoryTitle}>{category.title}</Text>
              <Text style={{
                color: '#888',
                fontSize: 12,
                fontFamily: 'monospace',
              }}>
                Loading...
              </Text>
            </View>
          </View>
          <View style={styles.loadingContainer}>
            <ActivityIndicator color="#fff" size="small" />
          </View>
        </View>
      );
    }

    if (movies.length === 0) {
      return null;
    }

    return (
      <View style={styles.categoryContainer}>
        <View style={styles.categoryHeader}>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <Text style={styles.categoryTitle}>{category.title}</Text>
            <Text style={{
              color: '#888',
              fontSize: 12,
              fontFamily: 'monospace',
            }}>
              {movies.length} movies
            </Text>
          </View>
        </View>

        {category.layout === 'horizontal' && (
          <FlatList
            data={movies}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalListContainer}
            renderItem={({ item, index }) => renderHorizontalMovie({ item, index, categoryId: category.id })}
          />
        )}

        {category.layout === 'grid' && (
          <FlatList
            data={movies}
            keyExtractor={(item) => item.id}
            numColumns={2}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
            contentContainerStyle={styles.gridListContainer}
            renderItem={renderGridMovie}
            columnWrapperStyle={styles.gridRow}
          />
        )}

        {category.layout === 'masonry' && (
          <FlatList
            data={movies}
            keyExtractor={(item) => item.id}
            numColumns={2}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
            contentContainerStyle={styles.masonryListContainer}
            renderItem={renderGridMovie}
            columnWrapperStyle={styles.gridRow}
          />
        )}
      </View>
    );
  };

  return (
    <FlatList
      data={categories}
      keyExtractor={(item) => item.id}
      renderItem={renderCategory}
      showsVerticalScrollIndicator={false}
      scrollEnabled={false}
      contentContainerStyle={styles.container}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    paddingBottom: 24,
  },
  categoryContainer: {
    marginBottom: 32,
  },
  categoryHeader: {
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  categoryTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  categoryDescription: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  horizontalListContainer: {
    paddingHorizontal: 8,
  },
  gridListContainer: {
    paddingHorizontal: 8,
  },
  masonryListContainer: {
    paddingHorizontal: 8,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  // Genre Row Styles - Matching the original FeedScreen exactly
  genreRowItemContainer: {
    width: 120,
    marginRight: 12,
  },
  // Grid-specific container for 2-column layout
  gridItemContainer: {
    width: '48%', // Leave some space between columns
    marginBottom: 16,
  },
  genreRowItem: {
    width: '100%',
    aspectRatio: 0.66, // Same aspect ratio as main grid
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
  genreRowPoster: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  genreRowTopIcons: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 4,
  },
  genreRowStatusIconContainer: {
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  genreRowTextContainer: {
    marginTop: 8,
  },
  genreRowTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  genreRowDirector: {
    color: '#888',
    fontSize: 11,
    textAlign: 'left',
    fontFamily: 'monospace',
  },
});

export default DiscoverCategories;
