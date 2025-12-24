import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  StatusBar,
  Keyboard,
  Alert,
  Modal,
  Animated,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMovieDetails, useTrendingMovies } from '../hooks/useApi';
import { WatchedBottomSheet, RatingDetails } from '../components/RatingDetailsBottomSheet';
import { SavedBottomSheet, SavedDetails } from '../components/SavedBottomSheet';
import { ShareRecommendationSheet } from '../components/ShareRecommendationSheet';
import InstagramStoryShare from '../components/InstagramStoryShare';
import ShareOptionsBottomSheet from '../components/ShareOptionsBottomSheet';
import TrailerModal from '../components/TrailerModal';
import { useLibrary } from '../context/LibraryContext';
import { useUserProfile } from '../context/UserProfileContext';
import { useScreenTracking, useMovieTracking, useShareTracking } from '../hooks/useAnalytics';

import { getMovieWatchProviders, getCollectionDetails, getSimilarMovies } from '../services/tmdbApi';
import Svg, { Circle } from 'react-native-svg';
import { mockMovieActivityPosts, mockUsers } from '../utils/mockData';
import { addUserReview, addUserWatched, addUserSaved } from './FeedScreen';
import { Movie } from '../types';
import { formatRuntime } from '../utils/runtimeUtils';
import { isMovieReleased, getReleaseStatus, formatReleaseDate } from '../utils/movieUtils';


const { width, height } = Dimensions.get('window');

interface MovieDetailsScreenProps {
  route: {
    params: {
      movieId: string;
    };
  };
  onBack?: () => void;
  onAddUserAction?: (action: any) => void;
  onPressPerson?: (person: any) => void;
  onPressMovie?: (movie: Movie) => void;
}

const mockUser = {
  id: 'me',
  username: 'cinephile',
  displayName: 'Cinephile User',
  avatar: 'https://randomuser.me/api/portraits/men/99.jpg',
  verified: true,
  followersCount: 100,
  followingCount: 50,
};

const MovieDetailsScreen: React.FC<MovieDetailsScreenProps> = ({ route, onBack, onAddUserAction, onPressPerson, onPressMovie }) => {
  const { movieId } = route.params;
  const navigation = useNavigation();
  const { data: movie, loading, error } = useMovieDetails(movieId);
  const { data: trendingData, loading: trendingLoading } = useTrendingMovies('week', 1);
  const { userProfile } = useUserProfile();
  const [userRating, setUserRating] = useState<'loved' | 'liked' | 'disliked' | null>(null);
  const [showRecommend, setShowRecommend] = useState(false);
  const [showRatingDetails, setShowRatingDetails] = useState(false);
  const [showSavedSheet, setShowSavedSheet] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [showTrailerModal, setShowTrailerModal] = useState(false);
  const [showInstagramStory, setShowInstagramStory] = useState(false);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const { addToLibrary, removeFromLibrary, toggleWatched, library, addReview, reviews } = useLibrary();

  const [watchProviders, setWatchProviders] = useState<any>(null);
  const [collectionMovies, setCollectionMovies] = useState<Movie[]>([]);
  const [collectionLoading, setCollectionLoading] = useState(false);
  const [similarMovies, setSimilarMovies] = useState<Movie[]>([]);
  const [similarMoviesLoading, setSimilarMoviesLoading] = useState(false);
  const [showSimilarMovies, setShowSimilarMovies] = useState(false);

  // Analytics hooks
  useScreenTracking('MovieDetails');
  const { trackMovieView, trackTrailerView } = useMovieTracking();
  const { trackShare } = useShareTracking();

  // Action button states
  const [isWatched, setIsWatched] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isShared, setIsShared] = useState(false);

  // Double-tap functionality
  const lastTapRef = useRef<number | null>(null);
  const tapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);
  const [doubleTapAnimation, setDoubleTapAnimation] = useState<{
    visible: boolean;
    movieId: string;
    isWatching: boolean;
  } | null>(null);
  const doubleTapAnimValue = useRef(new Animated.Value(0)).current;
  
  // Collection movie double-tap tracking
  const collectionLastTapRef = useRef<Map<string, number>>(new Map());
  const collectionTapTimeoutRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const [collectionDoubleTapAnimation, setCollectionDoubleTapAnimation] = useState<{
    visible: boolean;
    movieId: string;
    isWatching: boolean;
  } | null>(null);
  const collectionDoubleTapAnimValue = useRef(new Animated.Value(0)).current;

  // Trigger Instagram-style double-tap animation
  const triggerDoubleTapAnimation = (isWatching: boolean) => {
    if (!movie) return;
    
    setDoubleTapAnimation({
      visible: true,
      movieId: movie.id.toString(),
      isWatching,
    });
    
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

  // Handle double-tap on poster
  const handlePosterDoubleTap = () => {
    if (!movie) return;
    
    try {
      const now = Date.now();
      const lastTap = lastTapRef.current;
      const DOUBLE_TAP_DELAY = 300;

      if (lastTap && (now - lastTap) < DOUBLE_TAP_DELAY) {
        // Double tap detected
        if (tapTimeoutRef.current) {
          clearTimeout(tapTimeoutRef.current);
          tapTimeoutRef.current = null;
        }

        const currentlyWatched = isWatched;
        
        if (currentlyWatched) {
          // Unwatch: remove from library
          removeFromLibrary(movieId).catch((error) => {
            console.error('Error removing from library:', error);
          });
          setIsWatched(false);
          triggerDoubleTapAnimation(false);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else {
          // Check if movie already exists in library
          const existingMovie = library.find(m => m.id === movieId);
          
          if (existingMovie) {
            // Movie already exists - just update it to watched
            // Don't add duplicate, just update state
            setIsWatched(true);
            setIsSaved(false);
            triggerDoubleTapAnimation(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          } else {
            // Watch: add to library as watched with "No Date"
            // Extract year properly
            let yearValue = '';
            if (movie.year) {
              yearValue = movie.year.toString();
            } else if (movie.release_date) {
              yearValue = movie.release_date.slice(0, 4);
            } else {
              yearValue = 'N/A';
            }

            // Format runtime properly - keep numbers as numbers, format strings
            const { formatRuntimeForStorage } = require('../utils/runtimeUtils');
            let formattedRuntime: string | number = formatRuntimeForStorage(movie.runtime);
            
            // If runtime is missing, fetch it asynchronously and update the library entry
            const addMovieToLibrary = async () => {
              // If runtime is missing, try to fetch it
              if (!formattedRuntime || formattedRuntime === '') {
                try {
                  const { getMovieDetails } = require('../services/tmdbApi');
                  const movieDetails = await getMovieDetails(movie.id.toString());
                  formattedRuntime = formatRuntimeForStorage(movieDetails.runtime);
                } catch (error) {
                  console.error('Error fetching runtime for movie:', error);
                  // Keep empty string if fetch fails
                }
              }
              
              // Add to library as watched (no date) - same format as FeedScreen
              const movieToAdd = {
                id: movie.id.toString(),
                title: movie.title || '',
                year: parseInt(yearValue) || 0,
                director: movie.director || '',
                poster: movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : '') || '',
                genre: Array.isArray(movie.genre) ? movie.genre.join(', ') : (movie.genre || ''),
                runtime: formattedRuntime,
                dateAdded: new Date().toISOString(),
                isWatched: true,
                watchStatus: 'watched' as const,
                watchedDates: ['No Date'], // No date for double-tap quick log
              };
              
              if (isMountedRef.current) {
                addToLibrary(movieToAdd).catch((error) => {
                  console.error('Error adding to library:', error);
                });
              }
            };
            
            // Update state first (synchronously)
            if (isMountedRef.current) {
              setIsWatched(true);
              setIsSaved(false); // Remove from saved if it was saved
              triggerDoubleTapAnimation(true);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            
            // Update state first (synchronously)
            if (isMountedRef.current) {
              setIsWatched(true);
              setIsSaved(false); // Remove from saved if it was saved
              triggerDoubleTapAnimation(true);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            
            // Use setTimeout to defer the async operation and prevent state updates after unmount
            setTimeout(() => {
              if (isMountedRef.current) {
                addMovieToLibrary();
              }
            }, 0);
          }
        }

        lastTapRef.current = null;
      } else {
        // Single tap - wait to see if it's a double tap
        lastTapRef.current = now;
        tapTimeoutRef.current = setTimeout(() => {
          lastTapRef.current = null;
        }, DOUBLE_TAP_DELAY);
      }
    } catch (error) {
      console.error('Error in handlePosterDoubleTap:', error);
      // Don't crash the app, just log the error
    }
  };

  // Collection movie navigation timeout refs
  const collectionNavigationTimeoutRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  
  // Handle double-tap on collection movie poster
  const handleCollectionMovieDoubleTap = (collectionMovie: any, shouldNavigate: boolean = false) => {
    try {
      const now = Date.now();
      const movieId = collectionMovie.id.toString();
      const lastTap = collectionLastTapRef.current.get(movieId);
      const DOUBLE_TAP_DELAY = 300;

      if (lastTap && (now - lastTap) < DOUBLE_TAP_DELAY) {
        // Double tap detected - cancel navigation
        const navTimeout = collectionNavigationTimeoutRef.current.get(movieId);
        if (navTimeout) {
          clearTimeout(navTimeout);
          collectionNavigationTimeoutRef.current.delete(movieId);
        }
        
        const existingTimeout = collectionTapTimeoutRef.current.get(movieId);
        if (existingTimeout) {
          clearTimeout(existingTimeout);
          collectionTapTimeoutRef.current.delete(movieId);
        }

        const savedMovie = library.find(m => m.id === movieId);
        const currentlyWatched = Boolean(savedMovie?.isWatched);
        
        if (currentlyWatched) {
          // Unwatch: remove from library
          removeFromLibrary(movieId).catch((error) => {
            console.error('Error removing from library:', error);
          });
          triggerCollectionDoubleTapAnimation(movieId, false);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else {
          // Check if movie already exists in library
          const existingMovie = library.find(m => m.id === movieId);
          
          if (existingMovie) {
            // Movie already exists - just update it to watched
            triggerCollectionDoubleTapAnimation(movieId, true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          } else {
            // Watch: add to library as watched with "No Date"
            // Convert genre to string format (handle array or string)
            let genreString = '';
            if (Array.isArray(collectionMovie.genre)) {
              // If it's an array, convert to comma-separated string
              // Note: collectionMovie.genre might be genre_ids (numbers) or genre names (strings)
              genreString = collectionMovie.genre
                .map((g: any) => typeof g === 'string' ? g : String(g))
                .join(', ');
            } else if (typeof collectionMovie.genre === 'string') {
              genreString = collectionMovie.genre;
            }
            
            // Format runtime properly - keep numbers as numbers, format strings
            const { formatRuntimeForStorage } = require('../utils/runtimeUtils');
            let formattedRuntime: string | number = formatRuntimeForStorage(collectionMovie.runtime);
            
            // If runtime is missing, fetch it asynchronously and update the library entry
            const addCollectionMovieToLibrary = async () => {
              // If runtime is missing, try to fetch it
              if (!formattedRuntime || formattedRuntime === '') {
                try {
                  const { getMovieDetails } = require('../services/tmdbApi');
                  const movieDetails = await getMovieDetails(movieId);
                  formattedRuntime = formatRuntimeForStorage(movieDetails.runtime);
                } catch (error) {
                  console.error('Error fetching runtime for collection movie:', error);
                  // Keep empty string if fetch fails
                }
              }
              
              const movieToAdd = {
                id: movieId,
                title: collectionMovie.title || '',
                year: collectionMovie.year || 0,
                director: collectionMovie.director || '',
                poster: collectionMovie.poster || '',
                genre: genreString,
                runtime: formattedRuntime,
                dateAdded: new Date().toISOString(),
                isWatched: true,
                watchStatus: 'watched' as const,
                watchedDates: ['No Date'], // No date for double-tap quick log
              };
              
              if (isMountedRef.current) {
                addToLibrary(movieToAdd).catch((error) => {
                  console.error('Error adding to library:', error);
                });
              }
            };

            // Update state first (synchronously)
            if (isMountedRef.current) {
              triggerCollectionDoubleTapAnimation(movieId, true);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            
            // Use setTimeout to defer the async operation and prevent state updates after unmount
            setTimeout(() => {
              if (isMountedRef.current) {
                addCollectionMovieToLibrary();
              }
            }, 0);
          }
        }

        collectionLastTapRef.current.delete(movieId);
      } else {
        // Single tap - wait to see if it's a double tap
        collectionLastTapRef.current.set(movieId, now);
        const timeout = setTimeout(() => {
          collectionLastTapRef.current.delete(movieId);
        }, DOUBLE_TAP_DELAY);
        collectionTapTimeoutRef.current.set(movieId, timeout);
        
        // If shouldNavigate is true, set up navigation after delay
        if (shouldNavigate && onPressMovie) {
          const navTimeout = setTimeout(() => {
            const stillLastTap = collectionLastTapRef.current.get(movieId);
            if (!stillLastTap) {
              // No double-tap detected, proceed with navigation
              onPressMovie(collectionMovie);
            }
            collectionNavigationTimeoutRef.current.delete(movieId);
          }, DOUBLE_TAP_DELAY + 50);
          collectionNavigationTimeoutRef.current.set(movieId, navTimeout);
        }
      }
    } catch (error) {
      console.error('Error in handleCollectionMovieDoubleTap:', error);
    }
  };

  // Trigger Instagram-style double-tap animation for collection movies
  const triggerCollectionDoubleTapAnimation = (movieId: string, isWatching: boolean) => {
    setCollectionDoubleTapAnimation({
      visible: true,
      movieId,
      isWatching,
    });
    
    collectionDoubleTapAnimValue.setValue(0);
    
    // Animate: scale up then fade out (Instagram-style)
    Animated.sequence([
      Animated.spring(collectionDoubleTapAnimValue, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(collectionDoubleTapAnimValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCollectionDoubleTapAnimation(null);
    });
  };

  // Check if movie is already in library and watched
  const savedMovie = library.find(m => m.id === movieId);
  const isWatchedFromLibrary = Boolean(savedMovie?.isWatched);
  const isSavedFromLibrary = !!savedMovie && !isWatchedFromLibrary;

  // Initialize states from library
  React.useEffect(() => {
    setIsWatched(isWatchedFromLibrary);
    setIsSaved(isSavedFromLibrary);
  }, [isWatchedFromLibrary, isSavedFromLibrary]);

  // Cleanup timeouts on unmount
  React.useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (tapTimeoutRef.current) {
        clearTimeout(tapTimeoutRef.current);
      }
      // Cleanup collection tap timeouts
      collectionTapTimeoutRef.current.forEach((timeout) => {
        clearTimeout(timeout);
      });
      collectionTapTimeoutRef.current.clear();
      // Cleanup collection navigation timeouts
      collectionNavigationTimeoutRef.current.forEach((timeout) => {
        clearTimeout(timeout);
      });
      collectionNavigationTimeoutRef.current.clear();
    };
  }, []);

  // Fetch collection movies if movie belongs to a collection
  React.useEffect(() => {
    if (movie?.belongsToCollection?.id) {
      setCollectionLoading(true);
      getCollectionDetails(movie.belongsToCollection.id)
        .then((collection) => {
          // Filter out the current movie from the collection
          const otherMovies = collection.movies.filter((m: Movie) => m.id !== movie.id);
          setCollectionMovies(otherMovies);
          setCollectionLoading(false);
        })
        .catch((error) => {
          console.error('Error fetching collection:', error);
          setCollectionLoading(false);
        });
    } else {
      setCollectionMovies([]);
    }
  }, [movie?.belongsToCollection?.id, movie?.id]);

  // Check if user has already reviewed this movie
  const userReview = reviews.find(r => r.movieId === movieId);
  
  // Debug logging
  console.log('MovieDetailsScreen Debug:', {
    movieId,
    reviewsCount: reviews.length,
    userReview: userReview ? 'Found' : 'Not found',
    reviews: reviews.map(r => ({ movieId: r.movieId, title: r.movieTitle }))
  });

  // Action button handlers
  // Update handleWatchedPress to always remove from saved before marking as watched
  const handleWatchedPress = () => {
    // Check if movie is released
    if (movie && !isMovieReleased(movie.releaseDate)) {
      Alert.alert(
        'Movie Not Released Yet',
        `"${movie.title}" hasn't been released yet. You can't mark it as watched until it's available.`,
        [{ text: 'OK' }]
      );
      return;
    }

    if (!isWatched) {
      // Remove from saved if currently saved
      if (isSaved) {
        setIsSaved(false);
        removeFromLibrary(movieId);
      }
      setShowRatingDetails(true);
    } else {
      // If already watched, just toggle off
      setIsWatched(false);
      removeFromLibrary(movieId);
      setUserRating(null);
    }
  };

  // Update handleRatingDetailsSave to always remove from saved before marking as watched
  const handleRatingDetailsSave = async (details: RatingDetails) => {
    // Remove from saved if currently saved
    if (isSaved) {
      setIsSaved(false);
      removeFromLibrary(movieId);
    }
    setIsWatched(true);
    setUserRating(details.reviewRating || 'liked');

    if (movie) {
      let yearValue = '';
      if (movie.year) {
        yearValue = movie.year.toString();
      } else if (movie.release_date) {
        yearValue = movie.release_date.slice(0, 4);
      } else {
        yearValue = 'N/A';
      }

      // Only create a review if the user actually wrote something
      console.log('MovieDetailsScreen - Checking for review text:', details.recommendations);
      console.log('MovieDetailsScreen - Review text length:', details.recommendations?.length);
      console.log('MovieDetailsScreen - Review text trimmed:', details.recommendations?.trim());
      console.log('MovieDetailsScreen - Review text trimmed length:', details.recommendations?.trim().length);
      
      if (details.recommendations && details.recommendations.trim().length > 0) {
        console.log('MovieDetailsScreen - Creating review with text:', details.recommendations);
        const review = {
          id: `${movieId}-review-${Date.now()}`,
          movieId: movieId,
          movieTitle: movie.title,
          moviePoster: movie.poster || '',
          reviewText: details.recommendations,
          rating: details.wouldRecommend || details.reviewRating || 'liked',
          dateAdded: new Date().toISOString(),
          watchDate: details.watchDate ? details.watchDate.toISOString() : undefined,
          watchedWith: details.watchedWith,
          taggedFriend: details.taggedFriend,
          movieYear: yearValue,
          movieDirector: movie.director || '',
          movieRuntime: movie.runtime || '',
          movieGenre: Array.isArray(movie.genre) ? movie.genre.join(', ') : movie.genre || '',
          userId: userProfile?.uid || '',
        };
        console.log('MovieDetailsScreen - About to add review:', review);
        console.log('MovieDetailsScreen - Calling addReview function...');
        try {
          await addReview(review);
          console.log('MovieDetailsScreen - Review added successfully');
        } catch (error) {
          console.error('MovieDetailsScreen - Error adding review:', error);
        }
        
        // Add to social feed if there's a review
        if (details.recommendations && details.recommendations.trim() !== '') {
          const movieForFeed: Movie = {
            id: movie.id.toString(),
            title: movie.title,
            year: parseInt(yearValue) || 0,
            poster: movie.poster || '',
            rating: movie.rating || 0,
            genre: Array.isArray(movie.genre) ? movie.genre : [movie.genre || 'Unknown'],
            director: movie.director || '',
            runtime: movie.runtime || '',
          };
          addUserReview(movieForFeed, details.recommendations, userProfile);
          console.log('🎬 Social Feed: Added review to friends feed!');
        }
      }

      // Save ALL the watch data
      const posterUrl = movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : '');
      console.log('MovieDetailsScreen Debug - Original movie.poster:', movie.poster);
      console.log('MovieDetailsScreen Debug - Original movie.poster_path:', movie.poster_path);
      console.log('MovieDetailsScreen Debug - Constructed poster URL:', posterUrl);
      
      const movieData = {
        id: movie.id.toString(),
        title: movie.title,
        year: parseInt(yearValue) || 0,
        director: movie.director || '',
        poster: posterUrl,
        genre: Array.isArray(movie.genre) ? movie.genre.join(', ') : '',
        runtime: movie.runtime || '',
        dateAdded: new Date().toISOString(),
        isWatched: true,
        watchStatus: 'watched' as const,
        // Always include watchedDates - use specific date if provided, otherwise use empty array for "No Date"
        watchedDates: details.watchDate ? [details.watchDate.toISOString()] : [],
        watchedWith: details.watchedWith && details.watchedWith.trim() !== '' ? [details.watchedWith] : ['alone'],
        rating: details.reviewRating || null,
        // Additional data from bottom sheet
        taggedFriend: details.taggedFriend || null,
        selectedLists: details.selectedLists || [],
        wouldRecommend: details.wouldRecommend,
        comparisonMovie: details.comparisonMovie || null,
        comparisonResult: details.comparisonResult || null,
        eloComparisons: details.eloComparisons || [],
      };
      
      console.log('MovieDetailsScreen Debug - Original movie.runtime:', movie.runtime);
      console.log('MovieDetailsScreen Debug - Saving movie data:', movieData);
      console.log('MovieDetailsScreen Debug - Details from bottom sheet:', details);
      
      addToLibrary(movieData);
      
      // Only add to social feed as watched activity if there's NO review
      if (!details.recommendations || details.recommendations.trim() === '') {
        const movieForFeed: Movie = {
          id: movie.id.toString(),
          title: movie.title,
          year: parseInt(yearValue) || 0,
          poster: movie.poster || '',
          rating: movie.rating || 0,
          genre: Array.isArray(movie.genre) ? movie.genre : [movie.genre || 'Unknown'],
          director: movie.director || '',
          runtime: movie.runtime || '',
        };
        addUserWatched(movieForFeed, userProfile);
        console.log('🎬 Social Feed: Added watched activity to friends feed!');
      }

      // Send action to feed
      if (onAddUserAction) {
        onAddUserAction({
          id: `${movie.id}-watched-${Date.now()}`,
          user: mockUser,
          movie: {
            id: movie.id,
            title: movie.title,
            year: parseInt(yearValue) || 0,
            poster: movie.poster,
            rating: movie.rating || 0,
            genre: Array.isArray(movie.genre) ? movie.genre : [],
            director: movie.director || '',
            runtime: movie.runtime || '',
          },
          actionType: 'watched',
          rating: details.reviewRating || 'liked',
          review: details.recommendations,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          likes: 0,
          comments: 0,
          shares: 0,
          isLiked: false,
          isBookmarked: false,
        });
      }
    }
    setShowRatingDetails(false);
  };

  const handleRatingDetailsClose = () => {
    setShowRatingDetails(false);
  };



  const handleSavedSheetSave = (details: SavedDetails) => {
    console.log('Saved details:', details);
    
    // Mark as saved
    setIsSaved(true);
    
    // Add to library as saved (not watched)
    if (movie) {
      let yearValue = '';
      if (movie.year) {
        yearValue = movie.year.toString();
      } else if (movie.release_date) {
        yearValue = movie.release_date.slice(0, 4);
      } else {
        yearValue = 'N/A';
      }
      
      // Remove from library first if it exists (as watched)
      if (isWatched) {
        removeFromLibrary(movieId);
      }
      
      // Save ALL the saved data
      addToLibrary({
        id: movie.id.toString(),
        title: movie.title,
        year: parseInt(yearValue) || 0,
        director: movie.director || '',
        poster: movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : ''),
        genre: Array.isArray(movie.genre) ? movie.genre.join(', ') : '',
        runtime: movie.runtime || '',
        dateAdded: new Date().toISOString(),
        isWatched: false,
        // Save ALL saved data
        savedList: details.selectedList,
        priority: details.priority,
        savedNote: details.note,
        targetDate: details.targetDate ? details.targetDate.toISOString() : null,
        savedTags: details.tags,
        whenToWatch: details.whenToWatch,
        savedWatchWith: details.watchWith,
        whyWatch: details.whyWatch,
      });

      // Add to social feed as saved activity
      const movieForFeed: Movie = {
        id: movie.id.toString(),
        title: movie.title,
        year: parseInt(yearValue) || 0,
        poster: movie.poster || '',
        rating: movie.rating || 0,
        genre: Array.isArray(movie.genre) ? movie.genre : [movie.genre || 'Unknown'],
        director: movie.director || '',
        runtime: movie.runtime || '',
      };
              addUserSaved(movieForFeed, userProfile);
      console.log('🎬 Social Feed: Added saved activity to friends feed!');

      // Send action to feed
      if (onAddUserAction) {
        onAddUserAction({
          id: `${movie.id}-saved-${Date.now()}`,
          user: mockUser,
          movie: {
            id: movie.id,
            title: movie.title,
            year: parseInt(yearValue) || 0,
            poster: movie.poster,
            rating: movie.rating || 0,
            genre: Array.isArray(movie.genre) ? movie.genre : [],
            director: movie.director || '',
            runtime: movie.runtime || '',
          },
          actionType: 'saved',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          likes: 0,
          comments: 0,
          shares: 0,
          isLiked: false,
          isBookmarked: false,
        });
      }
    }
    
    setShowSavedSheet(false);
  };

  const handleSavedSheetClose = () => {
    setShowSavedSheet(false);
  };

  const handleBackPress = () => {
    if (onBack) {
      onBack();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const formatRating = (rating: number | undefined) => {
    if (!rating) return 'N/A';
    return rating.toFixed(1);
  };

  const formatYear = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.getFullYear().toString();
  };

  const getRatingIcon = (rating: 'loved' | 'liked' | 'disliked') => {
    switch (rating) {
      case 'loved': return 'heart';
      case 'liked': return 'thumbs-up';
      case 'disliked': return 'thumbs-down';
      default: return 'star';
    }
  };

  const getActionButtonStyle = (isSelected: boolean) => ({
    backgroundColor: isSelected ? '#2a2a2a' : 'transparent',
    borderColor: isSelected ? '#444' : '#555',
  });

  const getActionButtonIconColor = (isSelected: boolean) => {
    if (isSelected) return '#fff';
    return '#fff';
  };

  const getActionButtonTextStyle = (isSelected: boolean) => ({
    color: isSelected ? '#fff' : '#fff',
    fontWeight: isSelected ? '600' as const : '400' as const,
  });

  const handleSavePress = () => {
    setShowSavedSheet(true);
  };

  const handleSharePress = () => {
    setShowShareOptions(true);
  };

  const handleMorePress = async () => {
    if (!movie) return;
    
    // Toggle the similar movies section
    const newShowState = !showSimilarMovies;
    setShowSimilarMovies(newShowState);
    
    // If we're showing and haven't loaded yet, fetch similar movies
    if (newShowState && similarMovies.length === 0 && !similarMoviesLoading) {
        setSimilarMoviesLoading(true);
      try {
        const similar = await getSimilarMovies(movie.id.toString(), 1);
        // Filter out the current movie from similar movies
        const filteredSimilar = similar.filter((m: any) => m.id.toString() !== movie.id.toString());
        // Get director information for each similar movie
        const similarWithDirectors = await Promise.all(
          filteredSimilar.slice(0, 20).map(async (similarMovie: any) => {
            try {
              const { getMovieDetails } = require('../services/tmdbApi');
              const details = await getMovieDetails(similarMovie.id.toString());
              return {
                ...similarMovie,
                director: details.director || 'Unknown Director',
                runtime: details.runtime || '',
                genre: details.genre || [],
              };
            } catch (error) {
              console.error(`Error fetching details for similar movie ${similarMovie.id}:`, error);
              return {
                ...similarMovie,
                director: 'Unknown Director',
                runtime: '',
                genre: [],
              };
            }
          })
        );
        setSimilarMovies(similarWithDirectors);
      } catch (error) {
        console.error('Error fetching similar movies:', error);
      } finally {
        setSimilarMoviesLoading(false);
      }
    }
  };

  const handleCopyLink = async () => {
    if (!movie) return;
    
    try {
      // Track share action
      trackShare(movie.id, movie.title, 'copy_link');
      
      // Create a shareable link (you can customize this URL structure)
      const shareableLink = `https://thefilmzone.com/movie/${movie.id}`;
      
      // Copy to clipboard
      const Clipboard = await import('expo-clipboard');
      await Clipboard.default.setStringAsync(shareableLink);
      
      // Show success message
      Alert.alert('Link Copied', 'Movie link has been copied to your clipboard!');
      setShowShareOptions(false);
    } catch (error) {
      console.error('Error copying link:', error);
      Alert.alert('Error', 'Failed to copy link to clipboard');
    }
  };

  const handleText = () => {
    if (!movie) return;
    
    try {
      // Track share action
      trackShare(movie.id, movie.title, 'text_share');
      
      // Create shareable text
      const shareText = `Check out "${movie.title}" (${movie.year}) on The Film Zone! ★ ${movie.rating}/10`;
      
      // Use native sharing
      const { Share } = require('react-native');
      Share.share({
        message: shareText,
        title: movie.title,
      });
      
      setShowShareOptions(false);
    } catch (error) {
      console.error('Error sharing via text:', error);
      Alert.alert('Error', 'Failed to share via text');
    }
  };

  const handleTrailerPress = () => {
    if (movie?.trailerUrl) {
      // Track trailer view
      trackTrailerView(movie.id, movie.title);
      // Show embedded trailer modal
      setShowTrailerModal(true);
    } else {
      // Show modal if no trailer available
      setShowTrailerModal(true);
    }
  };

  const handleSave = () => {
    if (!movie) return;
    
    if (isSaved) {
      // If already saved, remove from library
      removeFromLibrary(movieId);
    } else {
      // If not saved, add to library as saved (not watched)
      // Extract year properly - handle both number and string formats
      let yearValue = '';
      if (movie.year) {
        yearValue = movie.year.toString();
      } else if (movie.release_date) {
        yearValue = movie.release_date.slice(0, 4);
      } else {
        yearValue = 'N/A';
      }
      
      // Remove from library first if it exists (as watched)
      if (isWatched) {
        removeFromLibrary(movieId);
      }
      
      addToLibrary({
        id: movie.id.toString(),
        title: movie.title,
        year: parseInt(yearValue) || 0,
        director: movie.director || '',
        poster: movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : ''),
        genre: Array.isArray(movie.genre) ? movie.genre.join(', ') : '',
        runtime: movie.runtime || '',
        dateAdded: new Date().toISOString(),
        isWatched: false,
      });
      // Send action to feed
      if (onAddUserAction) {
        onAddUserAction({
          id: `${movie.id}-saved-${Date.now()}`,
          user: mockUser,
          movie: {
            id: movie.id,
            title: movie.title,
            year: parseInt(yearValue) || 0,
            poster: movie.poster,
            rating: movie.rating || 0,
            genre: Array.isArray(movie.genre) ? movie.genre : [],
            director: movie.director || '',
            runtime: movie.runtime || '',
          },
          actionType: 'saved',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          likes: 0,
          comments: 0,
          shares: 0,
          isLiked: false,
          isBookmarked: false,
        });
      }
    }
  };

  // Update handleWatchedToggle to always remove from saved before marking as watched
  const handleWatchedToggle = () => {
    if (!movie) return;
    
    if (isWatched) {
      // If already watched, remove from library entirely
      setIsWatched(false);
      removeFromLibrary(movieId);
    } else {
      // Remove from saved if currently saved
      if (isSaved) {
        setIsSaved(false);
        removeFromLibrary(movieId);
      }
      
      // Extract year properly
      let yearValue = '';
      if (movie.year) {
        yearValue = movie.year.toString();
      } else if (movie.release_date) {
        yearValue = movie.release_date.slice(0, 4);
      } else {
        yearValue = 'N/A';
      }
      
      // Add as watched
      setIsWatched(true);
      addToLibrary({
        id: movie.id.toString(),
        title: movie.title,
        year: parseInt(yearValue) || 0,
        director: movie.director || '',
        poster: movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : ''),
        genre: Array.isArray(movie.genre) ? movie.genre.join(', ') : '',
        runtime: movie.runtime || '',
        dateAdded: new Date().toISOString(),
        isWatched: true,
        watchStatus: 'watched',
      });
      // Send action to feed
      if (onAddUserAction) {
        onAddUserAction({
          id: `${movie.id}-watched-${Date.now()}`,
          user: mockUser,
          movie: {
            id: movie.id,
            title: movie.title,
            year: parseInt(yearValue) || 0,
            poster: movie.poster,
            rating: movie.rating || 0,
            genre: Array.isArray(movie.genre) ? movie.genre : [],
            director: movie.director || '',
            runtime: movie.runtime || '',
          },
          actionType: 'watched',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          likes: 0,
          comments: 0,
          shares: 0,
          isLiked: false,
          isBookmarked: false,
        });
      }
    }
  };

  // State for comparison bottom sheet
  const [showComparisonAfterDone, setShowComparisonAfterDone] = useState(false);



  // Find trending rank for this movie
  let trendingRank: number | null = null;
  if (movie && trendingData && trendingData.movies) {
    trendingData.movies.forEach((m: any, idx: number) => {
      if (m.id === movie.id) {
        trendingRank = idx + 1;
      }
    });
  }

  React.useEffect(() => {
    async function fetchProviders() {
      const providers = await getMovieWatchProviders(movieId, 'US');
      setWatchProviders(providers);
    }
    fetchProviders();
  }, [movieId]);

  // Social proof logic (mock)
  const activityPosts = mockMovieActivityPosts.filter((post) => post.movie.id === movieId);
  const uniqueUserIds = Array.from(new Set(activityPosts.map((post) => post.user.id)));
  const totalWatched = uniqueUserIds.length;
  // Assume mockUser is the current user and friends are all other mockUsers
  const currentUser = mockUsers[0];
  const friends = mockUsers.slice(1);
  // Find friends who watched
  const friendsWhoWatched = activityPosts
    .map((post) => post.user)
    .filter((user) => friends.some((f) => f.id === user.id));

  if (loading) {
  return (
    <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  if (error || !movie) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Failed to load movie details</Text>
        </View>
      </View>
    );
  }



  const getRatingColor = (rating: 'loved' | 'liked' | 'disliked') => {
    switch (rating) {
      case 'loved': return '#FF6B6B';
      case 'liked': return '#4ECDC4';
      case 'disliked': return '#95A5A6';
      default: return '#888';
    }
  };

  const getRatingText = (rating: 'loved' | 'liked' | 'disliked') => {
    switch (rating) {
      case 'loved': return 'I LOVED';
      case 'liked': return 'I LIKED';
      case 'disliked': return 'I DISLIKED';
      default: return 'RATED';
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Compact Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{movie.title}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Compact Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.posterContainer}>
            <View style={{ position: 'relative' }}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={handlePosterDoubleTap}
            >
            <Image
              source={{
                uri: movie.poster || 'https://via.placeholder.com/300x450/333/666?text=No+Poster'
              }}
              style={styles.poster}
              resizeMode="cover"
            />
              
              {/* Instagram-style double-tap animation overlay */}
              {doubleTapAnimation && doubleTapAnimation.movieId === movie.id.toString() && (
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
            </TouchableOpacity>
            
            {/* Release date countdown overlay for unreleased movies */}
            {movie.releaseDate && !isMovieReleased(movie.releaseDate) && (
              <View style={{ position: 'absolute', top: 8, left: 8 }}>
                <View style={styles.ratingIconContainer}>
                  <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600', textAlign: 'center' }}>
                    {(() => {
                      const releaseDate = new Date(movie.releaseDate);
                      if (isNaN(releaseDate.getTime()) || releaseDate.toString() === 'Invalid Date') return 'TBA';
                      
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      releaseDate.setHours(0, 0, 0, 0);
                      
                      const diffTime = releaseDate.getTime() - today.getTime();
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      
                      if (diffDays === 0) return 'Today';
                      if (diffDays === 1) return 'Tomorrow';
                      if (diffDays <= 7) return `In ${diffDays} days`;
                      if (diffDays <= 30) return `In ${diffDays} days`;
                      if (diffDays <= 365) {
                        const months = Math.floor(diffDays / 30);
                        return months === 1 ? 'In 1 month' : `In ${months} months`;
                      }
                      const years = Math.floor(diffDays / 365);
                      return years === 1 ? 'In 1 year' : `In ${years} years`;
                    })()}
                  </Text>
                </View>
              </View>
            )}
              {/* User Score Circular Badge */}
              {typeof movie.vote_average === 'number' && (
                <View style={{
                  position: 'absolute',
                  top: 8,
                  left: 8,
                  width: 44,
                  height: 44,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: '#222',
                  borderRadius: 22,
                  borderWidth: 2,
                  borderColor: '#333',
                  elevation: 4,
                }}>
                  <Svg width={40} height={40}>
                    <Circle
                      cx={20}
                      cy={20}
                      r={18}
                      stroke="#444"
                      strokeWidth={4}
                      fill="none"
                    />
                    <Circle
                      cx={20}
                      cy={20}
                      r={18}
                      stroke="#4ECDC4"
                      strokeWidth={4}
                      fill="none"
                      strokeDasharray={2 * Math.PI * 18}
                      strokeDashoffset={2 * Math.PI * 18 * (1 - ((movie.vote_average * 10) / 100))}
                      rotation="-90"
                      origin="20,20"
                    />
                  </Svg>
                  <Text style={{
                    position: 'absolute',
                    color: '#fff',
                    fontWeight: 'bold',
                    fontSize: 13,
                    fontFamily: 'monospace',
                  }}>
                    {Math.round(movie.vote_average * 10)}%
                  </Text>
                </View>
              )}
              {/* Date watched overlay - top left */}
              {savedMovie?.isWatched && (
                <View style={{ position: 'absolute', top: 8, left: 8 }}>
                  <View style={styles.ratingIconContainer}>
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600', textAlign: 'center' }}>
                      {savedMovie.watchedDates && savedMovie.watchedDates.length > 0 && savedMovie.watchedDates[0] && savedMovie.watchedDates[0] !== 'No Date' && savedMovie.watchedDates[0] !== 'Invalid Date'
                        ? (() => {
                            const d = new Date(savedMovie.watchedDates[0]);
                            if (isNaN(d.getTime()) || d.toString() === 'Invalid Date') return 'No Date';
                            const mm = String(d.getMonth() + 1).padStart(2, '0');
                            const dd = String(d.getDate()).padStart(2, '0');
                            const yy = String(d.getFullYear()).slice(-2);
                            return `${mm}/${dd}/${yy}`;
                          })()
                        : 'No Date'}
                    </Text>
                  </View>
                </View>
              )}
              {/* Rating icon overlay - top right */}
              {savedMovie?.isWatched && savedMovie.rating && (
                <View style={{ position: 'absolute', top: 8, right: 8 }}>
                  <View style={styles.ratingIconContainer}>
                    <Ionicons
                      name={getRatingIcon(savedMovie.rating)}
                      size={14}
                      color="#fff"
                    />
                  </View>
                </View>
              )}
              {/* Checkmark icon overlay - top right (if watched but no rating and no recommendation) */}
              {savedMovie?.isWatched && !savedMovie.rating && !savedMovie.wouldRecommend && (
                <View style={{ position: 'absolute', top: 8, right: 8 }}>
                  <View style={styles.ratingIconContainer}>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#fff"
                    />
                  </View>
                </View>
              )}
              {/* Recommendation icon overlay - top right (if no rating but has recommendation) */}
              {savedMovie?.isWatched && !savedMovie.rating && savedMovie.wouldRecommend && (
                <View style={{ position: 'absolute', top: 8, right: 8 }}>
                  <View style={styles.ratingIconContainer}>
                    <Ionicons
                      name={savedMovie.wouldRecommend === 'loved' ? 'heart' : savedMovie.wouldRecommend === 'liked' ? 'thumbs-up' : 'thumbs-down'}
                      size={14}
                      color="#fff"
                    />
                  </View>
                </View>
              )}
              {/* Saved icon overlay if movie is saved but not watched */}
              {savedMovie && !savedMovie.isWatched && (
                <View style={{ position: 'absolute', top: 8, right: 8 }}>
                  <View style={styles.ratingIconContainer}>
                    <Ionicons
                      name="bookmark"
                      size={14}
                      color="#fff"
                    />
                  </View>
                </View>
              )}
              {/* Save date overlay - top left for saved movies */}
              {savedMovie && !savedMovie.isWatched && (
                <View style={{ position: 'absolute', top: 8, left: 8 }}>
                  <View style={styles.ratingIconContainer}>
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600', textAlign: 'center' }}>
                      {savedMovie.dateAdded && savedMovie.dateAdded !== 'No Date' && savedMovie.dateAdded !== 'Invalid Date'
                        ? (() => {
                            const d = new Date(savedMovie.dateAdded);
                            if (isNaN(d.getTime()) || d.toString() === 'Invalid Date') return 'No Date';
                            const mm = String(d.getMonth() + 1).padStart(2, '0');
                            const dd = String(d.getDate()).padStart(2, '0');
                            const yy = String(d.getFullYear()).slice(-2);
                            return `${mm}/${dd}/${yy}`;
                          })()
                        : 'No Date'}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>
          <View style={styles.heroContent}>
            <Text style={styles.movieTitle}>{movie.title}</Text>
            {movie.directorId && movie.director ? (
              <TouchableOpacity 
                onPress={() => {
                  console.log('Director button pressed!');
                  console.log('onPressPerson exists:', !!onPressPerson);
                  console.log('directorId:', movie.directorId);
                  console.log('director name:', movie.director);
                  if (onPressPerson) {
                    onPressPerson({ id: movie.directorId, name: movie.director });
                  }
                }}
                style={styles.directorButton}
              >
                <Text style={styles.movieYear}>{movie.director}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.movieYear}>{movie.director || 'N/A'}</Text>
            )}
            <View style={styles.heroStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Rating</Text>
                <Text style={styles.statValue}>{formatRating(movie.rating)}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Runtime</Text>
                <Text style={styles.statValue}>{formatRuntime(movie.runtime)}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Year</Text>
                <Text style={styles.statValue}>{movie.year || formatYear(movie.releaseDate)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Actions Section */}
        <View style={styles.section}>
          <View style={styles.genreSection}>
            <Text style={styles.genreLabel}>Actions</Text>
            <View style={styles.actionTagRow}>
            <TouchableOpacity 
                style={[styles.actionTagButton, getActionButtonStyle(isWatched)]}
                onPress={handleWatchedPress}
            >
              <Ionicons 
                  name={
                    movie && !isMovieReleased(movie.releaseDate) 
                      ? "lock-closed" 
                      : isWatched 
                        ? "checkmark-circle" 
                        : "checkmark-circle-outline"
                  } 
                size={20} 
                  color={
                    movie && !isMovieReleased(movie.releaseDate)
                      ? "#888"
                      : getActionButtonIconColor(isWatched)
                  } 
              />
                <Text style={[
                  styles.actionTagButtonText, 
                  getActionButtonTextStyle(isWatched),
                  movie && !isMovieReleased(movie.releaseDate) && { color: "#888" }
                ]}>
                  {movie && !isMovieReleased(movie.releaseDate) ? "LOCKED" : "WATCHED"}
                </Text>
            </TouchableOpacity>
            <TouchableOpacity 
                style={[styles.actionTagButton, getActionButtonStyle(isSaved)]}
                onPress={handleSavePress}
            >
              <Ionicons 
                  name={isSaved ? "bookmark" : "bookmark-outline"} 
                size={20} 
                  color={getActionButtonIconColor(isSaved)} 
              />
                <Text style={[styles.actionTagButtonText, getActionButtonTextStyle(isSaved)]}>
                  {isSaved ? 'SAVED' : 'SAVE'}
                </Text>
            </TouchableOpacity>
            <TouchableOpacity 
                style={[styles.actionTagButton, getActionButtonStyle(isShared)]}
                onPress={handleSharePress}
            >
              <Ionicons 
                  name="share-social" 
                size={20} 
                  color={getActionButtonIconColor(isShared)} 
              />
                <Text style={[styles.actionTagButtonText, getActionButtonTextStyle(isShared)]}>
                  {isShared ? 'SHARED' : 'SHARE'}
                </Text>
            </TouchableOpacity>
            <TouchableOpacity 
                style={[styles.actionTagButton, getActionButtonStyle(false)]}
                onPress={handleMorePress}
            >
              <Ionicons 
                name="add" 
                size={20} 
                color={getActionButtonIconColor(false)} 
              />
              <Text style={[styles.actionTagButtonText, getActionButtonTextStyle(false)]}>
                MORE
              </Text>
            </TouchableOpacity>
            </View>

            {/* Similar Movies Section (shown when MORE is clicked) */}
            {showSimilarMovies && (
              <View style={styles.similarMoviesSection}>
                {similarMoviesLoading ? (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#fff" />
                  </View>
                ) : similarMovies.length > 0 ? (
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.collectionMoviesContainer}
                  >
                    {similarMovies.map((similarMovie) => {
                      const similarMovieId = similarMovie.id.toString();
                      const isSimilarMovieWatched = Boolean(library.find(m => m.id === similarMovieId)?.isWatched);
                      
                      return (
                        <View key={similarMovie.id} style={styles.collectionMovieCard}>
                          <TouchableOpacity
                            style={styles.collectionMoviePosterContainer}
                            onPress={() => {
                              // Handle double-tap detection with navigation
                              handleCollectionMovieDoubleTap(similarMovie, true);
                            }}
                            activeOpacity={0.9}
                          >
                            <Image
                              source={{ uri: similarMovie.poster || 'https://via.placeholder.com/150x225/333/666?text=No+Poster' }}
                              style={styles.collectionMoviePoster}
                              resizeMode="cover"
                            />
                            
                            {/* Status icons for similar movies */}
                            {isSimilarMovieWatched && (
                              <View style={{ position: 'absolute', top: 6, right: 6 }}>
                                <View style={styles.collectionRatingIconContainer}>
                                  <Ionicons 
                                    name="checkmark-circle"
                                    size={14}
                                    color="#fff"
                                  />
                                </View>
                              </View>
                            )}
                            
                            {/* Double-tap animation overlay for similar movies */}
                            {collectionDoubleTapAnimation && collectionDoubleTapAnimation.movieId === similarMovieId && (
                              <Animated.View
                                style={[
                                  styles.collectionDoubleTapOverlay,
                                  {
                                    opacity: collectionDoubleTapAnimValue.interpolate({
                                      inputRange: [0, 1],
                                      outputRange: [0, 1],
                                    }),
                                    transform: [
                                      {
                                        scale: collectionDoubleTapAnimValue.interpolate({
                                          inputRange: [0, 0.5, 1],
                                          outputRange: [0.3, 1.1, 1],
                                        }),
                                      },
                                    ],
                                  },
                                ]}
                              >
                                <Ionicons
                                  name={collectionDoubleTapAnimation.isWatching ? "checkmark-circle" : "close-circle"}
                                  size={50}
                                  color="#fff"
                                  style={{
                                    textShadowColor: 'rgba(0, 0, 0, 0.8)',
                                    textShadowOffset: { width: 0, height: 2 },
                                    textShadowRadius: 4,
                                  }}
                                />
                              </Animated.View>
                            )}
                          </TouchableOpacity>
                          <Text style={styles.collectionMovieTitle} numberOfLines={1} ellipsizeMode="tail">
                            {similarMovie.title}
                          </Text>
                          {similarMovie.year && (
                            <Text style={styles.collectionMovieYear}>{similarMovie.year}</Text>
                          )}
                        </View>
                      );
                    })}
                  </ScrollView>
                ) : (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <Text style={{ color: '#888', fontSize: 14 }}>No similar movies found</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Overview Section */}
        <View style={styles.section}>
          {/* Trending Label */}
          {trendingRank && (
            <Text style={styles.trendingLabel}>#{trendingRank} in Trending</Text>
          )}

          <Text style={styles.sectionTitle}>Overview</Text>
          <Text style={styles.overviewText}>
            {movie.overview ? movie.overview : 'No information available'}
          </Text>
          
          {/* Action Buttons Row: Clips, Trailer, Comments */}
          <View style={styles.mediaActionsRow}>
          <TouchableOpacity 
              style={styles.mediaActionButton}
              onPress={() => Alert.alert('Clips', 'Clips coming soon!')}
            >
              <Ionicons name="videocam-outline" size={18} color="#888" />
              <Text style={styles.mediaActionButtonText}>CLIPS</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.mediaActionButton}
            onPress={handleTrailerPress}
          >
              <Ionicons name="play-circle-outline" size={18} color="#888" />
              <Text style={styles.mediaActionButtonText}>TRAILER</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.mediaActionButton}
              onPress={() => (navigation as any).navigate('Comments', { 
                movieId, 
                movieTitle: movie.title, 
                totalReviews: 24,
                moviePoster: movie.poster || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : ''),
                movieYear: movie.year?.toString() || '',
                movieDirector: movie.director || '',
                movieRuntime: movie.runtime || '',
                movieGenre: Array.isArray(movie.genre) ? movie.genre.join(', ') : ''
              })}
            >
              <Ionicons name="chatbubble-outline" size={18} color="#888" />
              <Text style={styles.mediaActionButtonText}>COMMENTS</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Collection/Franchise Section */}
        {movie?.belongsToCollection && collectionMovies.length > 0 && (
          <View style={styles.collectionSection}>
            <Text style={styles.collectionTitle}>COLLECTION:</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.collectionMoviesContainer}
            >
              {collectionMovies.map((collectionMovie) => {
                const collectionMovieId = collectionMovie.id.toString();
                const isCollectionMovieWatched = Boolean(library.find(m => m.id === collectionMovieId)?.isWatched);
                
                return (
                  <View key={collectionMovie.id} style={styles.collectionMovieCard}>
                    <TouchableOpacity
                      style={styles.collectionMoviePosterContainer}
                      onPress={() => {
                        // Handle double-tap detection with navigation
                        handleCollectionMovieDoubleTap(collectionMovie, true);
                      }}
                      activeOpacity={0.9}
                    >
                      <Image
                        source={{ uri: collectionMovie.poster || 'https://via.placeholder.com/150x225/333/666?text=No+Poster' }}
                        style={styles.collectionMoviePoster}
                        resizeMode="cover"
                      />
                      
                      {/* Status icons for collection movies */}
                      {isCollectionMovieWatched && (
                        <View style={{ position: 'absolute', top: 6, right: 6 }}>
                          <View style={styles.collectionRatingIconContainer}>
            <Ionicons 
                              name="checkmark-circle"
                              size={14}
                              color="#fff"
            />
                          </View>
                        </View>
                      )}
                      
                      {/* Double-tap animation overlay for collection movies */}
                      {collectionDoubleTapAnimation && collectionDoubleTapAnimation.movieId === collectionMovieId && (
                        <Animated.View
                          style={[
                            styles.collectionDoubleTapOverlay,
                            {
                              opacity: collectionDoubleTapAnimValue.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, 1],
                              }),
                              transform: [
                                {
                                  scale: collectionDoubleTapAnimValue.interpolate({
                                    inputRange: [0, 0.5, 1],
                                    outputRange: [0.3, 1.1, 1],
                                  }),
                                },
                              ],
                            },
                          ]}
                        >
                          <Ionicons
                            name={collectionDoubleTapAnimation.isWatching ? "checkmark-circle" : "close-circle"}
                            size={50}
                            color="#fff"
                            style={{
                              textShadowColor: 'rgba(0, 0, 0, 0.8)',
                              textShadowOffset: { width: 0, height: 2 },
                              textShadowRadius: 4,
                            }}
                          />
                        </Animated.View>
                      )}
          </TouchableOpacity>
                    <Text style={styles.collectionMovieTitle} numberOfLines={2}>
                      {collectionMovie.title}
                    </Text>
                    {collectionMovie.year && (
                      <Text style={styles.collectionMovieYear}>{collectionMovie.year}</Text>
                    )}
        </View>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Stream Providers Section */}
        {watchProviders && watchProviders.flatrate && watchProviders.flatrate.length > 0 && (
          <View style={styles.section}>
            <View style={styles.genreSection}>
              <Text style={styles.genreLabel}>STREAM</Text>
              <View style={styles.genreTags}>
                {(() => {
                  const filteredProviders = watchProviders.flatrate
                    .filter((provider: any) => !['Fandango', 'Spectrum On Demand', 'Microsoft Store', 'Netflix Standard with Ads', 'FANDANGO at home', 'Paramount+ Amazon Channel', 'Amazon Prime Video with Ads', 'Paramount+ Roku Premium Channel', 'Paramount Plus Apple TV', 'Paramount+ Apple TV Channel', 'Paramount Plus with Apple TV Channel', 'Paramount Plus Essential', 'Paramount Plus Premium', 'AMC+ Roku Premium Channel', 'Peacock Premium Plus', 'HBO Max Amazon Channel', 'Starz Apple TV Channel', 'Starz Roku Premium Channel', 'Starz Amazon Channel', 'MGM+ Amazon Channel'].includes(provider.provider_name));
                  
                  // Deduplicate providers by their display names
                  const displayNames = new Set();
                  const uniqueProviders = filteredProviders.filter((provider: any) => {
                    let displayName = provider.provider_name;
                    if (provider.provider_name === 'Google Play Movies') displayName = 'Google Play';
                    else if (provider.provider_name === 'Amazon Video') displayName = 'Prime Video';
                    else if (provider.provider_name === 'Amazon Prime Video') displayName = 'Prime Video';
                    else if (provider.provider_name === 'Paramount Plus') displayName = 'Paramount+';
                    else if (provider.provider_name === 'Paramount Plus Apple TV Channel') displayName = 'Paramount+';
                    else if (provider.provider_name === 'Peacock Premium') displayName = 'Peacock';
                    else if (provider.provider_name === 'Peacock Premium Plus') displayName = 'Peacock';
                    
                    if (displayNames.has(displayName)) {
                      return false;
                    }
                    displayNames.add(displayName);
                    return true;
                  });
                  
                  return uniqueProviders.map((provider: any) => (
                    <View key={provider.provider_id} style={styles.genreTag}>
                      <Text style={styles.genreTagText}>
                        {provider.provider_name === 'MGM Plus' ? 'MGM+' :
                         provider.provider_name === 'MGM+ Amazon Channel' ? 'MGM+' :
                         provider.provider_name === 'Google Play Movies' ? 'Google Play' : 
                         provider.provider_name === 'Amazon Video' ? 'Prime Video' : 
                         provider.provider_name === 'Amazon Prime Video' ? 'Prime Video' : 
                         provider.provider_name === 'Paramount Plus' ? 'Paramount+' : 
                         provider.provider_name === 'Paramount Plus Apple TV Channel' ? 'Paramount+' : 
                         provider.provider_name === 'Peacock Premium' ? 'Peacock' : 
                         provider.provider_name === 'Peacock Premium Plus' ? 'Peacock' : 
                         provider.provider_name}
                      </Text>
                    </View>
                  ));
                })()}
              </View>
            </View>
          </View>
        )}

        {/* Rent Providers Section */}
        {watchProviders && watchProviders.rent && watchProviders.rent.length > 0 && (
          <View style={[styles.section, { paddingBottom: 4 }]}>
            <View style={styles.genreSection}>
              <Text style={styles.genreLabel}>RENT</Text>
              <View style={styles.genreTags}>
                {watchProviders.rent
                  .filter((provider: any) => 
                    provider.provider_name === 'Amazon Video' || 
                    provider.provider_name === 'Amazon Prime Video'
                  )
                  .map((provider: any) => (
                    <View key={provider.provider_id + '-rent'} style={styles.genreTag}>
                      <Text style={styles.genreTagText}>
                        Prime Video
                      </Text>
                    </View>
                  ))}
              </View>
            </View>
          </View>
        )}

        {/* No Providers */}
        {(!watchProviders || (!watchProviders.flatrate && !watchProviders.rent)) && (
          <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Watch</Text>
            <Text style={styles.genreTagText}>Not available for streaming</Text>
          </View>
        )}

        {/* Genres Section */}
        {movie.genre && movie.genre.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Genres</Text>
            <Text style={styles.overviewText}>
              {movie.genre?.join(', ')}
            </Text>
          </View>
        )}

        {/* Cast Section */}
        {movie.cast && movie.cast.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cast</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.castScroll}>
              {movie.cast?.slice(0, 10).map((person: any) => (
                <TouchableOpacity
                  key={person.id}
                  style={styles.castCard}
                  onPress={() => {
                    console.log('Cast member tapped:', person);
                    console.log('onPressPerson function exists:', !!onPressPerson);
                    if (onPressPerson) {
                      onPressPerson(person);
                    } else {
                      console.log('onPressPerson is not available');
                    }
                  }}
                >
                  <Image source={{ uri: person.photo }} style={styles.castPhoto} />
                  <Text style={styles.castName} numberOfLines={1}>{person.name}</Text>
                  <Text style={styles.castCharacter} numberOfLines={1}>{person.character}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}



        {/* Awards & Recognition Section */}
        {movie.awards && (
          movie.awards.academyAwards.nominations > 0 || 
          movie.awards.goldenGlobes.nominations > 0 || 
          movie.awards.criticsChoice.nominations > 0
        ) && (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Awards & Recognition</Text>
            <View style={styles.awardsGrid}>
              {movie.awards.academyAwards.nominations > 0 && (
                <View style={styles.awardCard}>
                  <View style={styles.awardIcon}>
                    <Ionicons name="trophy" size={16} color="#FFD700" />
                  </View>
                  <Text style={styles.awardLabel}>Academy Awards</Text>
                  <Text style={styles.awardValue}>
                    {movie.awards.academyAwards.wins > 0 ? `${movie.awards.academyAwards.wins} wins` : ''}
                    {movie.awards.academyAwards.wins > 0 && movie.awards.academyAwards.nominations > movie.awards.academyAwards.wins ? ', ' : ''}
                    {movie.awards.academyAwards.nominations > movie.awards.academyAwards.wins ? `${movie.awards.academyAwards.nominations - movie.awards.academyAwards.wins} nominations` : ''}
                  </Text>
                </View>
              )}
              {movie.awards.goldenGlobes.nominations > 0 && (
                <View style={styles.awardCard}>
                  <View style={styles.awardIcon}>
                    <Ionicons name="star" size={16} color="#FFD700" />
                  </View>
                  <Text style={styles.awardLabel}>Golden Globes</Text>
                  <Text style={styles.awardValue}>
                    {movie.awards.goldenGlobes.wins > 0 ? `${movie.awards.goldenGlobes.wins} wins` : ''}
                    {movie.awards.goldenGlobes.wins > 0 && movie.awards.goldenGlobes.nominations > movie.awards.goldenGlobes.wins ? ', ' : ''}
                    {movie.awards.goldenGlobes.nominations > movie.awards.goldenGlobes.wins ? `${movie.awards.goldenGlobes.nominations - movie.awards.goldenGlobes.wins} nominations` : ''}
                  </Text>
                </View>
              )}
              {movie.awards.criticsChoice.nominations > 0 && (
                <View style={styles.awardCard}>
                  <View style={styles.awardIcon}>
                    <Ionicons name="medal" size={16} color="#4ECDC4" />
                  </View>
                  <Text style={styles.awardLabel}>Critics' Choice</Text>
                  <Text style={styles.awardValue}>
                    {movie.awards.criticsChoice.wins > 0 ? `${movie.awards.criticsChoice.wins} wins` : ''}
                    {movie.awards.criticsChoice.wins > 0 && movie.awards.criticsChoice.nominations > movie.awards.criticsChoice.wins ? ', ' : ''}
                    {movie.awards.criticsChoice.nominations > movie.awards.criticsChoice.wins ? `${movie.awards.criticsChoice.nominations - movie.awards.criticsChoice.wins} nominations` : ''}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Box Office Section */}
        {(movie.budget || movie.revenue) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Box Office</Text>
            <View style={styles.financialGrid}>
              {movie.budget && (
                <View style={styles.financialCard}>
                  <Text style={styles.financialLabel}>Budget</Text>
                  <Text style={styles.financialValue}>{movie.budget}</Text>
                </View>
              )}
              {movie.revenue && (
                <View style={styles.financialCard}>
                  <Text style={styles.financialLabel}>Revenue</Text>
                  <Text style={styles.financialValue}>{movie.revenue}</Text>
                </View>
              )}
              {movie.budget && movie.revenue && (
                <View style={styles.financialCard}>
                  <Text style={styles.financialLabel}>Profit</Text>
                  <Text style={[
                    styles.financialValue,
                    { color: movie.revenue > movie.budget ? '#4ECDC4' : '#FF6B6B' }
                  ]}>
                    {(() => {
                      const budget = parseFloat(movie.budget.replace(/[^0-9.]/g, ''));
                      const revenue = parseFloat(movie.revenue.replace(/[^0-9.]/g, ''));
                      const profit = revenue - budget;
                      return profit >= 0 ? `+$${profit.toFixed(1)}M` : `-$${Math.abs(profit).toFixed(1)}M`;
                    })()}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Technical Details Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Technical Details</Text>
          <View style={styles.technicalGrid}>
            {movie.originalLanguage && (
              <View style={styles.technicalCard}>
                <Text style={styles.technicalLabel}>Original Language</Text>
                <Text style={styles.technicalValue}>{movie.originalLanguage.toUpperCase()}</Text>
              </View>
            )}
            {movie.productionCountries && movie.productionCountries.length > 0 && (
              <View style={styles.technicalCard}>
                <Text style={styles.technicalLabel}>Production Countries</Text>
                <Text style={styles.technicalValue}>{movie.productionCountries.join(', ')}</Text>
              </View>
            )}
            {movie.filmingLocations && movie.filmingLocations.length > 0 && (
              <View style={styles.technicalCard}>
                <Text style={styles.technicalLabel}>Filming Locations</Text>
                <Text style={styles.technicalValue}>{movie.filmingLocations.join(', ')}</Text>
              </View>
            )}
            {movie.aspectRatio && (
              <View style={styles.technicalCard}>
                <Text style={styles.technicalLabel}>Aspect Ratio</Text>
                <Text style={styles.technicalValue}>{movie.aspectRatio}</Text>
              </View>
            )}
          </View>
        </View>

      </ScrollView>
      
      <WatchedBottomSheet
        isVisible={showRatingDetails}
        onClose={handleRatingDetailsClose}
        onSave={handleRatingDetailsSave}
        selectedRating={userRating || undefined}
        movieTitle={movie?.title || ''}
        moviePoster={movie?.poster || ''}
        movieYear={movie?.year ? movie.year.toString() : movie?.release_date ? movie.release_date.slice(0, 4) : 'N/A'}
        movieDirector={movie?.director || ''}
        movieGenre={Array.isArray(movie?.genre) ? movie.genre.join(', ') : movie?.genre || ''}
        movieRuntime={movie?.runtime || ''}
        mode="rating"
        movieId={movieId}
      />
      

      
      <SavedBottomSheet
        isVisible={showSavedSheet}
        onClose={handleSavedSheetClose}
        onSave={handleSavedSheetSave}
        movieTitle={movie?.title || ''}
        moviePoster={movie?.poster || ''}
      />
      
      <ShareRecommendationSheet
        isVisible={showShareSheet}
        onClose={() => setShowShareSheet(false)}
        movieTitle={movie?.title || ''}
        recommendationCount={0}
      />

      {/* Share Options Bottom Sheet */}
      <ShareOptionsBottomSheet
        isVisible={showShareOptions}
        onClose={() => setShowShareOptions(false)}
        onInstagramStories={() => {
          // Track share action
          trackShare(movie?.id || '', movie?.title || '', 'instagram_story');
          setShowShareOptions(false);
          setShowInstagramStory(true);
        }}
        onCopyLink={handleCopyLink}
        onText={handleText}
      />

      {/* Instagram Story Modal */}
      <Modal
        visible={showInstagramStory}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowInstagramStory(false)}
      >
        {movie && (
          <InstagramStoryShare
            movie={{
              id: movie.id,
              title: movie.title,
              year: movie.year,
              rating: movie.rating,
              poster: movie.poster,
              director: movie.director
            }}
            userRating={userReview?.rating}
            username={userProfile?.username}
            watchDate={userReview?.watchDate ? new Date(userReview.watchDate).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'short', 
              day: 'numeric' 
            }) : undefined}
            totalMoviesWatched={userProfile?.watchedMovies?.length || 0}
            onClose={() => setShowInstagramStory(false)}
          />
        )}
      </Modal>

      {/* Trailer Modal */}
      <TrailerModal
        visible={showTrailerModal}
        onClose={() => setShowTrailerModal(false)}
        trailerUrl={movie?.trailerUrl || null}
        movieTitle={movie?.title || ''}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollView: {
    flex: 1,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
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
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
  },
  heroSection: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#000',
  },
  posterContainer: {
    marginRight: 16,
  },
  poster: {
    width: 120,
    height: 180,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  doubleTapOverlay: {
    position: 'absolute',
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
  },
  movieTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  movieYear: {
    color: '#888',
    fontSize: 16,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  directorButton: {
    alignSelf: 'flex-start',
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'column',
    minWidth: 0,
  },
  statLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  statValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 8,
  },

  section: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  detailCard: {
    flex: 1,
    backgroundColor: '#111',
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
    minWidth: 0,
  },
  detailLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  detailValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },

  genreSection: {
    marginBottom: 16,
  },
  genreLabel: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  genreTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreTag: {
    backgroundColor: '#222',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#444',
  },
  genreTagText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  collectionSection: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  similarMoviesSection: {
    marginTop: 8,
    marginBottom: 0,
    paddingHorizontal: 0,
  },
  collectionTitle: {
    color: '#888',
    fontSize: 14,
    marginBottom: 16,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  collectionMoviesContainer: {
    paddingRight: 20,
  },
  collectionMovieCard: {
    width: 100,
    marginRight: 12,
  },
  collectionMoviePosterContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  collectionMoviePoster: {
    width: 100,
    height: 150,
    borderRadius: 8,
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  collectionRatingIconContainer: {
    backgroundColor: '#000000',
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 5,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  collectionDoubleTapOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -30,
    marginLeft: -30,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  collectionMovieTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  collectionMovieYear: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  overviewText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'monospace',
    marginBottom: 16,
  },
  mediaActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  mediaActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
  },
  mediaActionButtonText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '400',
    fontFamily: 'monospace',
    marginLeft: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  castScroll: {
    marginLeft: -20,
    paddingLeft: 20,
  },
  castCard: {
    width: 90,
    marginRight: 16,
  },
  castPhoto: {
    width: 90,
    height: 130,
    borderRadius: 8,
    marginBottom: 8,
  },
  castName: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  castCharacter: {
    color: '#CCCCCC',
    fontSize: 12,
  },
  // Review Styles
  addReviewButton: {
    backgroundColor: '#111',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
    marginBottom: 16,
  },
  addReviewButtonText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  reviewsContainer: {
    marginTop: 20,
    gap: 12,
  },
  reviewCard: {
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  reviewerDetails: {
    flex: 1,
  },
  reviewerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#444',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reviewerInitial: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  reviewerName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  reviewerUsername: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  reviewDate: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  starIcon: {
    color: '#FFD700',
    fontSize: 16,
    marginRight: 4,
  },
  ratingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  reviewText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  reviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  reviewStats: {
    flexDirection: 'row',
    gap: 16,
  },
  reviewStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  readMoreButton: {
    alignSelf: 'flex-start',
  },
  readMoreText: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  viewAllReviewsButton: {
    backgroundColor: '#222',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    alignItems: 'center',
    marginTop: 8,
  },
  viewAllReviewsText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  reviewPreviewButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  reviewPreviewText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    marginTop: 4,
  },

  trailerContainer: {
    aspectRatio: 16 / 9,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#000',
  },
  trailerWebView: {
    flex: 1,
    borderRadius: 8,
    minHeight: 200,
    maxHeight: 240,
  },
  moreLikeThisGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  similarPosterContainer: {
    width: '48%',
    aspectRatio: 2/3,
    marginBottom: 12,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: '#333',
  },
  similarPoster: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 8,
    marginBottom: 8,
    padding: 0,
  },
  trailerPosterWrapper: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trailerPoster: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  playButtonOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  actionTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    marginBottom: 12,
  },
  actionTagButton: {
    flex: 1,
    minWidth: '22%',
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: '#222',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    paddingVertical: 10,
    paddingHorizontal: 6,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionTagButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
    fontFamily: 'monospace',
    marginTop: 4,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  socialProofText: {
    color: '#888',
    fontSize: 10,
    fontWeight: '400',
    fontFamily: 'monospace',
    marginTop: 2,
    textAlign: 'center',
  },
  ratingSection: {
    marginTop: 20,
    marginBottom: 12,
  },
  ratingSectionTitle: {
    color: '#888',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 16,
    fontFamily: 'monospace',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  ratingButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  ratingButtonContainer: {
    alignItems: 'center',
  },
  ratingButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: '#444',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  ratingButtonLabel: {
    color: '#888',
    fontSize: 11,
    fontWeight: '400',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  providerGroupLabel: {
    color: '#888',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  providerCard: {
    alignItems: 'center',
    marginRight: 8,
    width: 80,
  },
  providerLogo: {
    width: 60,
    height: 60,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  providerName: {
    color: '#fff',
    fontSize: 11,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  financialGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  financialCard: {
    flex: 1,
    backgroundColor: '#111',
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
    minWidth: 0,
  },
  financialLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  financialValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  // Awards & Recognition Styles
  awardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  awardCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#111',
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  awardIcon: {
    marginBottom: 4,
  },
  awardLabel: {
    color: '#888',
    fontSize: 10,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    marginBottom: 2,
    textAlign: 'center',
  },
  awardValue: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  // Technical Details Styles
  technicalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  technicalCard: {
    flex: 1,
    minWidth: '48%',
    backgroundColor: '#111',
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  technicalLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  technicalValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  // Leave a Review Styles
  reviewPromptCard: {
    backgroundColor: '#111',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 8,
  },
  reviewPromptContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewPromptText: {
    color: '#ccc',
    fontSize: 15,
    fontFamily: 'monospace',
    flex: 1,
    marginLeft: 12,
  },
  trendingLabel: {
    fontSize: 12,
    color: '#fff',
    marginBottom: 5,
    marginLeft: 2,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  socialProofContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  socialProofIcon: {
    width: 16,
    height: 16,
    marginRight: 6,
  },

  ratingIconContainer: {
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },

}); 

export default MovieDetailsScreen; 