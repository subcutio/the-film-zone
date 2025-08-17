import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, TextInput, FlatList, Dimensions, ScrollView, Alert, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { useLibrary } from '../context/LibraryContext';
import { Movie as LibraryMovie, Review } from '../context/LibraryContext';
import { Movie } from '../types';
import { ENV } from '../config/env';
import { formatRuntime, runtimeToMinutes } from '../utils/runtimeUtils';
import { useUserProfile } from '../context/UserProfileContext';
import { useProfile } from '../context/ProfileContext';
import { useUsers } from '../context/UsersContext';

// Add this import for navigation focus effect
import { useFocusEffect } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';

// TMDB Genre ID to Name mapping
const GENRE_MAP: { [key: number]: string } = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

interface LibraryScreenProps {
  onPressMovie?: (movie: Movie) => void;
  initialActiveTab?: string;
  onTabChange?: (tab: string) => void;
  onOpenGenres?: () => void;
  onOpenDirectors?: () => void;
  onOpenActors?: () => void;
  onOpenDecades?: () => void;
  onOpenCompanions?: () => void;
  onOpenLeaderboard?: () => void;

  onOpenRatingDistribution?: () => void;
  onOpenWatchStats?: () => void;
  onOpenSettings?: () => void;
  onOpenProfile?: () => void;
  onBack?: () => void;
  showBackButton?: boolean;
}

const LibraryScreen: React.FC<LibraryScreenProps> = ({ 
  onPressMovie, 
  initialActiveTab = 'All',
  onTabChange,
  onOpenGenres,
  onOpenDirectors,
  onOpenActors,
  onOpenDecades,
  onOpenCompanions,
  onOpenLeaderboard,

  onOpenRatingDistribution,
  onOpenWatchStats,
  onOpenSettings,
  onOpenProfile,
  onBack,
  showBackButton
}) => {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState(initialActiveTab);
  const [ratingFilter, setRatingFilter] = useState<'loved' | 'liked' | 'disliked' | null>(null);
  const { library, removeFromLibrary, addToLibrary, removeDuplicates, loading, reviews, removeReview } = useLibrary();
  



  const { userProfile } = useUserProfile();
  const { profilePictureUri } = useProfile();
  const [selectedSaved, setSelectedSaved] = useState<LibraryMovie | null>(null);
  const [savedModalVisible, setSavedModalVisible] = useState(false);
  const [showLevelBanner, setShowLevelBanner] = useState(true);
  const navigation = useNavigation();

  // Bulk Add functionality
  const [bulkAddModalVisible, setBulkAddModalVisible] = useState(false);
  const [bulkSearchQuery, setBulkSearchQuery] = useState('');
  const [bulkSearchResults, setBulkSearchResults] = useState<Movie[]>([]);
  const [selectedMovies, setSelectedMovies] = useState<Movie[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Helper function to convert genre IDs to names
  const getGenreName = (genreId: string): string => {
    const numId = parseInt(genreId, 10);
    return GENRE_MAP[numId] || genreId;
  };
  

  
  // --- Scroll restoration logic ---
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollPositionRef = useRef(0); // Use ref to persist value between renders
  const [shouldRestoreScroll, setShouldRestoreScroll] = useState(false);

  // Save scroll position on scroll
  const handleScroll = (event: any) => {
    const newPosition = event.nativeEvent.contentOffset.y;
    scrollPositionRef.current = newPosition;
    console.log('Scroll position updated:', newPosition);
  };

  // Restore scroll position when component mounts and shouldRestoreScroll is true
  React.useEffect(() => {
    if (shouldRestoreScroll && scrollViewRef.current && scrollPositionRef.current > 0) {
      console.log('Restoring scroll position to:', scrollPositionRef.current);
      scrollViewRef.current.scrollTo({ y: scrollPositionRef.current, animated: false });
      setShouldRestoreScroll(false);
    }
  }, [shouldRestoreScroll]);

  // Set flag to restore scroll when returning from navigation
  const handleNavigationAway = () => {
    setShouldRestoreScroll(true);
  };

  // Debug: Check for duplicates when library changes
  React.useEffect(() => {
    if (library.length > 0) {
      const seen = new Set();
      const duplicates = library.filter((movie) => {
        const duplicate = seen.has(movie.id);
        seen.add(movie.id);
        return duplicate;
      });
      
      if (duplicates.length > 0) {
        console.log('LibraryScreen Debug - Found duplicates:', duplicates.map(m => ({ id: m.id, title: m.title, rating: m.rating })));
      }
    }
  }, [library]);



  // Filter movies based on search
  const filtered = library.filter((movie) => {
    const matchesSearch = movie.title.toLowerCase().includes(search.toLowerCase()) ||
                         (movie.director && movie.director.toLowerCase().includes(search.toLowerCase())) ||
                         (movie.genre && movie.genre.toLowerCase().includes(search.toLowerCase()));
    
    // Apply tab filtering
    let tabFiltered = false;
    const isWatched = movie.isWatched ?? false;
    switch (activeTab) {
      case 'All':
        tabFiltered = matchesSearch; // Show all movies (saved or watched)
        break;
      case 'Saved':
        tabFiltered = matchesSearch && !isWatched; // Show only saved movies (not watched)
        break;
      case 'Watched':
        tabFiltered = isWatched && matchesSearch; // Show only watched movies
        break;
      case 'Reviews':
        tabFiltered = false; // Reviews are handled separately
        break;
      default:
        tabFiltered = matchesSearch;
    }
    
    // Apply rating filter if active and we're on Watched tab
    if (ratingFilter && activeTab === 'Watched' && isWatched) {
      return tabFiltered && movie.rating === ratingFilter;
    }
    
    return tabFiltered;
  }).sort((a, b) => {
    // Sort by most recent first (newest dateAdded first)
    return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
  });





  // Get watched movies for grid, sorted by most recently added
  const watchedMovies = library.filter((movie) => movie.isWatched)
    .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());

  const handleMainTabPress = (tab: string) => {
    setActiveTab(tab);
    // Clear rating filter when switching tabs
    setRatingFilter(null);
    // Notify parent component of tab change
    onTabChange?.(tab);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'saved': return { name: 'bookmark-outline', color: '#666' };
      case 'watching': return { name: 'play-circle-outline', color: '#007AFF' };
      case 'watched': return { name: 'checkmark-circle-outline', color: '#34C759' };
      case 'loved': return { name: 'heart', color: '#FF6B6B' };
      case 'liked': return { name: 'thumbs-up', color: '#4ECDC4' };
      case 'disliked': return { name: 'thumbs-down', color: '#95A5A6' };
      case 'reviewed': return { name: 'create-outline', color: '#007AFF' };
      default: return { name: 'bookmark-outline', color: '#666' };
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'saved': return 'Saved to watch';
      case 'watching': return 'Currently watching';
      case 'watched': return 'Watched';
      case 'loved': return 'Loved';
      case 'liked': return 'Liked';
      case 'disliked': return 'Disliked';
      case 'reviewed': return 'Reviewed';
      default: return 'Saved';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleRemoveMovie = (movieId: string, movieTitle: string) => {
    Alert.alert(
      'Remove Movie',
      `Are you sure you want to remove "${movieTitle}" from your library?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removeFromLibrary(movieId) }
      ]
    );
  };

  const handleRemoveReview = async (reviewId: string, movieTitle: string) => {
    Alert.alert(
      'Remove Review',
      `Are you sure you want to remove your review for "${movieTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive', 
          onPress: async () => {
            try {
              // Remove from LibraryContext
              await removeReview(reviewId);
              console.log('LibraryScreen - Review removed from LibraryContext');
            } catch (error) {
              console.error('LibraryScreen - Error removing review:', error);
              Alert.alert('Error', 'Failed to remove review');
            }
          }
        }
      ]
    );
  };

  const handleMoviePress = (movie: LibraryMovie) => {
    if (onPressMovie) {
      // Convert LibraryContext Movie to types Movie format
      const convertedMovie: Movie = {
        id: movie.id,
        title: movie.title,
        year: movie.year || 0,
        poster: movie.poster,
        rating: 0, // Default rating since LibraryContext Movie doesn't have rating
        genre: movie.genre ? movie.genre.split(', ') : [],
        director: movie.director,
        runtime: movie.runtime || '',
      };
      onPressMovie(convertedMovie);
    }
  };

  const handleReviewMoviePress = (review: Review) => {
    if (onPressMovie) {
      const movie: Movie = {
        id: review.movieId,
        title: review.movieTitle,
        year: parseInt(review.movieYear || '0'),
        poster: review.moviePoster,
        rating: 0,
        genre: review.movieGenre ? [review.movieGenre] : [],
        director: '',
        runtime: '',
      };
      onPressMovie(movie);
    }
  };

  // Bulk Add handlers
  const handleBulkAddPress = () => {
    setBulkAddModalVisible(true);
    setSelectedMovies([]);
    setBulkSearchQuery('');
    setBulkSearchResults([]);
  };

  const handleBulkSearch = async (query: string) => {
    if (query.length < 2) {
      setBulkSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://api.themoviedb.org/3/search/movie?api_key=${ENV.TMDB_API_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1&include_adult=false`
      );
      const data = await response.json();
      
      const movies: Movie[] = data.results?.slice(0, 10).map((movie: any) => ({
        id: movie.id.toString(),
        title: movie.title,
        poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
        backdrop: `https://image.tmdb.org/t/p/original${movie.backdrop_path}`,
        overview: movie.overview,
        releaseDate: movie.release_date,
        rating: movie.vote_average,
        genreIds: movie.genre_ids || [],
      })) || [];
      
      setBulkSearchResults(movies);
    } catch (error) {
      console.error('Error searching movies:', error);
      setBulkSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleMovieSelect = (movie: Movie) => {
    const isSelected = selectedMovies.some(m => m.id === movie.id);
    if (isSelected) {
      setSelectedMovies(selectedMovies.filter(m => m.id !== movie.id));
    } else {
      setSelectedMovies([...selectedMovies, movie]);
    }
  };

  const handleBulkAddMovies = () => {
    // Add all selected movies to the library
    selectedMovies.forEach(movie => {
      const libraryMovie: LibraryMovie = {
        id: movie.id,
        title: movie.title,
        year: movie.year,
        director: movie.director || '',
        poster: movie.poster,
        genre: movie.genre?.join(', ') || '',
        runtime: movie.runtime || '',
        dateAdded: new Date().toISOString(),
        savedList: 'Bulk Added',
        priority: 'medium',
        savedNote: 'Added via bulk add',
      };
      addToLibrary(libraryMovie);
    });
    
    setBulkAddModalVisible(false);
    setSelectedMovies([]);
    setBulkSearchQuery('');
    setBulkSearchResults([]);
  };

  const renderMovieItem = ({ item }: { item: LibraryMovie }) => {
    const getPriorityColor = (priority: 'high' | 'medium' | 'low') => {
      switch (priority) {
        case 'high': return '#FF6B6B';
        case 'medium': return '#FFD93D';
        case 'low': return '#888';
        default: return '#888';
      }
    };

    const getPriorityIcon = (priority: 'high' | 'medium' | 'low') => {
      switch (priority) {
        case 'high': return 'star';
        case 'medium': return 'star-half';
        case 'low': return 'star-outline';
        default: return 'star-outline';
      }
    };

    return (
              <TouchableOpacity 
          style={styles.searchResult} 
          activeOpacity={0.7}
          onPress={() => {
            if (item.isWatched) {
              handleMoviePress(item);
            } else {
              setSelectedSaved(item);
              setSavedModalVisible(true);
            }
          }}
        >
        <View style={styles.moviePosterContainer}>
          {item.poster ? (
            <Image 
              source={{ uri: item.poster }} 
              style={styles.moviePoster}
              onError={(error) => {
                console.log('LibraryScreen Debug - Poster load error for', item.title, ':', error.nativeEvent.error);
                console.log('LibraryScreen Debug - Poster URL was:', item.poster);
                // Try a test URL to see if it's a network issue
                console.log('LibraryScreen Debug - Testing with known working URL: https://image.tmdb.org/t/p/w500/1E5baAaEse26fej7uHcjOgEE2t2.jpg');
              }}
              onLoad={() => console.log('LibraryScreen Debug - Poster loaded successfully for', item.title, ':', item.poster)}
              defaultSource={require('../../assets/icon.png')}
            />
          ) : (
            <View style={[styles.moviePoster, { backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' }]}>
              <Ionicons name="film-outline" size={24} color="#666" />
              <Text style={{ color: '#666', fontSize: 10, textAlign: 'center' }}>No Poster</Text>
            </View>
          )}
          
          {/* Test image to see if image loading works at all */}
          <Image 
            source={{ uri: 'https://image.tmdb.org/t/p/w500/1E5baAaEse26fej7uHcjOgEE2t2.jpg' }} 
            style={[styles.moviePoster, { position: 'absolute', top: 0, left: 0, opacity: 0.1 }]}
            onError={(error) => console.log('LibraryScreen Debug - Test image failed to load:', error.nativeEvent.error)}
            onLoad={() => console.log('LibraryScreen Debug - Test image loaded successfully')}
          />
          {item.isWatched ? (
            <View style={styles.savedIconContainer}>
              <Ionicons name="checkmark-circle" size={16} color="#4ECDC4" />
            </View>
          ) : (
            <View style={styles.savedIconContainer}>
              <Ionicons name="bookmark" size={16} color="#fff" />
            </View>
          )}
        </View>
        <View style={styles.movieInfo}>
          <Text style={styles.movieTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.movieYear}>{item.year}</Text>
          <Text style={styles.movieDirector}>Directed by {item.director}</Text>
          {item.genre ? (
            <Text style={styles.movieGenre}>{item.genre}</Text>
          ) : null}
          {item.runtime ? (
            <Text style={styles.movieRuntime}>{formatRuntime(item.runtime)}</Text>
          ) : null}
          
          {/* Saved movie additional info */}
          {!item.isWatched && (
            <View style={styles.savedInfoContainer}>
              {item.priority && (
                <View style={styles.savedInfoRow}>
                  <Ionicons
                    name={getPriorityIcon(item.priority)}
                    size={14}
                    color={getPriorityColor(item.priority)}
                  />
                  <Text style={[styles.savedInfoText, { color: getPriorityColor(item.priority) }]}>
                    {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)} Priority
                  </Text>
                </View>
              )}
              {item.savedList && item.savedList !== 'watchlist' && (
                <Text style={styles.savedInfoText}>List: {item.savedList}</Text>
              )}
              {item.whenToWatch && (
                <Text style={styles.savedInfoText}>When: {item.whenToWatch}</Text>
              )}
              {item.savedWatchWith && (
                <Text style={styles.savedInfoText}>With: {item.savedWatchWith}</Text>
              )}
              {item.savedNote && (
                <Text style={styles.savedInfoText} numberOfLines={2}>
                  Note: {item.savedNote}
                </Text>
              )}
            </View>
          )}
        </View>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => handleRemoveMovie(item.id, item.title)}
        >
          <Ionicons name="ellipsis-vertical" size={20} color="#666" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderReviewItem = ({ item }: { item: Review }) => {
    const getRatingIcon = (rating: 'loved' | 'liked' | 'disliked') => {
      switch (rating) {
        case 'loved': return 'heart';
        case 'liked': return 'thumbs-up';
        case 'disliked': return 'thumbs-down';
        default: return 'star';
      }
    };

    const getRatingColor = (rating: 'loved' | 'liked' | 'disliked') => {
      switch (rating) {
        case 'loved': return '#FF6B6B';
        case 'liked': return '#4ECDC4';
        case 'disliked': return '#95A5A6';
        default: return '#888';
      }
    };

    const getWatchedWithIcon = (watchedWith: string) => {
      switch (watchedWith) {
        case 'alone': return 'person';
        case 'partner': return 'heart';
        case 'friends': return 'people';
        case 'family': return 'home';
        case 'date': return 'rose';
        case 'tag': return 'at';
        default: return 'person';
      }
    };

    const getWatchedWithText = (watchedWith: string) => {
      switch (watchedWith) {
        case 'alone': return 'Alone';
        case 'partner': return 'Partner';
        case 'friends': return 'Friends';
        case 'family': return 'Family';
        case 'date': return 'Date';
        case 'tag': return 'Tagged';
        default: return 'Alone';
      }
    };

    const formatReviewDate = (timestamp: any) => {
      let date;
      if (timestamp?.toDate) {
        date = timestamp.toDate();
      } else if (typeof timestamp === 'string') {
        date = new Date(timestamp);
      } else {
        date = new Date();
      }
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const year = date.getFullYear().toString().slice(-2);
      return `${month}/${day}/${year}`;
    };

    const formatWatchDate = (dateString?: string) => {
      if (!dateString) return 'No Date';
      const date = new Date(dateString);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const year = date.getFullYear().toString().slice(-2);
      return `${month}/${day}/${year}`;
    };

    return (
      <View>
        <View style={styles.reviewCard}>
          <View style={styles.reviewHeader}>
            <TouchableOpacity onPress={() => handleReviewMoviePress(item)}>
              <Image
                source={{ uri: item.moviePoster }}
                style={styles.reviewMoviePoster}
                resizeMode="cover"
              />
            </TouchableOpacity>
            <View style={styles.reviewMovieInfo}>
              <Text style={styles.reviewMovieTitle}>{item.movieTitle} <Text style={styles.reviewMovieYear}>({item.movieYear || 'Unknown'})</Text></Text>
              <Text style={styles.reviewMovieDirector}>Dir. {item.movieDirector || 'Unknown'}</Text>
              <Text style={styles.reviewMovieGenres}>{item.movieGenre || 'Unknown'}</Text>
              <Text style={styles.reviewMovieRuntime}>{formatRuntime(item.movieRuntime)}</Text>
              
              {/* Watch Details */}
              <View style={styles.reviewWatchDetails}>
                {/* Watch Date */}
                <View style={styles.reviewDetailRow}>
                  <Ionicons name="calendar" size={14} color="#888" />
                  <Text style={styles.reviewDetailText}>Watched: {formatWatchDate(item.watchDate)}</Text>
                </View>
                
                {/* Watched With */}
                {item.watchedWith && (
                  <View style={styles.reviewDetailRow}>
                    <Ionicons name={getWatchedWithIcon(item.watchedWith)} size={14} color="#888" />
                    <Text style={styles.reviewDetailText}>
                      {getWatchedWithText(item.watchedWith)}
                      {item.taggedFriend && item.watchedWith === 'tag' && `: ${item.taggedFriend}`}
                    </Text>
                  </View>
                )}
                
                {/* Rating */}
                {item.rating && (
                  <View style={styles.reviewDetailRow}>
                    <Ionicons name={getRatingIcon(item.rating)} size={14} color={getRatingColor(item.rating)} />
                    <Text style={[styles.reviewDetailText, { color: getRatingColor(item.rating) }]}>
                      {item.rating.charAt(0).toUpperCase() + item.rating.slice(1)}
                    </Text>
                  </View>
                )}
                

              </View>
            </View>
            <TouchableOpacity
              style={styles.reviewDeleteButton}
              onPress={() => handleRemoveReview(item.id, item.movieTitle)}
            >
              <Ionicons name="ellipsis-horizontal" size={16} color="#666" />
            </TouchableOpacity>
          </View>
        </View>
        {/* Review text outside container */}
        {item.reviewText ? (
          <View style={styles.reviewTextContainer}>
            <Text style={styles.reviewDate}>{formatReviewDate(item.dateAdded)}</Text>
            <Text style={styles.reviewText}>{item.reviewText}</Text>
          </View>
        ) : null}
        {/* Dividing line - don't show after the last review */}
        <View style={styles.reviewDivider} />
      </View>
    );
  };

  const renderWatchedGridItem = ({ item }: { item: LibraryMovie }) => {
    const formatWatchDate = () => {
      // Use the actual watch date from watchedDates array, show "No Date" if no watch date
      if (item.watchedDates && item.watchedDates.length > 0 && item.watchedDates[0]) {
        // Check if the date is "No Date" string
        if (item.watchedDates[0] === 'No Date') {
          return 'No Date';
        }
        const date = new Date(item.watchedDates[0]);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const year = date.getFullYear().toString().slice(-2);
        return `${month}/${day}/${year}`;
      } else {
        return 'No Date';
      }
    };

    const getRatingIcon = (rating: 'loved' | 'liked' | 'disliked') => {
      switch (rating) {
        case 'loved': return 'heart';
        case 'liked': return 'thumbs-up';
        case 'disliked': return 'thumbs-down';
        default: return 'star';
      }
    };

    const getRatingColor = (rating: 'loved' | 'liked' | 'disliked') => {
      switch (rating) {
        case 'loved': return '#FF6B6B';
        case 'liked': return '#4ECDC4';
        case 'disliked': return '#95A5A6';
        default: return '#888';
      }
    };

    const getWatchedWithIcon = (watchedWith: string) => {
      switch (watchedWith) {
        case 'alone': return 'person';
        case 'partner': return 'heart';
        case 'friends': return 'people';
        case 'family': return 'home';
        case 'date': return 'rose';
        case 'tag': return 'at';
        default: return 'person';
      }
    };

    const getWatchedWithColor = (watchedWith: string) => {
      switch (watchedWith) {
        case 'alone': return '#888';
        case 'partner': return '#FF6B6B';
        case 'friends': return '#4ECDC4';
        case 'family': return '#FFD93D';
        case 'date': return '#C13584';
        case 'tag': return '#FF6B6B';
        default: return '#888';
      }
    };

    const getRecommendationIcon = (wouldRecommend: 'loved' | 'liked' | 'disliked') => {
      switch (wouldRecommend) {
        case 'loved': return 'heart';
        case 'liked': return 'thumbs-up';
        case 'disliked': return 'thumbs-down';
        default: return 'star';
      }
    };

    const getRecommendationColor = (wouldRecommend: 'loved' | 'liked' | 'disliked') => {
      switch (wouldRecommend) {
        case 'loved': return '#FF6B6B';
        case 'liked': return '#4ECDC4';
        case 'disliked': return '#95A5A6';
        default: return '#888';
      }
    };

    const getPriorityColor = (priority: 'high' | 'medium' | 'low') => {
      switch (priority) {
        case 'high': return '#FF6B6B';
        case 'medium': return '#FFD93D';
        case 'low': return '#888';
        default: return '#888';
      }
    };

    const getPriorityIcon = (priority: 'high' | 'medium' | 'low') => {
      switch (priority) {
        case 'high': return 'star';
        case 'medium': return 'star-half';
        case 'low': return 'star-outline';
        default: return 'star-outline';
      }
    };

    return (
      <View style={styles.gridItem}>
        <TouchableOpacity 
          activeOpacity={0.7}
          onPress={() => handleMoviePress(item)}
        >
          <Image source={{ uri: item.poster }} style={styles.gridPoster} />
          
          {/* Top left corner icon for priority */}
          {item.priority && (
            <View style={styles.gridTopLeftIcon}>
              <Ionicons
                name={getPriorityIcon(item.priority)}
                size={16}
                color={getPriorityColor(item.priority)}
              />
            </View>
          )}
          
          {/* Top right corner icons for rating */}
          <View style={styles.gridTopIcons}>
            {/* Rating icon - only show if different from recommendation */}
            {item.rating && item.rating !== item.wouldRecommend && (
              <View style={styles.ratingIconContainer}>
                <Ionicons 
                  name={item.rating === 'loved' ? 'heart' : item.rating === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
                  size={14} 
                  color="#fff" 
                />
              </View>
            )}
            
            {/* Recommendation icon - show if exists */}
            {item.wouldRecommend && (
              <View style={styles.ratingIconContainer}>
                <Ionicons 
                  name={item.wouldRecommend === 'loved' ? 'heart' : item.wouldRecommend === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
                  size={14} 
                  color="#fff" 
                />
              </View>
            )}
            
            {/* Tagged friend icon */}
            {item.taggedFriend && (
              <View style={styles.ratingIconContainer}>
                <Ionicons name="at" size={14} color="#fff" />
              </View>
            )}
          </View>
        </TouchableOpacity>
        
        {/* Info underneath poster */}
        <View style={styles.gridInfo}>
          {/* Movie title instead of date */}
          <Text style={styles.gridDateText} numberOfLines={1} ellipsizeMode="tail">
            {item.title}
          </Text>
          {/* Watch date under the title */}
          <Text style={styles.gridYearText}>
            {item.watchedDates && item.watchedDates.length > 0 && item.watchedDates[0]
              ? (() => {
                  // Check if the date is "No Date" string
                  if (item.watchedDates[0] === 'No Date') {
                    return 'No Date';
                  }
                  const d = new Date(String(item.watchedDates[0]));
                  const mm = String(d.getMonth() + 1).padStart(2, '0');
                  const dd = String(d.getDate()).padStart(2, '0');
                  const yy = String(d.getFullYear()).slice(-2);
                  return `${mm}/${dd}/${yy}`;
                })()
              : 'No Date'}
          </Text>
          {/* Tagged friend text (if you want to show, like watched grid) */}
          {item.taggedFriend && (
            <View style={styles.gridTaggedContainer}>
              <Ionicons name="at" size={12} color="#FF6B6B" style={{ marginRight: 4 }} />
              <Text style={styles.gridTaggedText}>
                {item.taggedFriend}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderLeaderboard = () => {
    const { allUsers } = useUsers();
    
    // Create real leaderboard data from actual users
    const leaderboardData = allUsers.map(user => ({
      rank: 0, // Will be calculated below
      username: user.username,
      moviesWatched: user.watchedMovies ? user.watchedMovies.length : 0
    }));
    
    // Sort by movie count (descending) and assign ranks
    leaderboardData.sort((a, b) => b.moviesWatched - a.moviesWatched);
    leaderboardData.forEach((entry, index) => {
      entry.rank = index + 1;
    });
    
    // Get top 3 users
    const top3Users = leaderboardData.slice(0, 3);
    
    // Find current user's position
    const currentUserEntry = leaderboardData.find(user => user.username === userProfile?.username);
    const currentUserPosition = currentUserEntry ? currentUserEntry.rank : leaderboardData.length + 1;
    
    return (
      <View style={styles.leaderboardContent}>
        {/* Top Rankings */}
        <View style={styles.topRankings}>
          {top3Users.map((user, index) => (
            <View key={user.username} style={[
              styles.topRankItem,
              index === 0 && styles.firstPlace,
              index === 1 && styles.secondPlace,
              index === 2 && styles.thirdPlace
            ]}>
              <View style={styles.rankNumber}>
                {index === 0 && <Ionicons name="trophy" size={20} color="#FFD700" />}
                {index === 1 && <Ionicons name="medal" size={20} color="#C0C0C0" />}
                {index === 2 && <Ionicons name="ribbon" size={20} color="#CD7F32" />}
                <Text style={styles.rankText}>#{user.rank}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.username}>{user.username}</Text>
                <Text style={styles.movieCount}>{user.moviesWatched} movies</Text>
              </View>
            </View>
          ))}
          
          {/* Your Position - only show if not already in top 3 */}
          {currentUserPosition > 3 && (
            <View key="your-position" style={styles.topRankItem}>
              <View style={styles.rankNumber}>
                <Ionicons name="flame-outline" size={24} color="#FF9500" />
                <Text style={styles.rankText}>#{currentUserPosition}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.username}>{userProfile?.username || 'user'}</Text>
                <Text style={styles.movieCount}>{watchedMovies.length} movies</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };



  const renderAnalyticsDashboard = () => {
    // Calculate analytics data
    const watchedMovies = library.filter(m => m.isWatched);
    const savedMovies = library.filter(m => !m.isWatched);
    console.log(`LibraryScreen Debug - Total watched movies: ${watchedMovies.length}`);
    console.log(`LibraryScreen Debug - Movies with runtime: ${watchedMovies.filter(m => m.runtime).length}`);
    console.log(`LibraryScreen Debug - Movies without runtime: ${watchedMovies.filter(m => !m.runtime).length}`);
    
    const totalMinutesWatched = watchedMovies.reduce((total, movie) => {
      if (!movie.runtime) {
        console.log(`LibraryScreen Debug - Skipping movie without runtime: ${movie.title}`);
        return total;
      }
      const minutes = runtimeToMinutes(movie.runtime);
      // Count as 1 for movies with "No Date" or no watchedDates, otherwise count the number of watch dates
      let watchCount = 1;
      if (Array.isArray(movie.watchedDates) && movie.watchedDates.length > 0) {
        // If the movie has "No Date", count as 1, otherwise count the number of actual dates
        if (movie.watchedDates[0] === 'No Date') {
          watchCount = 1;
        } else {
          watchCount = movie.watchedDates.length;
        }
      }
      console.log(`LibraryScreen Debug - Movie: ${movie.title}, Runtime: ${movie.runtime}, Minutes: ${minutes}, Watch Count: ${watchCount}`);
      return total + (minutes * watchCount);
    }, 0);
    const totalHours = totalMinutesWatched / 60;
    
    // Format total minutes to "Xh Ym" format
    const formatHours = (totalMinutes: number) => {
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      
      if (hours === 0) {
        return `${minutes}m`;
      } else if (minutes === 0) {
        return `${hours}h`;
      } else {
        return `${hours}h ${minutes}m`;
      }
    };
    
    console.log(`LibraryScreen Debug - Final total hours: ${totalHours.toFixed(1)}`);
    console.log(`LibraryScreen Debug - All watched movies:`, watchedMovies.map(m => ({
      title: m.title,
      runtime: m.runtime,
      watchedDates: m.watchedDates
    })));

    // Calculate streak
    const calculateStreak = () => {
      // Use dateAdded (logging date) for streak calculation
      const allLogDates: string[] = watchedMovies.map(movie => movie.dateAdded);
      if (allLogDates.length === 0) return 0;

      // Convert to Date objects and sort
      const dates = allLogDates
        .map(date => {
          const d = new Date(date);
          d.setHours(0, 0, 0, 0);
          return d;
        })
        .sort((a, b) => b.getTime() - a.getTime()); // Most recent first

      // Remove duplicate days (if user logs multiple movies in one day)
      const uniqueDays: Date[] = [];
      dates.forEach(date => {
        if (!uniqueDays.some(d => d.getTime() === date.getTime())) {
          uniqueDays.push(date);
        }
      });

      let currentStreak = 0;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let checkDate = new Date(today);

      // Check if user logged today
      const loggedToday = uniqueDays.some(date => date.getTime() === today.getTime());
      
      // If no movies logged today, start from yesterday
      if (!loggedToday) {
        checkDate.setDate(checkDate.getDate() - 1);
      }

      while (true) {
        const loggedOnDate = uniqueDays.some(date => date.getTime() === checkDate.getTime());
        if (loggedOnDate) {
          currentStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }

      return currentStreak;
    };

    const currentStreak = calculateStreak();
    
    // Genre analysis
    const genreCounts: { [key: string]: number } = {};
    watchedMovies.forEach(movie => {
      if (movie.genre) {
        const genres = movie.genre.split(', ');
        genres.forEach(genre => {
          const genreName = getGenreName(genre.trim());
          genreCounts[genreName] = (genreCounts[genreName] || 0) + 1;
        });
      }
    });
    const topGenres = Object.entries(genreCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
    
    // Rating analysis - prioritize rating over wouldRecommend to avoid double counting
    const ratingCounts = {
      loved: watchedMovies.filter(m => m.rating === 'loved' || (m.wouldRecommend === 'loved' && !m.rating)).length,
      liked: watchedMovies.filter(m => m.rating === 'liked' || (m.wouldRecommend === 'liked' && !m.rating)).length,
      disliked: watchedMovies.filter(m => m.rating === 'disliked' || (m.wouldRecommend === 'disliked' && !m.rating)).length,
    };
    
    // Watched with analysis
    const watchedWithCounts: { [key: string]: number } = {};
    watchedMovies.forEach(movie => {
      console.log('LibraryScreen Debug - Movie watchedWith:', movie.title, movie.watchedWith);
      if (movie.watchedWith && movie.watchedWith.length > 0) {
        movie.watchedWith.forEach(companion => {
          watchedWithCounts[companion] = (watchedWithCounts[companion] || 0) + 1;
        });
      }
    });
    
    console.log('LibraryScreen Debug - watchedWithCounts:', watchedWithCounts);
    

    
    // Year analysis
    const yearCounts: { [key: string]: number } = {};
    watchedMovies.forEach(movie => {
      const year = movie.year;
      yearCounts[year] = (yearCounts[year] || 0) + 1;
    });
    const topYears = Object.entries(yearCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
    
    // Director analysis
    const directorCounts: { [key: string]: number } = {};
    watchedMovies.forEach(movie => {
      if (movie.director) {
        directorCounts[movie.director] = (directorCounts[movie.director] || 0) + 1;
      }
    });
    const topDirectors = Object.entries(directorCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
    

    
    return (
      <View style={styles.analyticsContent}>
        {/* Streak Card */}
        <View style={styles.streakCard}>
          <View style={styles.streakHeader}>
            <Text style={styles.streakUsername}>@{userProfile?.username?.replace(/^@/, '') || 'user'}</Text>
            <Ionicons name="flame-outline" size={24} color="#FF9500" />
          </View>
          <View style={styles.streakMain}>
            <Text style={styles.streakNumber}>{watchedMovies.length.toString()}</Text>
            <Text style={styles.streakLabel}>Movies Watched</Text>
          </View>
        </View>
        
        {/* Overview Cards */}
        <View style={styles.overviewCards}>
          <View style={styles.statCard}>
            <Ionicons name="time-outline" size={24} color="#fff" />
            <Text style={styles.statNumber}>{formatHours(totalMinutesWatched)}</Text>
            <Text style={styles.statLabel}>Hours Watched</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="calendar-outline" size={24} color="#fff" />
            <Text style={styles.statNumber}>{watchedMovies.filter(movie => {
              // Only count movies that have a valid watch date (not "no date")
              if (!movie.watchedDates || movie.watchedDates.length === 0 || !movie.watchedDates[0]) {
                return false; // Exclude movies with no date
              }
              
              // Check if the date is "No Date" string
              if (movie.watchedDates[0] === 'No Date') {
                return false; // Exclude movies with "No Date"
              }
              
              const watchDate = new Date(movie.watchedDates[0]);
              const now = new Date();
              const isThisMonth = watchDate.getFullYear() === now.getFullYear() && watchDate.getMonth() === now.getMonth();
              
              // Debug logging
              console.log(`LibraryScreen Debug - Movie: ${movie.title}, Watch Date: ${watchDate.toISOString()}, Current Date: ${now.toISOString()}, Is This Month: ${isThisMonth}`);
              
              return isThisMonth;
            }).length.toString()}</Text>
            <Text style={styles.statLabel}>This Month</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="bookmark-outline" size={24} color="#fff" />
            <Text style={styles.statNumber}>{savedMovies.length}</Text>
            <Text style={styles.statLabel}>Saved</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="create-outline" size={24} color="#fff" />
            <Text style={styles.statNumber}>{reviews.length}</Text>
            <Text style={styles.statLabel}>Reviews</Text>
          </View>
        </View>
        {/* Rating Distribution */}
        <View style={styles.analyticsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Rating Distribution</Text>
            <View style={styles.sectionHeaderRight}>
              {ratingFilter && (
                <TouchableOpacity 
                  onPress={() => setRatingFilter(null)}
                  style={styles.clearFilterButton}
                >
                  <Text style={styles.clearFilterText}>Clear Filter</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity 
                style={styles.seeAllButton}
                onPress={() => {
                  handleNavigationAway();
                  if (onOpenRatingDistribution) {
                    onOpenRatingDistribution();
                  }
                }}
              >
                <Ionicons name="chevron-forward" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.ratingBars}>
            <TouchableOpacity 
              style={styles.ratingBar}
              onPress={() => {
                const lovedMovies = watchedMovies.filter(movie => movie.rating === 'loved');
                if (lovedMovies.length > 0) {
                  setActiveTab('Watched');
                  setRatingFilter('loved');
                }
              }}
            >
              <View style={styles.ratingBarLabel}>
                <Ionicons name="heart-outline" size={16} color="#fff" />
                <Text style={styles.ratingBarText}>Loved</Text>
              </View>
              <View style={styles.ratingBarContainer}>
                <View style={[styles.ratingBarStroke, { width: `${(ratingCounts.loved / watchedMovies.length) * 100}%` }]} />
              </View>
              <Text style={styles.ratingBarCount}>{ratingCounts.loved}</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.ratingBar}
              onPress={() => {
                const likedMovies = watchedMovies.filter(movie => movie.rating === 'liked');
                if (likedMovies.length > 0) {
                  setActiveTab('Watched');
                  setRatingFilter('liked');
                }
              }}
            >
              <View style={styles.ratingBarLabel}>
                <Ionicons name="thumbs-up-outline" size={16} color="#fff" />
                <Text style={styles.ratingBarText}>Liked</Text>
              </View>
              <View style={styles.ratingBarContainer}>
                <View style={[styles.ratingBarStroke, { width: `${(ratingCounts.liked / watchedMovies.length) * 100}%` }]} />
              </View>
              <Text style={styles.ratingBarCount}>{ratingCounts.liked}</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.ratingBar}
              onPress={() => {
                const dislikedMovies = watchedMovies.filter(movie => movie.rating === 'disliked');
                if (dislikedMovies.length > 0) {
                  setActiveTab('Watched');
                  setRatingFilter('disliked');
                }
              }}
            >
              <View style={styles.ratingBarLabel}>
                <Ionicons name="thumbs-down-outline" size={16} color="#fff" />
                <Text style={styles.ratingBarText}>Disliked</Text>
              </View>
              <View style={styles.ratingBarContainer}>
                <View style={[styles.ratingBarStroke, { width: `${(ratingCounts.disliked / watchedMovies.length) * 100}%` }]} />
              </View>
              <Text style={styles.ratingBarCount}>{ratingCounts.disliked}</Text>
            </TouchableOpacity>
          </View>
        </View>
        {/* Watch Stats */}
        <View style={styles.analyticsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Watch Stats</Text>
            <TouchableOpacity 
              style={styles.seeAllButton}
              onPress={() => {
                handleNavigationAway();
                if (onOpenWatchStats) {
                  onOpenWatchStats();
                }
              }}
            >
              <Ionicons name="chevron-forward" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          
          {/* Watch Statistics */}
          <View style={styles.overviewCards}>
            <View style={styles.statCard}>
              <Ionicons name="calendar-outline" size={24} color="#fff" />
              <Text style={styles.statNumber}>
                {new Set(watchedMovies.map(m => new Date(m.dateAdded).toDateString())).size}
              </Text>
              <Text style={styles.statLabel}>Unique Days</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="time-outline" size={24} color="#fff" />
              <Text style={styles.statNumber}>
                {watchedMovies.length > 0 ? 
                  Math.round(watchedMovies.reduce((total, movie) => {
                    const watchDate = new Date(movie.dateAdded);
                    const now = new Date();
                    const diffTime = Math.abs(now.getTime() - watchDate.getTime());
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    return total + diffDays;
                  }, 0) / watchedMovies.length) : 0
                }
              </Text>
              <Text style={styles.statLabel}>Avg Days Ago</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="trending-up-outline" size={24} color="#fff" />
              <Text style={styles.statNumber}>
                {watchedMovies.length > 0 ? 
                  watchedMovies.filter(movie => {
                    // Only count movies with real watch dates (not "No Date")
                    if (movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0]) {
                      // Check if the date is "No Date" string
                      if (movie.watchedDates[0] === 'No Date') {
                        return false; // Exclude movies with "No Date"
                      }
                      const watchDate = new Date(movie.watchedDates[0]);
                      const now = new Date();
                      const diffTime = Math.abs(now.getTime() - watchDate.getTime());
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      return diffDays <= 7;
                    }
                    return false;
                  }).length : 0
                }
              </Text>
              <Text style={styles.statLabel}>This Week</Text>
            </View>
          </View>
        </View>
        {/* Top Genres */}
        <View style={styles.analyticsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Top Genres</Text>
            <TouchableOpacity 
              style={styles.seeAllButton}
              onPress={() => {
                handleNavigationAway();
                if (onOpenGenres) {
                  onOpenGenres();
                }
              }}
            >
              <Ionicons name="chevron-forward" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.topList}>
            {topGenres.map(([genre, count], index) => (
              <View key={genre} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{genre}</Text>
                <Text style={styles.topListCount}>{count} movies</Text>
              </View>
            ))}
          </View>
        </View>
        {/* Top Directors */}
        <View style={styles.analyticsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Top Directors</Text>
            <TouchableOpacity 
              style={styles.seeAllButton}
              onPress={() => {
                handleNavigationAway();
                if (onOpenDirectors) {
                  onOpenDirectors();
                }
              }}
            >
              <Ionicons name="chevron-forward" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.topList}>
            {topDirectors.map(([director, count], index) => (
              <View key={director} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{director}</Text>
                <Text style={styles.topListCount}>{count} movies</Text>
              </View>
            ))}
          </View>
        </View>
        
        
        {/* Top Years */}
        <View style={styles.analyticsSection}>
          <TouchableOpacity 
            style={styles.sectionHeader}
            activeOpacity={0.7}
            onPress={() => {
              console.log('Favorite Decades section pressed');
              handleNavigationAway();
              if (onOpenDecades) {
                onOpenDecades();
              } else {
                console.log('onOpenDecades is undefined');
              }
            }}
          >
            <Text style={styles.sectionTitle}>Favorite Decades</Text>
            <Ionicons name="chevron-forward" size={16} color="#fff" />
          </TouchableOpacity>
          <View style={styles.topList}>
            {topYears.map(([year, count], index) => (
              <View key={year} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{year}</Text>
                <Text style={styles.topListCount}>{count} movies</Text>
              </View>
            ))}
          </View>
        </View>
        {/* Watching Companions */}
        <View style={styles.analyticsSection}>
          <TouchableOpacity 
            style={styles.sectionHeader}
            activeOpacity={0.7}
            onPress={() => {
              console.log('Watching Companions section pressed');
              handleNavigationAway();
              if (onOpenCompanions) {
                onOpenCompanions();
              } else {
                console.log('onOpenCompanions is undefined');
              }
            }}
          >
            <Text style={styles.sectionTitle}>Watching Companions</Text>
            <Ionicons name="chevron-forward" size={16} color="#fff" />
          </TouchableOpacity>
          <View style={styles.topList}>
            {Object.entries(watchedWithCounts)
              .sort(([,a], [,b]) => b - a)
              .map(([companion, count], index) => (
                <View key={companion} style={styles.topListItem}>
                  <Text style={styles.topListRank}>#{index + 1}</Text>
                  <Text style={styles.topListName}>
                    {companion === 'alone' ? 'Alone' :
                     companion === 'partner' ? 'Partner' :
                     companion === 'friends' ? 'Friends' :
                     companion === 'family' ? 'Family' :
                     companion === 'date' ? 'Date' : 'Tagged'}
                  </Text>
                  <Text style={styles.topListCount}>{count} movies</Text>
                </View>
              ))}
          </View>
        </View>


        
        {/* Global Leaderboard */}
        <View style={styles.analyticsSection}>
          <TouchableOpacity 
            style={styles.sectionHeader}
            activeOpacity={0.7}
            onPress={() => {
              console.log('Global Leaderboard section pressed');
              handleNavigationAway();
              if (onOpenLeaderboard) {
                onOpenLeaderboard();
              } else {
                console.log('onOpenLeaderboard is undefined');
              }
            }}
          >
            <Text style={styles.sectionTitle}>Global Leaderboard</Text>
            <Ionicons name="chevron-forward" size={16} color="#fff" />
          </TouchableOpacity>
          <View style={styles.leaderboardContainer}>
            {renderLeaderboard()}
          </View>
        </View>


      </View>
    );
  };

  const renderEmptyState = () => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Loading your library...</Text>
        </View>
      );
    }

    if (activeTab === 'All' && library.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="film-outline" size={64} color="#666" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>Your library is empty</Text>
          <Text style={styles.emptyText}>Start adding movies to build your collection</Text>
        </View>
      );
    }

    if (activeTab === 'Watched' && watchedMovies.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="checkmark-circle-outline" size={64} color="#666" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No watched movies yet</Text>
          <Text style={styles.emptyText}>Mark movies as watched to see them here</Text>
        </View>
      );
    }

    if (activeTab === 'Saved' && library.filter(m => !m.isWatched).length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="bookmark-outline" size={64} color="#666" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No saved movies yet</Text>
          <Text style={styles.emptyText}>Save movies to watch later</Text>
        </View>
      );
    }

    if (false) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="create-outline" size={64} color="#666" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No reviews yet</Text>
          <Text style={styles.emptyText}>Write reviews when you mark movies as watched</Text>
        </View>
      );
    }

    if (search.length > 0 && filtered.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={64} color="#666" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No movies found</Text>
          <Text style={styles.emptyText}>Try a different search term</Text>
        </View>
      );
    }

    return null;
  };

  // Add this function after renderMovieItem
  const renderCompactSavedItem = ({ item }: { item: LibraryMovie }) => {
    const getPriorityColor = (priority: 'high' | 'medium' | 'low') => {
      switch (priority) {
        case 'high': return '#FF6B6B';
        case 'medium': return '#FFD93D';
        case 'low': return '#888';
        default: return '#888';
      }
    };
    const getPriorityIcon = (priority: 'high' | 'medium' | 'low') => {
      switch (priority) {
        case 'high': return 'star';
        case 'medium': return 'star-half';
        case 'low': return 'star-outline';
        default: return 'star-outline';
      }
    };
    return (
      <TouchableOpacity
        style={styles.compactSavedRow}
        activeOpacity={0.7}
        onPress={() => {
          setSelectedSaved(item);
          setSavedModalVisible(true);
        }}
      >
        <Image source={{ uri: item.poster }} style={styles.compactPoster} />
        <View style={styles.compactInfo}>
          <Text style={styles.compactTitle} numberOfLines={1}>{item.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.compactYear}>{item.year}</Text>
            {item.priority && (
              <View style={styles.compactPriority}>
                <Ionicons
                  name={getPriorityIcon(item.priority)}
                  size={13}
                  color={getPriorityColor(item.priority)}
                  style={{ marginRight: 2 }}
                />
                <Text style={[styles.compactPriorityText, { color: getPriorityColor(item.priority) }]}>
                  {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)}
                </Text>
              </View>
            )}
            {item.savedList && item.savedList !== 'watchlist' && (
              <Text style={styles.compactListName}> • {item.savedList}</Text>
            )}
          </View>
        </View>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => handleRemoveMovie(item.id, item.title)}
        >
          <Ionicons name="ellipsis-vertical" size={18} color="#666" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  // Add this function after renderWatchedGridItem
  const renderSavedGridItem = ({ item }: { item: LibraryMovie }) => {
    const getPriorityColor = (priority?: 'high' | 'medium' | 'low' | null) => {
      switch (priority) {
        case 'high': return '#FF6B6B';
        case 'medium': return '#FFA500';
        case 'low': return '#4ECDC4';
        default: return '#666';
      }
    };

    const getPriorityIcon = (priority?: 'high' | 'medium' | 'low' | null) => {
      switch (priority) {
        case 'high': return 'flag';
        case 'medium': return 'flag-outline';
        case 'low': return 'flag-outline';
        default: return 'bookmark-outline';
      }
    };

    return (
      <View style={styles.gridItem}>
        <TouchableOpacity 
          activeOpacity={0.7}
          onPress={() => {
            handleMoviePress(item);
          }}
        >
          <Image source={{ uri: item.poster }} style={styles.gridPoster} />
          {/* Top left corner icon for priority */}
          {item.priority && (
            <View style={styles.gridTopLeftIcon}>
              <Ionicons
                name={getPriorityIcon(item.priority)}
                size={16}
                color={getPriorityColor(item.priority)}
              />
            </View>
          )}
          {/* Top right corner icon for saved */}
          <View style={styles.gridTopIcons}>
            <View style={styles.ratingIconContainer}>
              <Ionicons name="bookmark" size={14} color="#fff" />
            </View>
          </View>
        </TouchableOpacity>
        {/* Info underneath poster */}
        <View style={styles.gridInfo}>
          {/* Movie title instead of date */}
          <Text style={styles.gridDateText} numberOfLines={1} ellipsizeMode="tail">
            {item.title}
          </Text>
          {/* Save date under the title */}
          <Text style={styles.gridYearText}>
            {item.dateAdded
              ? (() => {
                  const d = new Date(String(item.dateAdded));
                  const mm = String(d.getMonth() + 1).padStart(2, '0');
                  const dd = String(d.getDate()).padStart(2, '0');
                  const yy = String(d.getFullYear()).slice(-2);
                  return `${mm}/${dd}/${yy}`;
                })()
              : 'No Date'}
          </Text>
          {/* Tagged friend text (if you want to show, like watched grid) */}
          {item.taggedFriend && (
            <View style={styles.gridTaggedContainer}>
              <Ionicons name="at" size={12} color="#FF6B6B" style={{ marginRight: 4 }} />
              <Text style={styles.gridTaggedText}>
                {item.taggedFriend}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };



  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Library</Text>
        <View style={styles.headerButtons}>
          {showBackButton && (
            <TouchableOpacity 
              style={styles.headerButton} 
              onPress={onBack}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
          )}
          <TouchableOpacity 
            onPress={() => {
              console.log('Profile picture clicked');
              if (onOpenProfile) {
                onOpenProfile();
              } else {
                console.log('onOpenProfile function is not provided');
              }
            }}
            activeOpacity={0.7}
          >
            {profilePictureUri ? (
              <Image 
                source={{ uri: profilePictureUri }} 
                style={styles.headerProfilePicture}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.headerProfilePicture}>
                <Ionicons name="person" size={20} color="#888" />
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.headerButton} 
            onPress={onOpenSettings}
            activeOpacity={0.7}
          >
            <Ionicons name="settings-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      

      
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search your library..."
            placeholderTextColor="#666"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setSearch('')}
            >
              <Ionicons name="close-circle" size={20} color="#666" />
            </TouchableOpacity>
          )}
        </View>
      </View>
      
      {/* Filter Tabs */}
      <View style={styles.filterTabsContainer}>
        <View style={styles.filterTabs}>
          {['All', 'Watched', 'Saved'].map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.filterTab, activeTab === tab && styles.filterTabActive]}
              onPress={() => handleMainTabPress(tab)}
            >
              <Text style={[styles.filterTabText, activeTab === tab && styles.filterTabTextActive]}>
                {tab}
                {tab === 'All' && library.length > 0 && (
                  <Text style={[styles.filterTabCount, activeTab === tab && styles.filterTabCountActive]}>
                    {' '}({library.length})
                  </Text>
                )}
                {tab === 'Saved' && library.filter(m => !m.isWatched).length > 0 && (
                  <Text style={[styles.filterTabCount, activeTab === tab && styles.filterTabCountActive]}>
                    {' '}({library.filter(m => !m.isWatched).length})
                  </Text>
                )}
                {tab === 'Watched' && library.filter(m => m.isWatched).length > 0 && (
                  <Text style={[styles.filterTabCount, activeTab === tab && styles.filterTabCountActive]}>
                    {' '}({library.filter(m => m.isWatched).length})
                  </Text>
                )}
                {tab === 'Reviews' && reviews.filter(r => r.text && r.text.trim().length > 0).length > 0 && (
                  <Text style={[styles.filterTabCount, activeTab === tab && styles.filterTabCountActive]}>
                    {' '}({reviews.filter(r => r.text && r.text.trim().length > 0).length})
                  </Text>
                )}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      
      


      {/* Content */}
      {activeTab === 'All' ? (
        <ScrollView 
          ref={scrollViewRef}
          style={styles.analyticsContainer}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >

          
          {renderAnalyticsDashboard()}
        </ScrollView>
      ) : (
        <FlatList
            key={activeTab === 'Watched' || activeTab === 'Saved' ? 'grid' : 'list'}
            data={activeTab === 'Watched' ? watchedMovies : filtered}
            keyExtractor={(item: LibraryMovie) => item.id}
            renderItem={({ item }: { item: LibraryMovie }) => 
              activeTab === 'Watched' ? renderWatchedGridItem({ item: item as LibraryMovie }) : 
              activeTab === 'Saved' ? renderSavedGridItem({ item: item as LibraryMovie }) :
              renderMovieItem({ item: item as LibraryMovie })
            }
            numColumns={activeTab === 'Watched' || activeTab === 'Saved' ? 4 : 1}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.listContainer,
              (activeTab === 'Watched' || activeTab === 'Saved') && styles.gridContainer
            ]}
            ListEmptyComponent={renderEmptyState}
          />
      )}



      {/* Saved Movie Details Modal */}
      <Modal
        visible={savedModalVisible && !!selectedSaved}
        transparent
        animationType="slide"
        onRequestClose={() => setSavedModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedSaved && (
              <>
                <Image source={{ uri: selectedSaved.poster }} style={styles.modalPoster} />
                <Text style={styles.modalTitle}>{selectedSaved.title}</Text>
                <Text style={styles.modalYear}>{selectedSaved.year}</Text>
                
                {/* Saved Details */}
                {selectedSaved.savedList && (
                  <Text style={styles.modalDetail}>List: {selectedSaved.savedList}</Text>
                )}
                
                {selectedSaved.priority && (
                  <View style={styles.modalRatingRow}>
                    <Ionicons
                      name={
                        selectedSaved.priority === 'high' ? 'star' :
                        selectedSaved.priority === 'medium' ? 'star-half' :
                        'star-outline'
                      }
                      size={20}
                      color={
                        selectedSaved.priority === 'high' ? '#FF6B6B' :
                        selectedSaved.priority === 'medium' ? '#FFD93D' :
                        '#888'
                      }
                    />
                    <Text style={styles.modalRatingText}>{selectedSaved.priority.charAt(0).toUpperCase() + selectedSaved.priority.slice(1)} Priority</Text>
                  </View>
                )}
                
                {selectedSaved.whenToWatch && (
                  <Text style={styles.modalDetail}>When to watch: {selectedSaved.whenToWatch}</Text>
                )}
                
                {selectedSaved.savedWatchWith && (
                  <Text style={styles.modalDetail}>Watch with: {selectedSaved.savedWatchWith}</Text>
                )}
                
                {selectedSaved.targetDate && (
                  <Text style={styles.modalDetail}>Target date: {new Date(selectedSaved.targetDate).toLocaleDateString()}</Text>
                )}
                
                {selectedSaved.savedTags && selectedSaved.savedTags.length > 0 && (
                  <Text style={styles.modalDetail}>Tags: {selectedSaved.savedTags.join(', ')}</Text>
                )}
                
                {selectedSaved.whyWatch && selectedSaved.whyWatch.length > 0 && (
                  <Text style={styles.modalDetail}>Why watch: {selectedSaved.whyWatch.join(', ')}</Text>
                )}
                
                {selectedSaved.savedNote && (
                  <>
                    <Text style={styles.modalDetail}>Note:</Text>
                    <Text style={styles.modalReviewText}>{selectedSaved.savedNote}</Text>
                  </>
                )}
                
                <TouchableOpacity style={styles.modalCloseButton} onPress={() => setSavedModalVisible(false)}>
                  <Text style={styles.modalCloseButtonText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Bulk Add Modal */}
      <Modal
        visible={bulkAddModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBulkAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%', width: '90%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={styles.modalTitle}>Bulk Add Movies</Text>
              <TouchableOpacity onPress={() => setBulkAddModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={styles.searchBar}>
              <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search movies..."
                placeholderTextColor="#666"
                value={bulkSearchQuery}
                onChangeText={(text) => {
                  setBulkSearchQuery(text);
                  handleBulkSearch(text);
                }}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {/* Search Results */}
            <ScrollView style={{ flex: 1, marginTop: 16 }}>
              {isSearching ? (
                <View style={{ alignItems: 'center', padding: 20 }}>
                  <Text style={{ color: '#fff' }}>Searching...</Text>
                </View>
              ) : bulkSearchResults.length > 0 ? (
                bulkSearchResults.map((movie) => {
                  const isSelected = selectedMovies.some(m => m.id === movie.id);
                  return (
                    <TouchableOpacity
                      key={movie.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: 12,
                        borderBottomWidth: 0.5,
                        borderBottomColor: '#333',
                        backgroundColor: isSelected ? '#333' : 'transparent',
                      }}
                      onPress={() => handleMovieSelect(movie)}
                    >
                      <Image source={{ uri: movie.poster }} style={{
                        width: 50,
                        height: 75,
                        borderRadius: 6,
                        marginRight: 12,
                      }} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>
                          {movie.title}
                        </Text>
                        <Text style={{ color: '#888', fontSize: 14 }}>
                          {movie.year}
                        </Text>
                      </View>
                      <Ionicons 
                        name={isSelected ? "checkmark-circle" : "ellipse-outline"} 
                        size={24} 
                        color={isSelected ? "#4ECDC4" : "#666"} 
                      />
                    </TouchableOpacity>
                  );
                })
              ) : bulkSearchQuery.length > 0 ? (
                <View style={{ alignItems: 'center', padding: 20 }}>
                  <Text style={{ color: '#666' }}>No movies found</Text>
                </View>
              ) : (
                <View style={{ alignItems: 'center', padding: 20 }}>
                  <Text style={{ color: '#666' }}>Search for movies to add</Text>
                </View>
              )}
            </ScrollView>

            {/* Selected Movies Count */}
            {selectedMovies.length > 0 && (
              <View style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                paddingTop: 16,
                borderTopWidth: 0.5,
                borderTopColor: '#333',
                marginTop: 16
              }}>
                <Text style={{ color: '#fff', fontSize: 16 }}>
                  {selectedMovies.length} movie{selectedMovies.length !== 1 ? 's' : ''} selected
                </Text>
                <TouchableOpacity
                  style={{
                    backgroundColor: '#4ECDC4',
                    paddingHorizontal: 20,
                    paddingVertical: 10,
                    borderRadius: 6,
                  }}
                  onPress={handleBulkAddMovies}
                >
                  <Text style={{ color: '#000', fontSize: 16, fontWeight: '600' }}>
                    Add {selectedMovies.length} Movie{selectedMovies.length !== 1 ? 's' : ''}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: -1,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginRight: 8,
  },
  headerProfilePicture: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#666',
  },


  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#000',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 0.5,
    borderColor: '#222',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
    paddingVertical: 0,
  },
  clearButton: {
    marginLeft: 8,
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
  movieList: {
    paddingRight: 16,
    paddingBottom: 20,
    paddingTop: 8,
  },
  moviePosterContainer: {
    position: 'relative',
    marginRight: 16,
  },
  moviePoster: {
    width: 80,
    height: 120,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: '#222',
  },
  searchResult: {
    flexDirection: 'row',
    paddingLeft: 16,
    paddingRight: 16,
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#333',
    backgroundColor: '#000',
  },
  movieInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  movieTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  movieYear: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  movieDirector: {
    color: '#888',
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 8,
  },
  movieGenre: {
    color: '#888',
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 2,
  },
  movieRuntime: {
    color: '#888',
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 2,
  },
  menuButton: {
    marginLeft: 8,
  },
  savedIconContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  filterTabCount: {
    color: '#666',
    fontSize: 12,
    fontWeight: '400',
  },
  filterTabCountActive: {
    color: '#fff',
  },
  reviewRatingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  reviewRatingText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '500',
  },
  reviewText: {
    color: '#ccc',
    fontSize: 15,
    lineHeight: 21,
    fontFamily: 'monospace',
    marginHorizontal: 0,
    marginBottom: 10,
  },
  reviewDate: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  emptyStateText: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
  },
  listContainer: {
    paddingRight: 16,
    paddingBottom: 20,
    paddingTop: 8,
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
    marginBottom: 12,
  },
  gridPoster: {
    width: '100%',
    height: ((Dimensions.get('window').width - 16 * 2 - 8 * 3) / 4) * 1.5, // Fixed height for poster
    borderRadius: 8,
    resizeMode: 'cover',
    borderWidth: 2,
    borderColor: '#333',
  },
  gridPosterContainer: {
    position: 'relative',
  },
  gridSeenOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: 4,
    zIndex: 2,
  },
  showTagsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#000',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  toggleSwitch: {
    width: 44,
    height: 24,
    backgroundColor: '#333',
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  toggleSwitchActive: {
    backgroundColor: '#4ECDC4',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    backgroundColor: '#666',
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  toggleThumbActive: {
    backgroundColor: '#fff',
    alignSelf: 'flex-end',
  },
  gridStatusIcon: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 4,
    borderRadius: 12,
    zIndex: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#181818',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    width: '85%',
    maxWidth: 400,
  },
  modalPoster: {
    width: 120,
    height: 180,
    borderRadius: 8,
    marginBottom: 16,
    resizeMode: 'cover',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  modalYear: {
    color: '#888',
    fontSize: 14,
    marginBottom: 12,
  },
  modalDetail: {
    color: '#ccc',
    fontSize: 15,
    marginBottom: 6,
    textAlign: 'center',
  },
  modalRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalRecommendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalRatingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalReviewText: {
    color: '#fff',
    fontSize: 15,
    marginBottom: 12,
    textAlign: 'center',
  },
  modalCloseButton: {
    marginTop: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  modalCloseButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    backgroundColor: '#000',
    flexDirection: 'column',
    gap: 8,
  },
  filterChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#181818',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  filterChipActive: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  filterChipText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  filterChipTextActive: {
    color: '#000',
    fontWeight: 'bold',
  },
  clearFiltersButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearFiltersText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 13,
  },
  clearFilterChip: {
    backgroundColor: '#666',
    borderColor: '#666',
  },
  gridInfo: {
    paddingHorizontal: 4,
    paddingTop: 6,
  },
  gridDateText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
    marginBottom: 4,
  },
  gridDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  gridWhoWithContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  gridWhoWithText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
  },
  gridTagsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  gridTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  gridTagText: {
    color: '#ccc',
    fontSize: 10,
    fontWeight: '500',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#181818',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  filterButtonText: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '500',
  },
  filterContainer: {
    backgroundColor: '#181818',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  filterHeaderText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  closeFiltersButton: {
    padding: 4,
  },
  savedInfoContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  savedInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  savedInfoText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '400',
    marginLeft: 4,
  },
  gridTopIcons: {
    position: 'absolute',
    top: 6,
    right: 6,
    flexDirection: 'row',
    gap: 4,
  },
  ratingIconContainer: {
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  gridTopIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridRecommendationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  gridRecommendationText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
  },
  gridTaggedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  gridTaggedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
  },
  // Analytics Dashboard Styles
  analyticsContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  analyticsContent: {
    padding: 16,
  },
  analyticsHeader: {
    marginBottom: 24,
    alignItems: 'center',
  },
  analyticsTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  analyticsSubtitle: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
  },
  overviewCards: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    flex: 1,
    minWidth: '45%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  statNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 6,
    marginBottom: 2,
  },
  statLabel: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },
  streakCard: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  streakHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  streakUsername: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  streakMain: {
    alignItems: 'center',
    marginBottom: 12,
  },
  streakCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  streakNumber: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  streakLabel: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: '500',
  },
  streakSubtext: {
    color: '#FF6B6B',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 8,
  },
  streakMotivation: {
    color: '#888',
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
    textAlign: 'center',
  },
  streakStatusContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  streakStatus: {
    backgroundColor: '#333',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakStatusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  streakCelebration: {
    color: '#FF6B6B',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  streakProgressContainer: {
    marginTop: 12,
  },
  streakProgressBar: {
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  streakProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  streakProgressText: {
    color: '#ccc',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  streakLevelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakLevelText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  levelProgressContainer: {
    marginTop: 16,
  },
  levelProgressRow: {
    alignItems: 'center',
  },
  levelProgressText: {
    color: '#ccc',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
    marginBottom: 8,
  },
  levelProgressBar: {
    height: 6,
    backgroundColor: '#333',
    borderRadius: 3,
    overflow: 'hidden',
  },
  levelProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  streakUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  streakAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakSubtitle: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
  },
  streakBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#333',
  },
  streakStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
  },
  streakMainStat: {
    alignItems: 'center',
  },
  streakSecondaryStats: {
    flexDirection: 'row',
    gap: 24,
  },
  streakStatItem: {
    alignItems: 'center',
  },
  streakStatValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  streakStatLabel: {
    color: '#888',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  workoutProgressContainer: {
    marginTop: 20,
  },
  workoutStartContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  workoutStartText: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  workoutProgressRow: {
    gap: 12,
  },
  workoutProgressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workoutProgressText: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },
  workoutProgressPercent: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  workoutProgressBar: {
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  workoutProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  analyticsSection: {
    marginBottom: 24,
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  ratingBars: {
    gap: 12,
  },
  ratingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingBarLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 80,
  },
  ratingBarText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  ratingBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  ratingBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  ratingBarStroke: {
    height: '100%',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#fff',
    backgroundColor: 'transparent',
  },
  ratingBarCount: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
    width: 30,
    textAlign: 'right',
  },
  topList: {
    gap: 8,
  },
  topListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#1A1A1A',
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  topListRank: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    width: 30,
  },
  topListName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  topListCount: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },
  topListPoster: {
    width: 40,
    height: 60,
    borderRadius: 4,
    marginRight: 12,
  },
  topListInfo: {
    flex: 1,
  },
  companionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  companionCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: 6,
    padding: 12,
    alignItems: 'center',
    minWidth: '45%',
    flex: 1,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  companionName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 2,
  },
  companionCount: {
    color: '#ccc',
    fontSize: 16,
    fontWeight: 'bold',
  },
  recommendationStats: {
    flexDirection: 'row',
    gap: 12,
  },
  recommendationCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: 6,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  recommendationNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  recommendationLabel: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },
  // Leaderboard Styles
  leaderboardContainer: {
    marginTop: 8,
  },
  leaderboardContent: {
    gap: 16,
  },
  topRankings: {
    gap: 8,
  },
  topRankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#1A1A1A',
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  firstPlace: {
    backgroundColor: '#1A1A1A',
    borderColor: '#666',
  },
  secondPlace: {
    backgroundColor: '#1A1A1A',
    borderColor: '#666',
  },
  thirdPlace: {
    backgroundColor: '#1A1A1A',
    borderColor: '#666',
  },
  rankNumber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 60,
  },
  rankText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  username: {
    color: '#ccc',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  movieCount: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
  },
  yourPositionCard: {
    backgroundColor: '#333',
    borderRadius: 6,
    padding: 12,
    borderWidth: 0.5,
    borderColor: '#fff',
    marginTop: 8,
  },
  yourRankInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  yourRankNumber: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  yourUsername: {
    color: '#ccc',
    fontSize: 18,
    fontWeight: '600',
  },
  yourMovieCount: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
    minHeight: 44,
    minWidth: 44,
  },
  seeAllText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  },
  clearFilterButton: {
    backgroundColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  clearFilterText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  // Timeline Styles
  recentActivityContainer: {
    marginTop: 16,
  },
  subsectionTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  timelineContainer: {
    gap: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ECDC4',
    marginTop: 6,
    marginRight: 12,
  },
  timelineContent: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderRadius: 6,
    padding: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  timelineDate: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },
  timelineTime: {
    color: '#666',
    fontSize: 11,
    fontWeight: '400',
  },
  timelineTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  timelineRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timelineRatingText: {
    fontSize: 11,
    fontWeight: '500',
  },
  // Review Card Styles
  reviewCard: {
    backgroundColor: '#000',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    marginLeft: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  reviewMovieHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  reviewPosterContainer: {
    alignItems: 'center',
    marginRight: 10,
  },
  reviewMoviePoster: {
    width: 65,
    height: 95,
    borderRadius: 6,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#333',
  },
  reviewPosterWrapper: {
    position: 'relative',
  },
  reviewPosterOverlay: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  reviewPosterRating: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  reviewMovieInfo: {
    flex: 1,
    justifyContent: 'center',
    marginLeft: 20,
    marginRight: 8,
  },
  reviewMovieTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  reviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  reviewRightColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  reviewDeleteButton: {
    padding: 4,
    marginRight: 8,
  },
  reviewRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reviewContentContainer: {
    marginBottom: 0,
    marginLeft: 60,
  },
  reviewContent: {
    color: '#ccc',
    fontSize: 15,
    lineHeight: 21,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  gridReviewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  gridReviewText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  compactSavedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#222',
    backgroundColor: '#000',
    minHeight: 56,
  },
  compactPoster: {
    width: 44,
    height: 66,
    borderRadius: 6,
    marginRight: 12,
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  compactInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  compactTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  compactYear: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    marginRight: 8,
  },
  compactPriority: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 6,
  },
  compactPriorityText: {
    fontSize: 12,
    fontWeight: '500',
  },
  compactListName: {
    color: '#4ECDC4',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 2,
  },
  gridTopLeftIcon: { position: 'absolute', top: 8, left: 8, zIndex: 2 },
  gridYearText: { color: '#888', fontSize: 12, fontWeight: '400', marginTop: -2 },
  reviewYear: { color: '#888', fontSize: 12, fontWeight: '400', marginBottom: 4 },
  // New ProfileScreen-style review styles
  reviewHeader: {
    flexDirection: 'row',
    marginBottom: 0,
  },
  reviewMovieYear: {
    color: '#aaa',
    fontWeight: 'normal',
  },
  reviewMovieGenres: {
    color: '#888',
    fontSize: 13,
    marginTop: 2,
  },
  reviewMovieDirector: {
    color: '#bbb',
    fontSize: 14,
    marginTop: 2,
  },
  reviewMovieRuntime: {
    color: '#888',
    fontSize: 13,
    marginTop: 2,
  },
  reviewWatchDetails: {
    marginTop: 8,
    gap: 4,
  },
  reviewDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reviewDetailText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
  },
  reviewDivider: {
    height: 0.5,
    backgroundColor: '#222',
    marginVertical: 12,
  },
  reviewTextContainer: {
    marginHorizontal: 16,
    marginTop: 8,
  },
  reviewDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  reviewUsername: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginRight: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },

});

export default LibraryScreen; 