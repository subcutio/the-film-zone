import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  ScrollView, 
  Dimensions, 
  FlatList,
  Alert,
  Modal,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary, Review, Movie as LibraryMovie } from '../context/LibraryContext';
import { ProfilePictureEditor } from '../components/ProfilePictureEditor';
import { useProfile } from '../context/ProfileContext';
import { useUserProfile } from '../context/UserProfileContext';
import { useFollow } from '../context/FollowContext';
import { Movie } from '../types';
import { getTopRatedMovies } from '../services/tmdbApi';
import { useNavigation } from '@react-navigation/native';
import { formatRuntime, runtimeToMinutes } from '../utils/runtimeUtils';
import { 
  isViewingOwnProfile, 
  getDisplayUser, 
  getUserDatabaseId, 
  logUserIdentification,
  fetchCompleteUserData
} from '../utils/userUtils';


interface ProfileScreenProps {
  onPressMovie?: (movie: any) => void;
  onOpenGenres?: () => void;
  onOpenDirectors?: () => void;
  onOpenDecades?: () => void;
  onOpenCompanions?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenFriendLeaderboard?: () => void;
  onOpenRatingDistribution?: () => void;
  onOpenWatchStats?: () => void;
  onOpenFollowersFollowing?: (tab: 'followers' | 'following') => void;
  onOpenSettings?: () => void;
  onBack?: () => void;
  showBackButton?: boolean;
  selectedUser?: any; // User data when viewing another user's profile
}

const { width } = Dimensions.get('window');

const ProfileScreen: React.FC<ProfileScreenProps> = ({ 
  onPressMovie,
  onOpenGenres,
  onOpenDirectors,
  onOpenDecades,
  onOpenCompanions,
  onOpenLeaderboard,
  onOpenFriendLeaderboard,
  onOpenRatingDistribution,
  onOpenWatchStats,
  onOpenFollowersFollowing,
  onOpenSettings,
  onBack,
  showBackButton = false,
  selectedUser
}) => {
  const [showAllWatchesModal, setShowAllWatchesModal] = useState(false);
  const [showAllSavesModal, setShowAllSavesModal] = useState(false);
  const [showProfilePictureEditor, setShowProfilePictureEditor] = useState(false);
    const { profilePictureUri, setProfilePictureUri } = useProfile();
  const { userProfile } = useUserProfile();
  const { followUser, unfollowUser, isFollowing, followingCount, followersCount, getOtherUserFollowersCount, otherUsersFollowers } = useFollow();
  
  const navigation = useNavigation();
  const { library, reviews, getUserLibrary, addReview } = useLibrary();
  

  

  

  

  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'stats'>('overview');
  const [showTopMoviesModal, setShowTopMoviesModal] = useState(false);
  const [showTopYearModal, setShowTopYearModal] = useState(false);
  const [selectedTopMovies, setSelectedTopMovies] = useState<'allTime' | 'thisYear'>('allTime');
  const [tmdbTopMovies, setTmdbTopMovies] = useState<Movie[]>([]);
  const [loadingTmdbMovies, setLoadingTmdbMovies] = useState(false);
  const [showOptionsModal, setShowOptionsModal] = useState(false);

  // Fetch TMDB top movies
  useEffect(() => {
    const fetchTmdbTopMovies = async () => {
      setLoadingTmdbMovies(true);
      try {
        const response = await getTopRatedMovies(1);
        if (response && response.movies) {
          setTmdbTopMovies(response.movies.slice(0, 5));
        }
      } catch (error) {
        console.error('Error fetching TMDB top movies:', error);
      } finally {
        setLoadingTmdbMovies(false);
      }
    };

    fetchTmdbTopMovies();
  }, []);

  // State for other user's library data
  const [otherUserLibrary, setOtherUserLibrary] = useState<{ watchedMovies: LibraryMovie[], savedMovies: LibraryMovie[], reviews: Review[] } | null>(null);
  const [otherUserLoading, setOtherUserLoading] = useState(false);
  
  // State for complete user data when viewing another user's profile
  const [completeUserData, setCompleteUserData] = useState<any>(null);
  const [completeUserLoading, setCompleteUserLoading] = useState(false);

  // Use utility functions for clear user identification
  const viewingOwnProfile = isViewingOwnProfile(selectedUser, userProfile);
  
  // Log user identification for debugging
  logUserIdentification('ProfileScreen', selectedUser, userProfile);
  
  // Use complete user data when viewing another user's profile
  const displayUser = viewingOwnProfile ? userProfile : (completeUserData || selectedUser || userProfile);
  
  // Debug follower counts
  if (selectedUser) {
    const userId = getUserDatabaseId(displayUser);
    console.log('🔍 Follower Count Debug:', {
      userId,
      otherUsersFollowers: otherUsersFollowers[userId || ''],
      displayUserFollowersCount: displayUser.followersCount,
      finalCount: otherUsersFollowers[userId || ''] || displayUser.followersCount || 0
    });
  }
  
  // Handle loading state
  if (!displayUser) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </View>
    );
  }

  // Fetch complete user data and library when viewing another user's profile
  useEffect(() => {
    const fetchOtherUserData = async () => {
      if (selectedUser && !viewingOwnProfile) {
        const userId = getUserDatabaseId(selectedUser);
        if (userId) {
          setOtherUserLoading(true);
          setCompleteUserLoading(true);
          try {
            // Fetch complete user data (including social links, bio, etc.)
            const completeData = await fetchCompleteUserData(userId);
            setCompleteUserData(completeData);
            
            // Fetch user's library data
            const userLibrary = await getUserLibrary(userId);
            setOtherUserLibrary(userLibrary);
          } catch (error) {
            console.error('Error fetching other user data:', error);
            setOtherUserLibrary({ watchedMovies: [], savedMovies: [], reviews: [] });
          } finally {
            setOtherUserLoading(false);
            setCompleteUserLoading(false);
          }
        }
      }
    };

    fetchOtherUserData();
  }, [selectedUser, viewingOwnProfile, getUserLibrary]);

  // Show loading state when fetching other user's data
  if (selectedUser && !viewingOwnProfile && otherUserLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{displayUser?.displayName || displayUser?.username}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </View>
    );
  }

  // Get watched movies - show library data for current user or when viewing own profile, sorted by most recently added
  const watchedMovies = (selectedUser && !viewingOwnProfile) 
    ? (otherUserLibrary?.watchedMovies || []).sort((a, b) => {
        // Use dateAdded for sorting, fallback to current date if missing
        const dateA = a.dateAdded ? new Date(a.dateAdded).getTime() : new Date().getTime();
        const dateB = b.dateAdded ? new Date(b.dateAdded).getTime() : new Date().getTime();
        return dateB - dateA;
      })
    : library.filter((movie: LibraryMovie) => movie.isWatched).sort((a, b) => {
        // Use dateAdded for sorting, fallback to current date if missing
        const dateA = a.dateAdded ? new Date(a.dateAdded).getTime() : new Date().getTime();
        const dateB = b.dateAdded ? new Date(b.dateAdded).getTime() : new Date().getTime();
        return dateB - dateA;
      });
  
  const savedMovies = (selectedUser && !viewingOwnProfile) 
    ? (otherUserLibrary?.savedMovies || []).sort((a, b) => {
        // Use dateAdded for sorting, fallback to current date if missing
        const dateA = a.dateAdded ? new Date(a.dateAdded).getTime() : new Date().getTime();
        const dateB = b.dateAdded ? new Date(b.dateAdded).getTime() : new Date().getTime();
        return dateB - dateA;
      })
    : library.filter((movie: LibraryMovie) => !movie.isWatched).sort((a, b) => {
        // Use dateAdded for sorting, fallback to current date if missing
        const dateA = a.dateAdded ? new Date(a.dateAdded).getTime() : new Date().getTime();
        const dateB = b.dateAdded ? new Date(b.dateAdded).getTime() : new Date().getTime();
        return dateB - dateA;
      });

    // Get reviews - show reviews for current user or when viewing own profile
  const reviewsToShow = (selectedUser && !viewingOwnProfile)
    ? (otherUserLibrary?.reviews || [])
    : reviews;



  // Calculate top movies of all time (loved movies)
  const topMoviesAllTime = watchedMovies
    .filter((movie: LibraryMovie) => movie.rating === 'loved')
    .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
    .slice(0, 10);

  // Calculate top movies of 2025 (loved movies from this year)
  const currentYear = new Date().getFullYear();
  const topMoviesThisYear = watchedMovies
    .filter((movie: LibraryMovie) => movie.rating === 'loved' && movie.year === currentYear)
    .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
    .slice(0, 10);

  // Get recent activity - show activity for current user or when viewing own profile
  const recentActivity = (selectedUser && !isViewingOwnProfile) ? [] : [
    ...watchedMovies.slice(0, 5).map(movie => ({
      type: 'watched' as const,
      movie,
      date: movie.dateAdded,
      action: 'watched'
    })),
    ...savedMovies.slice(0, 3).map(movie => ({
      type: 'saved' as const,
      movie,
      date: movie.dateAdded,
      action: 'saved'
    })),
    ...reviewsToShow.slice(0, 3).map(review => ({
      type: 'review' as const,
      review,
      date: review.dateAdded,
      action: 'reviewed'
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
   .slice(0, 8);

  // Calculate stats - show stats for current user or when viewing own profile
  const totalWatched = (selectedUser && !isViewingOwnProfile) ? 0 : watchedMovies?.length || 0;
  const totalSaved = (selectedUser && !isViewingOwnProfile) ? 0 : savedMovies?.length || 0;
  const totalReviews = reviewsToShow?.length || 0;
  const averageRating = (selectedUser && !isViewingOwnProfile) ? 0 : ((watchedMovies?.length || 0) > 0 
    ? watchedMovies.reduce((sum, movie) => {
        const ratingValue = movie.rating === 'loved' ? 3 : movie.rating === 'liked' ? 2 : 1;
        return sum + ratingValue;
      }, 0) / (watchedMovies?.length || 1)
    : 0);

  // Movies watched this month - show for current user or when viewing own profile
  const now = new Date();
  const thisMonthCount = (selectedUser && !isViewingOwnProfile) ? 0 : watchedMovies.filter(movie => {
    // Use the actual watch date from watchedDates array, fallback to dateAdded if no watch date
    let watchDate: Date;
    if (movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0]) {
      // Check if the date is "No Date" string
      if (movie.watchedDates[0] === 'No Date') {
        return false; // Don't count movies with "No Date" in this month's stats
      }
      watchDate = new Date(movie.watchedDates[0]);
    } else {
      watchDate = new Date(movie.dateAdded);
    }
    return watchDate.getFullYear() === now.getFullYear() && watchDate.getMonth() === now.getMonth();
  }).length;

  // Genre analysis - show for current user or when viewing own profile
  const genreCounts: { [key: string]: number } = {};
  if (!selectedUser || viewingOwnProfile) {
    watchedMovies?.forEach(movie => {
      if (movie.genre) {
        const genres = movie.genre.split(', ');
        genres.forEach(genre => {
          genreCounts[genre] = (genreCounts[genre] || 0) + 1;
        });
      }
    });
  }
  const topGenres = Object.entries(genreCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3);

  // Get recently reviewed movies - only for current user
  const recentlyReviewedMovies = (selectedUser && !viewingOwnProfile) ? [] : (reviewsToShow
    ?.slice(0, 5)
    .map(review => {
      const movie = watchedMovies?.find(m => m.id === review.movieId);
      return movie;
    })
    .filter(Boolean) || []);

  // Calculate interesting stats - only for current user
  const calculateInterestingStats = () => {
    if (selectedUser) {
      return {
        watchedThisWeek: 0,
        topGenre: 'None',
        mostActiveDay: 'None'
      };
    }
    
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    // Movies watched this week
    const watchedThisWeek = watchedMovies?.filter(movie => {
      // Use the actual watch date from watchedDates array, fallback to dateAdded if no watch date
      let watchDate: Date;
      if (movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0]) {
        // Check if the date is "No Date" string
        if (movie.watchedDates[0] === 'No Date') {
          return false; // Don't count movies with "No Date" in this week's stats
        }
        watchDate = new Date(movie.watchedDates[0]);
      } else {
        watchDate = new Date(movie.dateAdded);
      }
      return watchDate >= oneWeekAgo;
    }).length || 0;

    // Top genre
    const genreCounts: { [key: string]: number } = {};
    watchedMovies?.forEach(movie => {
      if (movie.genre) {
        genreCounts[movie.genre] = (genreCounts[movie.genre] || 0) + 1;
      }
    });
    const topGenre = Object.keys(genreCounts).length > 0 
      ? Object.keys(genreCounts).reduce((a, b) => genreCounts[a] > genreCounts[b] ? a : b)
      : 'None';

    // Most active day (day of week with most watches)
    const dayCounts = [0, 0, 0, 0, 0, 0, 0]; // Sun, Mon, Tue, Wed, Thu, Fri, Sat
    watchedMovies?.forEach(movie => {
      // Use the actual watch date from watchedDates array, fallback to dateAdded if no watch date
      let watchDate: Date;
      if (movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0]) {
        // Check if the date is "No Date" string
        if (movie.watchedDates[0] === 'No Date') {
          return; // Skip movies with "No Date" for day of week calculations
        }
        watchDate = new Date(movie.watchedDates[0]);
      } else {
        watchDate = new Date(movie.dateAdded);
      }
      dayCounts[watchDate.getDay()]++;
    });
    const mostActiveDayIndex = dayCounts.indexOf(Math.max(...dayCounts));
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const mostActiveDay = dayNames[mostActiveDayIndex];

    return {
      watchedThisWeek,
      topGenre,
      mostActiveDay
    };
  };

  const interestingStats = calculateInterestingStats();

  // Recent Activity logic for Block 1 - only for current user
  const mostRecentMovie = (selectedUser && !viewingOwnProfile) ? null : (watchedMovies && watchedMovies.length > 0
    ? watchedMovies.reduce((latest, movie) => {
        // Use the actual watch date from watchedDates array, fallback to dateAdded if no watch date
        let latestWatchDate: Date;
        let movieWatchDate: Date;
        
        if (latest.watchedDates && latest.watchedDates.length > 0 && latest.watchedDates[0] && latest.watchedDates[0] !== 'No Date') {
          latestWatchDate = new Date(latest.watchedDates[0]);
        } else {
          latestWatchDate = new Date(latest.dateAdded);
        }
        
        if (movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0] && movie.watchedDates[0] !== 'No Date') {
          movieWatchDate = new Date(movie.watchedDates[0]);
        } else {
          movieWatchDate = new Date(movie.dateAdded);
        }
        
        return movieWatchDate > latestWatchDate ? movie : latest;
      }, watchedMovies[0])
    : null);
  const getRecentActivityText = () => {
    if (!mostRecentMovie) return '--';
    // Use the actual watch date from watchedDates array, fallback to dateAdded if no watch date
    let date: Date;
    if (mostRecentMovie.watchedDates && mostRecentMovie.watchedDates.length > 0 && mostRecentMovie.watchedDates[0] && mostRecentMovie.watchedDates[0] !== 'No Date') {
      date = new Date(mostRecentMovie.watchedDates[0]);
    } else {
      date = new Date(mostRecentMovie.dateAdded);
    }
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  // Longest Streak logic for Block 2 - only for current user
  function getLongestStreak() {
    if (selectedUser || !watchedMovies || watchedMovies.length === 0) return 0;
    // Get all unique watched dates as YYYY-MM-DD
    const dates = Array.from(new Set(watchedMovies.map(m => {
      // Use the actual watch date from watchedDates array, fallback to dateAdded if no watch date
      let watchDate: Date;
      if (m.watchedDates && m.watchedDates.length > 0 && m.watchedDates[0] && m.watchedDates[0] !== 'No Date') {
        watchDate = new Date(m.watchedDates[0]);
      } else {
        watchDate = new Date(m.dateAdded);
      }
      return watchDate.toISOString().slice(0, 10);
    }))).sort();
    let longest = 1;
    let current = 1;
    for (let i = 1; i < dates.length; i++) {
      const prev = new Date(dates[i - 1]);
      const curr = new Date(dates[i]);
      const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
      if (diff === 1) {
        current++;
        if (current > longest) longest = current;
      } else {
        current = 1;
      }
    }
    return longest;
  }
  const longestStreak = getLongestStreak();

  // Top Genre logic for Block 3
  const topGenre = topGenres.length > 0 ? topGenres[0][0] : '--';

  // Top Year logic for Block 1 - only for current user
  const yearCounts: { [key: string]: number } = {};
  if (!selectedUser) {
    watchedMovies.forEach(movie => {
      const year = movie.year?.toString();
      if (year) yearCounts[year] = (yearCounts[year] || 0) + 1;
    });
  }
  const topYear = Object.entries(yearCounts).sort(([,a],[,b]) => b-a)[0]?.[0] || '--';

  const handleMoviePress = (movie: any) => {
    if (onPressMovie) {
      const convertedMovie: Movie = {
        id: movie.id,
        title: movie.title,
        year: parseInt(movie.year) || 0,
        poster: movie.poster,
        rating: movie.rating === 'loved' ? 3 : movie.rating === 'liked' ? 2 : movie.rating === 'disliked' ? 1 : 0,
        genre: movie.genre ? movie.genre.split(', ') : [],
        director: movie.director,
        runtime: movie.runtime || '',
      };
      onPressMovie(convertedMovie);
    }
  };

  const handleProfilePictureSelected = async (uri: string) => {
    try {
      await setProfilePictureUri(uri);
    } catch (error) {
      console.error('Error setting profile picture:', error);
    }
  };

  // Social media click handlers
  const handleSocialMediaClick = async (platform: 'twitter' | 'instagram', username: string) => {
    try {
      let url = '';
      if (platform === 'twitter') {
        url = `https://twitter.com/${username}`;
      } else if (platform === 'instagram') {
        url = `https://instagram.com/${username}`;
      }
      
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        // Fallback to web browser
        await Linking.openURL(url);
      }
    } catch (error) {
      console.error('Error opening social media:', error);
      Alert.alert('Error', 'Could not open social media app');
    }
  };

  const formatReviewDate = (dateString: string) => {
    const date = new Date(dateString);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const year = date.getFullYear().toString().slice(-2);
    return `${month}/${day}/${year}`;
  };

  const renderTopMoviesModal = () => (
    <Modal
      visible={showTopMoviesModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity 
            onPress={() => setShowTopMoviesModal(false)}
            style={styles.closeButton}
          >
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>
            {selectedTopMovies === 'allTime' ? 'Top Movies of All Time' : `Top Movies of ${currentYear}`}
          </Text>
        </View>
        
        <FlatList
          data={selectedTopMovies === 'allTime' ? topMoviesAllTime : topMoviesThisYear}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <TouchableOpacity 
              style={styles.modalMovieItem}
              onPress={() => handleMoviePress(item)}
            >
              <View style={styles.modalMovieRank}>
                <Text style={styles.modalMovieRankText}>{index + 1}</Text>
              </View>
              <Image 
                source={{ uri: item.poster }} 
                style={styles.modalMoviePoster}
                resizeMode="cover"
                onError={(error) => console.log('ProfileScreen Debug - Poster load error for', item.title, ':', error.nativeEvent.error)}
                onLoad={() => console.log('ProfileScreen Debug - Poster loaded successfully for', item.title, ':', item.poster)}
              />
              <View style={styles.modalMovieInfo}>
                <Text style={styles.modalMovieTitle}>{item.title}</Text>
                <Text style={styles.modalMovieYear}>{item.year}</Text>
                <Text style={styles.modalMovieDirector}>{item.director}</Text>
              </View>
              <Ionicons name="heart" size={20} color="#FF6B6B" />
            </TouchableOpacity>
          )}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </Modal>
  );

  const renderOptionsModal = () => (
    <Modal
      visible={showOptionsModal}
      animationType="slide"
      transparent={true}
    >
      <TouchableOpacity 
        style={styles.optionsModalOverlay}
        activeOpacity={1}
        onPress={() => setShowOptionsModal(false)}
      >
        <View style={styles.optionsModalContainer}>
          <TouchableOpacity 
            style={styles.optionsItem}
            onPress={() => {
              console.log('Restrict user:', selectedUser?.username);
              setShowOptionsModal(false);
            }}
          >
            <Ionicons name="shield-outline" size={20} color="#fff" />
            <Text style={styles.optionsText}>Restrict</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.optionsItem}
            onPress={() => {
              console.log('Block user:', selectedUser?.username);
              setShowOptionsModal(false);
            }}
          >
            <Ionicons name="ban-outline" size={20} color="#fff" />
            <Text style={styles.optionsText}>Block</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.optionsItem}
            onPress={() => {
              console.log('Report user:', selectedUser?.username);
              setShowOptionsModal(false);
            }}
          >
            <Ionicons name="flag-outline" size={20} color="#fff" />
            <Text style={styles.optionsText}>Report</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.optionsItem}
            onPress={() => {
              console.log('Share profile:', selectedUser?.username);
              setShowOptionsModal(false);
            }}
          >
            <Ionicons name="share-outline" size={20} color="#fff" />
            <Text style={styles.optionsText}>Share Profile</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.optionsItem}
            onPress={() => {
              console.log('QR Code for:', selectedUser?.username);
              setShowOptionsModal(false);
            }}
          >
            <Ionicons name="qr-code-outline" size={20} color="#fff" />
            <Text style={styles.optionsText}>QR Code</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.cancelButton}
            onPress={() => setShowOptionsModal(false)}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  const renderActivityItem = ({ item }: { item: any }) => {
    const getActivityIcon = () => {
      switch (item.type) {
        case 'watched':
          return { name: 'checkmark-circle', color: '#34C759' };
        case 'saved':
          return { name: 'bookmark', color: '#007AFF' };
        case 'review':
          return { name: 'create', color: '#FF9500' };
        default:
          return { name: 'ellipse', color: '#666' };
      }
    };

    const getActivityText = () => {
      switch (item.type) {
        case 'watched':
          return `Watched ${item.movie.title}`;
        case 'saved':
          return `Saved ${item.movie.title}`;
        case 'review':
          return `Reviewed ${item.review.movieTitle}`;
        default:
          return 'Activity';
      }
    };

    const formatTimeAgo = (dateString: string) => {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) return '1 day ago';
      if (diffDays < 7) return `${diffDays} days ago`;
      if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
      if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
      return `${Math.floor(diffDays / 365)} years ago`;
    };

    const icon = getActivityIcon();

    return (
      <View style={styles.activityItem}>
        <View style={styles.activityIconContainer}>
          <Ionicons name={icon.name as any} size={16} color={icon.color} />
        </View>
        <View style={styles.activityContent}>
          <Text style={styles.activityText}>{getActivityText()}</Text>
          <Text style={styles.activityTime}>{formatTimeAgo(item.date)}</Text>
        </View>
        {item.type === 'review' && item.review.rating && (
          <View style={styles.activityRating}>
            <Ionicons 
              name={item.review.rating === 'loved' ? 'heart' : item.review.rating === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
              size={14} 
              color={item.review.rating === 'loved' ? '#FF6B6B' : item.review.rating === 'liked' ? '#4ECDC4' : '#95A5A6'} 
            />
          </View>
        )}
      </View>
    );
  };

  const renderOverviewTab = () => {
    // Get 3 most recent watched movies
    const recentWatched = watchedMovies
      .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
      .slice(0, 3);

    // Get 3 most recent saved movies
    const recentSaved = savedMovies
      .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
      .slice(0, 3);



    return (
      <View style={styles.tabContent}>
        {/* Watched Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>WATCHED</Text>
        </View>
        <View style={styles.recentsList}>
          {recentWatched.map((movie, index) => (
              <TouchableOpacity 
                key={movie.id} 
              style={styles.overviewItem}
                onPress={() => handleMoviePress(movie)}
              >
                <Image 
                  source={{ uri: movie.poster }} 
                style={styles.moviePoster}
                  resizeMode="cover"
                />
              <View style={styles.movieInfo}>
                <Text style={styles.movieTitle}>{movie.title}</Text>
                <Text style={styles.movieYear}>
                  {(() => {
                    // Use the actual watch date from watchedDates array, show "No Date" if no watch date
                    if (movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0] && movie.watchedDates[0] !== 'No Date') {
                      const date = new Date(movie.watchedDates[0]);
                      const month = (date.getMonth() + 1).toString().padStart(2, '0');
                      const day = date.getDate().toString().padStart(2, '0');
                      const year = date.getFullYear().toString().slice(-2);
                      return `${month}/${day}/${year}`;
                    } else {
                      return 'No Date';
                    }
                  })()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#666" />
              </TouchableOpacity>
            ))}
          {recentWatched.length === 0 && (
            <Text style={styles.emptyText}>No movies watched yet</Text>
        )}
      </View>

        {/* Saved Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>SAVED</Text>
        </View>
        <View style={styles.recentsList}>
          {recentSaved.map((movie, index) => (
          <TouchableOpacity 
              key={movie.id} 
              style={styles.overviewItem}
              onPress={() => handleMoviePress(movie)}
            >
              <Image 
                source={{ uri: movie.poster }} 
                style={styles.moviePoster}
                resizeMode="cover"
              />
              <View style={styles.movieInfo}>
                <Text style={styles.movieTitle}>{movie.title}</Text>
                <Text style={styles.movieYear}>
                  {(() => {
                    // Use the actual save date from dateAdded
                    if (movie.dateAdded) {
                      const date = new Date(movie.dateAdded);
                      const month = (date.getMonth() + 1).toString().padStart(2, '0');
                      const day = date.getDate().toString().padStart(2, '0');
                      const year = date.getFullYear().toString().slice(-2);
                      return `${month}/${day}/${year}`;
                    } else {
                      return 'No Date';
                    }
                  })()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#666" />
          </TouchableOpacity>
          ))}
          {recentSaved.length === 0 && (
            <Text style={styles.emptyText}>No movies saved yet</Text>
          )}
        </View>


      </View>
    );
  };

  const renderActivityTab = () => {
    return (
      <View style={styles.tabContent}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>TOP-TEN</Text>
        </View>
      </View>
    );
  };

  const renderStatsTab = () => {
    // Calculate stats data
    const watchedMovies = library.filter(m => m.isWatched)
      .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());
    const totalMinutesWatched = watchedMovies.reduce((total, movie) => {
      if (!movie.runtime) return total;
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
      console.log(`ProfileScreen Debug - Movie: ${movie.title}, Runtime: ${movie.runtime}, Minutes: ${minutes}, Watch Count: ${watchCount}`);
      return total + (minutes * watchCount);
    }, 0);
    const totalHours = totalMinutesWatched / 60;
    
    console.log(`ProfileScreen Debug - Final total hours: ${totalHours.toFixed(1)}`);

    // Calculate movies watched this week
    const moviesThisWeek = watchedMovies.filter(movie => {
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
      const diffTime = Math.abs(now.getTime() - watchDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    }).length;

    // Calculate movies watched this month
    const moviesThisMonth = watchedMovies.filter(movie => {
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
      return watchDate.getFullYear() === now.getFullYear() && watchDate.getMonth() === now.getMonth();
    }).length;

    // Calculate movies watched this year
    const moviesThisYear = watchedMovies.filter(movie => {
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
      return watchDate.getFullYear() === now.getFullYear();
    }).length;

    // Calculate top genre
    const genreCounts: { [key: string]: number } = {};
    watchedMovies.forEach(movie => {
      if (movie.genre) {
        const genres = movie.genre.split(', ');
        genres.forEach(genre => {
          const genreName = genre.trim();
          genreCounts[genreName] = (genreCounts[genreName] || 0) + 1;
        });
      }
    });
    const topGenres = Object.entries(genreCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 1);
    const topGenre = topGenres.length > 0 ? topGenres[0][0] : 'None';

    // Calculate watch streak
    const calculateStreak = () => {
      if (watchedMovies.length === 0) return 0;

      // Convert to Date objects and sort
      const dates = watchedMovies
        .map(movie => {
          const d = new Date(movie.dateAdded);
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

    return (
      <View style={styles.tabContent}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Stats</Text>
        </View>
        <View style={styles.overviewCards}>
          <View style={styles.statCard}>
            <Ionicons name="trophy-outline" size={20} color="#fff" />
            <Text style={styles.statNumber}>{userRank}</Text>
            <Text style={styles.statLabel}>Rank</Text>
        </View>
          <View style={styles.statCard}>
            <Ionicons name="film-outline" size={20} color="#fff" />
            <Text style={styles.statNumber}>{watchedMovies.length} {watchedMovies.length === 1 ? 'MOVIE' : 'MOVIES'}</Text>
            <Text style={styles.statLabel}>Movies Watched</Text>
      </View>
          <View style={styles.statCard}>
            <Ionicons name="time-outline" size={20} color="#fff" />
            <Text style={styles.statNumber}>{(totalHours / 60).toFixed(1)}</Text>
            <Text style={styles.statLabel}>Hours Watched</Text>
          </View>
        </View>

    </View>
  );
  };

  // Leaderboard rank logic (mock, matches LeaderboardScreen)
  const leaderboardData = [
    { id: '1', username: 'MovieMaster', movieCount: 847, rank: 1 },
    { id: '2', username: 'CinemaLover', movieCount: 723, rank: 2 },
    { id: '3', username: 'FilmBuff', movieCount: 689, rank: 3 },
    { id: '4', username: 'ScreenTime', movieCount: 542, rank: 4 },
    { id: '5', username: 'ReelLife', movieCount: 498, rank: 5 },
    { id: '6', username: 'Cinephile', movieCount: 456, rank: 6 },
    { id: '7', username: 'MovieGoer', movieCount: 423, rank: 7 },
    { id: '8', username: 'FilmFanatic', movieCount: 398, rank: 8 },
    { id: '9', username: 'CinemaCritic', movieCount: 367, rank: 9 },
    { id: '10', username: 'ReelReviewer', movieCount: 345, rank: 10 },
    { id: '11', username: 'cinemafan', movieCount: 445, rank: 11 },
    { id: '12', username: 'filmwatcher', movieCount: 423, rank: 12 },
    { id: '13', username: 'moviecollector', movieCount: 398, rank: 13 },
    { id: '14', username: 'cinemareviewer', movieCount: 376, rank: 14 },
    { id: '15', username: 'filmlover', movieCount: 354, rank: 15 },
    { id: '16', username: 'movieenthusiast', movieCount: 332, rank: 16 },
    { id: '17', username: 'cinemacritic2', movieCount: 298, rank: 17 },
    { id: '18', username: 'filmfan', movieCount: 276, rank: 18 },
    { id: '19', username: 'moviewatcher2', movieCount: 254, rank: 19 },
    { id: '20', username: 'cinemalover2', movieCount: 234, rank: 20 },
    { id: '44', username: 'christiandwarica', movieCount: 187, rank: 44 },
  ];
  const profileUsername = displayUser.username.replace(/^@/, '');
  const userRankObj = leaderboardData.find(u => u.username.toLowerCase() === profileUsername.toLowerCase());
  const userRank = userRankObj ? `#${userRankObj.rank}` : 'N/A';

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



  // Calculate total hours watched (same logic as LibraryScreen)
  const totalMinutesWatched = watchedMovies.reduce((total, movie) => {
    if (!movie.runtime) return total;
    let minutes = 0;
    if (typeof movie.runtime === 'number') {
      minutes = movie.runtime;
    } else if (typeof movie.runtime === 'string') {
      // Handles '1h 55m', '2h', '120min', '90m', '115', etc.
      const runtimeStr = movie.runtime.toLowerCase();
      const hoursMatch = runtimeStr.match(/(\d+)\s*h/);
      const minsMatch = runtimeStr.match(/(\d+)\s*m/);
      if (hoursMatch || minsMatch) {
        const hours = hoursMatch ? parseInt(hoursMatch[1]) : 0;
        const mins = minsMatch ? parseInt(minsMatch[1]) : 0;
        minutes = hours * 60 + mins;
      } else {
        // fallback: just digits
        const numMatch = runtimeStr.match(/(\d+)/);
        minutes = numMatch ? parseInt(numMatch[1]) : 0;
      }
    }
    // Always count at least once, even if no date is selected
    const watchCount = Array.isArray(movie.watchedDates) && movie.watchedDates.length > 0 ? movie.watchedDates.length : 1;
    return total + (minutes * watchCount);
  }, 0);
  const totalHours = totalMinutesWatched / 60;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {showBackButton && (
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => {
              console.log('ProfileScreen back button pressed');
              if (onBack) {
                onBack();
              }
            }}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>{displayUser.username}</Text>
        {(selectedUser && !viewingOwnProfile) ? (
          <TouchableOpacity 
            style={styles.settingsButton} 
            onPress={() => setShowOptionsModal(true)}
          >
            <Ionicons name="ellipsis-horizontal" size={24} color="#fff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.settingsButton} 
            onPress={onOpenSettings}
          >
            <Ionicons name="settings-outline" size={24} color="#fff" />
          </TouchableOpacity>
        )}
      </View>
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={[styles.section, { paddingTop: 24 }]}>
        <View style={styles.profileHeader}>
          {/* Profile Picture */}
          <TouchableOpacity 
            style={styles.profilePictureContainer}
            onPress={() => (!selectedUser || viewingOwnProfile) && setShowProfilePictureEditor(true)}
            disabled={!!(selectedUser && !viewingOwnProfile)}
          >
            {(selectedUser ? (selectedUser.avatar || selectedUser.profilePicture) : profilePictureUri) ? (
              <View style={styles.profilePictureWrapper}>
                <Image 
                  source={{ uri: selectedUser ? (selectedUser.avatar || selectedUser.profilePicture) : profilePictureUri }} 
                  style={styles.profilePicture}
                  resizeMode="cover"
                />

                {(!selectedUser || viewingOwnProfile) && (
                  <View style={styles.editIconOverlay}>
                    <Ionicons name="add" size={16} color="#fff" />
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.profilePictureWrapper}>
                <View style={styles.profilePicture}>
                  <Ionicons name="person" size={40} color="#888" />
                </View>
                {(!selectedUser || viewingOwnProfile) && (
                  <View style={styles.editIconOverlay}>
                    <Ionicons name="add" size={16} color="#fff" />
                  </View>
                )}
              </View>
            )}
          </TouchableOpacity>
          

        </View>
        
                <View style={styles.profileInfo}>
          <View style={styles.nameRow}>
                            <Text style={styles.displayName}>{displayUser.displayName}</Text>
            <View style={styles.cinephileBadge}>
              <Text style={styles.cinephileStatus}>{formatHours(totalMinutesWatched)}</Text>
            </View>
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>{watchedMovies.length} {watchedMovies.length === 1 ? 'MOVIE' : 'MOVIES'}</Text>
            </View>
          </View>
                          <Text style={styles.username}>@{displayUser.username.replace(/^@/, '')}</Text>
          
          {/* Follow Button and Stats */}
          <View style={styles.followStatsRow}>
            {!selectedUser || (selectedUser && userProfile && selectedUser.username === userProfile.username) ? (
              <TouchableOpacity 
                style={styles.followButton}
                onPress={() => {
                  (navigation as any).navigate('EditProfile');
                }}
              >
                <Text style={styles.followButtonText}>EDIT PROFILE</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity 
                style={[
                  styles.followButton,
                  isFollowing(selectedUser.id) && styles.followingButton
                ]}
                onPress={() => {
                  if (isFollowing(selectedUser.id)) {
                    unfollowUser(selectedUser.id, selectedUser.username);
                  } else {
                    followUser(selectedUser.id, selectedUser.username);
                  }
                }}
              >
                <Text style={[
                  styles.followButtonText,
                  isFollowing(selectedUser.id) && styles.followingButtonText
                ]}>
                  {isFollowing(selectedUser.id) ? 'FOLLOWING' : 'FOLLOW'}
                </Text>
              </TouchableOpacity>
            )}
            <View style={styles.statsContainer}>
              <TouchableOpacity 
                style={styles.statItem}
                onPress={() => onOpenFollowersFollowing?.('followers')}
              >
                <Text style={styles.statNumber}>
                  {viewingOwnProfile ? followersCount : (otherUsersFollowers[getUserDatabaseId(displayUser) || ''] !== undefined ? otherUsersFollowers[getUserDatabaseId(displayUser) || ''] : (displayUser.followersCount || 0))}
                </Text>
                <Text style={styles.statLabel}>Followers</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.statItem}
                onPress={() => onOpenFollowersFollowing?.('following')}
              >
                <Text style={styles.statNumber}>
                  {viewingOwnProfile ? followingCount : (displayUser.followingCount || 0)}
                </Text>
                <Text style={styles.statLabel}>Following</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          {displayUser.bio ? (
            <Text style={styles.bio}>{displayUser.bio}</Text>
          ) : (
            // Only show "No bio yet" message for current user's own profile
            !selectedUser && (
              <Text style={[styles.bio, { color: '#666', fontStyle: 'italic' }]}>
                No bio yet. Tap "Edit Profile" to add one.
              </Text>
            )
          )}
          
          {/* Location and Social Icons - Only show if they have content */}
          {(displayUser.location || displayUser.twitter || displayUser.instagram) && (
            <View style={styles.locationSocialRow}>
              {displayUser.location && (
                <View style={styles.profileDetail}>
                  <Ionicons name="location" size={16} color="#888" />
                  <Text style={styles.profileDetailText}>{displayUser.location}</Text>
                </View>
              )}
              {(displayUser.twitter || displayUser.instagram) && (
                <View style={styles.socialLinks}>
                  {displayUser.twitter && (
                    <TouchableOpacity 
                      style={styles.socialIcon}
                      onPress={() => handleSocialMediaClick('twitter', displayUser.twitter!)}
                    >
                      <Ionicons name="logo-twitter" size={16} color="#fff" />
                    </TouchableOpacity>
                  )}
                  {displayUser.instagram && (
                    <TouchableOpacity 
                      style={styles.socialIcon}
                      onPress={() => handleSocialMediaClick('instagram', displayUser.instagram!)}
                    >
                      <Ionicons name="logo-instagram" size={16} color="#fff" />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          )}
          
          

          {/* Activity Sections - Only show if there's content */}
          {watchedMovies.length > 0 || savedMovies.length > 0 || reviewsToShow.length > 0 ? (
            <>
              {/* Recent Watches Section */}
              {watchedMovies.length > 0 && (
                <View style={styles.activitySection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>RECENT WATCHES</Text>
                    {watchedMovies.length > 4 && (
                      <TouchableOpacity 
                        onPress={() => {
                          (navigation as any).navigate('ProfileLibrary', { 
                            initialTab: 'Watched',
                            targetUser: selectedUser || userProfile
                          });
                        }}
                        style={styles.seeAllButton}
                      >
                        <Text style={styles.seeAllText}>See all</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={styles.watchedMoviesGrid}>
                    {watchedMovies.slice(0, 4).map((movie, index) => (
                      <TouchableOpacity 
                        key={movie.id} 
                        style={[
                          styles.movieItem,
                          index === 3 && { marginRight: 0 }
                        ]}
                        onPress={() => onPressMovie?.(movie)}
                      >
                        <Image 
                          source={{ uri: movie.poster }}
                          style={styles.gridPoster}
                        />
                        
                        {/* Rating icons for watched movies */}
                        <View style={styles.gridTopIcons}>
                          {/* Rating icon - only show if different from recommendation */}
                          {movie.rating && movie.rating !== movie.wouldRecommend && (
                            <View style={styles.ratingIconContainer}>
                              <Ionicons 
                                name={movie.rating === 'loved' ? 'heart' : movie.rating === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
                                size={14} 
                                color="#fff" 
                              />
                            </View>
                          )}
                          
                          {/* Recommendation icon - show if exists */}
                          {movie.wouldRecommend && (
                            <View style={styles.ratingIconContainer}>
                              <Ionicons 
                                name={movie.wouldRecommend === 'loved' ? 'heart' : movie.wouldRecommend === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
                                size={14} 
                                color="#fff" 
                              />
                            </View>
                          )}
                          
                          {/* Tagged friend icon */}
                          {movie.taggedFriend && (
                            <View style={styles.ratingIconContainer}>
                              <Ionicons name="at" size={14} color="#fff" />
                            </View>
                          )}
                        </View>
                        
                        <View style={styles.gridInfo}>
                          <Text style={styles.gridDateText} numberOfLines={1} ellipsizeMode="tail">
                            {movie.title}
                          </Text>
                          <Text style={styles.gridYearText}>
                            {movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0]
                              ? (() => {
                                  // Check if the date is "No Date" string
                                  if (movie.watchedDates[0] === 'No Date') {
                                    return 'No Date';
                                  }
                                  const d = new Date(String(movie.watchedDates[0]));
                                  const mm = String(d.getMonth() + 1).padStart(2, '0');
                                  const dd = String(d.getDate()).padStart(2, '0');
                                  const yy = String(d.getFullYear()).slice(-2);
                                  return `${mm}/${dd}/${yy}`;
                                })()
                              : 'No Date'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
              
              {/* Recent Saves Section */}
              {savedMovies.length > 0 && (
                <View style={styles.activitySection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>RECENT SAVES</Text>
                    {savedMovies.length > 4 && (
                      <TouchableOpacity 
                        onPress={() => {
                          (navigation as any).navigate('ProfileLibrary', { 
                            initialTab: 'Saved',
                            targetUser: selectedUser || userProfile
                          });
                        }}
                        style={styles.seeAllButton}
                      >
                        <Text style={styles.seeAllText}>See all</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={styles.watchedMoviesGrid}>
                    {savedMovies.slice(0, 4).map((movie, index) => (
                      <TouchableOpacity 
                        key={movie.id} 
                        style={[
                          styles.movieItem,
                          index === 3 && { marginRight: 0 }
                        ]}
                        onPress={() => onPressMovie?.(movie)}
                      >
                        <Image 
                          source={{ uri: movie.poster }}
                          style={styles.gridPoster}
                        />
                        
                        {/* Rating and recommendation icons for saved movies */}
                        <View style={styles.gridTopIcons}>
                          {/* Bookmark icon for saved movies */}
                          <View style={styles.ratingIconContainer}>
                            <Ionicons name="bookmark" size={14} color="#fff" />
                          </View>
                          
                          {/* Rating icon - only show if different from recommendation */}
                          {movie.rating && movie.rating !== movie.wouldRecommend && (
                            <View style={styles.ratingIconContainer}>
                              <Ionicons 
                                name={movie.rating === 'loved' ? 'heart' : movie.rating === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
                                size={14} 
                                color="#fff" 
                              />
                            </View>
                          )}
                          
                          {/* Recommendation icon - show if exists */}
                          {movie.wouldRecommend && (
                            <View style={styles.ratingIconContainer}>
                              <Ionicons 
                                name={movie.wouldRecommend === 'loved' ? 'heart' : movie.wouldRecommend === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
                                size={14} 
                                color="#fff" 
                              />
                            </View>
                          )}
                          
                          {/* Tagged friend icon */}
                          {movie.taggedFriend && (
                            <View style={styles.ratingIconContainer}>
                              <Ionicons name="at" size={14} color="#fff" />
                            </View>
                          )}
                        </View>
                        
                        <View style={styles.gridInfo}>
                          <Text style={styles.gridDateText} numberOfLines={1} ellipsizeMode="tail">
                            {movie.title}
                          </Text>
                          <Text style={styles.gridYearText}>
                            {movie.dateAdded
                              ? (() => {
                                  const d = new Date(String(movie.dateAdded));
                                  const mm = String(d.getMonth() + 1).padStart(2, '0');
                                  const dd = String(d.getDate()).padStart(2, '0');
                                  const yy = String(d.getFullYear()).slice(-2);
                                  return `${mm}/${dd}/${yy}`;
                                })()
                              : 'No Date'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Recent Reviews Section */}

              {reviewsToShow.length > 0 && (
                <View style={styles.activitySection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>RECENT REVIEWS</Text>
                    {reviewsToShow.length > 4 && (
                      <TouchableOpacity 
                        onPress={() => {
                          (navigation as any).navigate('ProfileLibrary', { 
                            initialTab: 'Reviews',
                            targetUser: selectedUser || userProfile
                          });
                        }}
                        style={styles.seeAllButton}
                      >
                        <Text style={styles.seeAllText}>See all</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={styles.reviewsContainer}>
                    {reviewsToShow.slice(0, 4).map((review, index) => {
                      // Use review data directly instead of trying to find movie in library
                      
                      const formatReviewDate = (dateString: string) => {
                        const date = new Date(dateString);
                        const month = (date.getMonth() + 1).toString().padStart(2, '0');
                        const day = date.getDate().toString().padStart(2, '0');
                        const year = date.getFullYear().toString().slice(-2);
                        return `${month}/${day}/${year}`;
                      };
                      
                                              return (
                          <View key={review.id} style={styles.reviewItem}>
                            <View style={styles.reviewHeader}>
                              <Image
                                source={{ uri: review.moviePoster }}
                                style={styles.reviewPoster}
                                resizeMode="cover"
                              />
                              <View style={styles.reviewInfo}>
                                <Text style={styles.reviewMovieTitle}>{review.movieTitle} <Text style={styles.reviewMovieYear}>({review.movieYear || 'Unknown'})</Text></Text>
                                <Text style={styles.reviewMovieDirector}>Dir. {review.movieDirector || 'Unknown'}</Text>
                                <Text style={styles.reviewDate}>{formatReviewDate(review.dateAdded)}</Text>
                              </View>
                            </View>
                          {review.reviewText && (
                            <Text style={styles.reviewText} numberOfLines={3}>
                              {review.reviewText}
                            </Text>
                          )}
                          {index < Math.min(reviewsToShow.length, 4) - 1 && <View style={styles.reviewDivider} />}
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}
            </>
          ) : null}

          </View>
        </View>










      </ScrollView>

      {renderTopMoviesModal()}
      {renderOptionsModal()}
      
      {/* All Watches Modal */}
      <Modal
        visible={showAllWatchesModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAllWatchesModal(false)}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>All Watched Movies</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView style={styles.modalContent}>
            {watchedMovies.map((movie, index) => (
              <TouchableOpacity 
                key={movie.id} 
                style={styles.modalMovieItem}
                onPress={() => {
                  onPressMovie?.(movie);
                  setShowAllWatchesModal(false);
                }}
              >
                <Image 
                  source={{ uri: movie.poster }}
                  style={styles.modalMoviePoster}
                />
                <View style={styles.modalMovieInfo}>
                  <Text style={styles.modalMovieTitle} numberOfLines={2}>
                    {movie.title}
                  </Text>
                  <Text style={styles.modalMovieDate}>
                    {movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0]
                      ? (() => {
                          // Check if the date is "No Date" string
                          if (movie.watchedDates[0] === 'No Date') {
                            return 'No Date';
                          }
                          const d = new Date(String(movie.watchedDates[0]));
                          const mm = String(d.getMonth() + 1).padStart(2, '0');
                          const dd = String(d.getDate()).padStart(2, '0');
                          const yy = String(d.getFullYear()).slice(-2);
                          return `${mm}/${dd}/${yy}`;
                        })()
                      : 'No Date'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* All Saves Modal */}
      <Modal
        visible={showAllSavesModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAllSavesModal(false)}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>All Saved Movies</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView style={styles.modalContent}>
            {savedMovies.map((movie, index) => (
              <TouchableOpacity 
                key={movie.id} 
                style={styles.modalMovieItem}
                onPress={() => {
                  onPressMovie?.(movie);
                  setShowAllSavesModal(false);
                }}
              >
                <Image 
                  source={{ uri: movie.poster }}
                  style={styles.modalMoviePoster}
                />
                <View style={styles.modalMovieInfo}>
                  <Text style={styles.modalMovieTitle} numberOfLines={2}>
                    {movie.title}
                  </Text>
                  <Text style={styles.modalMovieDate}>
                    {movie.dateAdded
                      ? (() => {
                          const d = new Date(String(movie.dateAdded));
                          const mm = String(d.getMonth() + 1).padStart(2, '0');
                          const dd = String(d.getDate()).padStart(2, '0');
                          const yy = String(d.getFullYear()).slice(-2);
                          return `${mm}/${dd}/${yy}`;
                        })()
                      : 'No Date'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>



      {/* Profile Library Screen */}

      {/* Profile Picture Editor */}
      <ProfilePictureEditor
        currentImageUri={profilePictureUri}
        onImageSelected={handleProfilePictureSelected}
        onClose={() => setShowProfilePictureEditor(false)}
        visible={showProfilePictureEditor}
      />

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
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    fontFamily: 'monospace',
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  scrollView: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    width: '100%',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    justifyContent: 'space-between',
  },
  topRightArea: {
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
  profilePictureContainer: {
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  profilePictureWrapper: {
    position: 'relative',
  },
  profilePicture: {
    width: 85,
    height: 85,
    borderRadius: 8,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#666',
  },
  editIconOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#000',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginRight: 16,
    backgroundColor: '#90EE90',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  followStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 16,
    gap: 16,
  },
  followButtonContainer: {
    alignItems: 'stretch',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 32,
  },
  followButton: {
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#666',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 90,
  },
  followButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  followingButton: {
    backgroundColor: 'transparent',
    borderColor: '#666',
  },
  followingButtonText: {
    color: '#fff',
  },
  displayName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  medalIcon: {
    marginLeft: 8,
  },
  cinephileBadge: {
    backgroundColor: 'transparent',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#666',
    marginLeft: 8,
  },
  cinephileStatus: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  username: {
    color: '#888',
    fontSize: 14,
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  bio: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  profileDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  profileDetailText: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
    marginLeft: 6,
  },
  locationFollowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  websiteSocialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  socialLinks: {
    flexDirection: 'row',
  },
  socialLink: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  socialIcon: {
    marginRight: 12,
    alignSelf: 'center',
  },
  bigStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 24,
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  bigStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  bigStatNumber: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  bigStatLabel: {
    color: '#666',
    fontSize: 11,
    fontWeight: '500',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  activitySection: {
    marginTop: 24,
    width: '100%',
  },
  watchedMoviesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  movieItem: {
    width: (width - 16 * 2 - 8 * 3) / 4,
    marginRight: 8,
    marginBottom: 12,
  },
  gridPoster: {
    width: '100%',
    height: ((width - 16 * 2 - 8 * 3) / 4) * 1.5,
    borderRadius: 8,
    resizeMode: 'cover',
    borderWidth: 2,
    borderColor: '#333',
    alignSelf: 'flex-start',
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
  gridYearText: {
    color: '#888',
    fontSize: 11,
    fontWeight: '400',
  },
  reviewsContainer: {
    marginTop: 12,
    width: '100%',
  },
  reviewsCard: {
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  reviewCard: {
    backgroundColor: '#111',
    borderRadius: 0,
    padding: 0,
    marginBottom: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    width: '100%',
  },



  moviesInCommonContainer: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 20,
    marginTop: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
  },
  movieInCommonItem: {
    marginLeft: 4,
  },
  movieInCommonPoster: {
    width: 45,
    height: 68,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  matchText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  percentageNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  percentageLabel: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  moviesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  movieOverlay: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 8,
    padding: 2,
  },

  locationSocialRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    marginTop: 8,
    gap: 16,
  },
  mutualFriendsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
    gap: 8,
    paddingLeft: 0,
  },
  mutualFriendsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  followButtonWrapper: {
    marginLeft: 'auto',
  },
  statusRankContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 'auto',
  },
  rankBadge: {
    backgroundColor: 'transparent',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#666',
  },
  mutualFriendsText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  verifiedBadge: {
    marginLeft: 4,
  },
  statusBadge: {
    backgroundColor: 'transparent',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#1DA1F2',
  },
  statusText: {
    color: '#1DA1F2',
    fontSize: 10,
    fontFamily: 'monospace',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  overviewCards: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
    gap: 8,
  },
  actionTagButton: {
    flex: 1,
    minWidth: '22%',
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: 'transparent',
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
  statNumber: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  statLabel: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  editProfileButton: {
    backgroundColor: '#111',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  editProfileButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#333',
  },
  tabActive: {
    backgroundColor: '#333',
    borderColor: '#666',
  },
  tabText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
    fontFamily: 'monospace',
  },
  tabTextActive: {
    color: '#fff',
  },
  tabContent: {
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    color: '#888',
    fontSize: 14,
    fontWeight: '400',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  seeAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  seeAllText: {
    color: '#666',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  modalMovieItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  modalMoviePoster: {
    width: 60,
    height: 90,
    borderRadius: 8,
    marginRight: 12,
  },
  modalMovieInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  modalMovieTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  modalMovieDate: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
  },

  profileStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  favoriteFilmsContainer: {
    paddingHorizontal: 20,
  },
  favoriteFilmItem: {
    marginRight: 12,
    position: 'relative',
  },
  favoriteFilmPoster: {
    width: 80,
    height: 120,
    borderRadius: 8,
  },
  favoriteFilmOverlay: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  favoriteFilmRank: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  topMoviesContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  topMoviesCard: {
    flex: 1,
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  topMoviesCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  topMoviesCardTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
    fontFamily: 'monospace',
  },
  topMoviesCardCount: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  topMoviesCardSubtitle: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  genresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreItem: {
    backgroundColor: '#111',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  genreName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  genreCount: {
    color: '#888',
    fontSize: 10,
    fontFamily: 'monospace',
  },
  quickStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  quickStatItem: {
    alignItems: 'center',
  },
  quickStatValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 4,
    fontFamily: 'monospace',
  },
  quickStatLabel: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  activityIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#111',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  activityTime: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  activityRating: {
    marginLeft: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    color: '#666',
    fontSize: 13,
    fontWeight: '400',
    marginTop: 2,
    fontFamily: 'monospace',
  },
  emptyStateSubtext: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 20,
    fontFamily: 'monospace',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    backgroundColor: '#000',
    borderRadius: 6,
    padding: 8,
    alignItems: 'center',
    flex: 1,
    minWidth: '30%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  statCardTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  statCardSubtitle: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  closeButton: {
    marginRight: 16,
  },
  modalMovieRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#111',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  modalMovieRankText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  modalMovieYear: {
    color: '#888',
    fontSize: 14,
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  modalMovieDirector: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  recentsList: {
    marginTop: 8,
    marginBottom: 32,
    gap: 16,
  },
  overviewItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  moviePoster: {
    width: 32,
    height: 48,
    borderRadius: 4,
    marginLeft: 16,
    marginRight: 12,
  },
  movieInfo: {
    flex: 1,
    paddingRight: 8,
  },
  movieTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 3,
    fontFamily: 'monospace',
  },
  movieYear: {
    color: '#888',
    fontSize: 13,
    lineHeight: 16,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 40,
    fontFamily: 'monospace',
  },
  rankText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  reviewItem: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    width: '100%',
  },
  reviewHeader: {
    flexDirection: 'row',
    marginBottom: 8,
    width: '100%',
  },
  reviewPoster: {
    width: 75,
    height: 113,
    borderRadius: 8,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  reviewInfo: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingLeft: 16,
    paddingTop: 4,
  },
  reviewMovieTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 3,
    fontFamily: 'monospace',
  },
  reviewMovieYear: {
    color: '#888',
    fontWeight: 'normal',
  },
  reviewMovieDirector: {
    color: '#888',
    fontSize: 14,
    marginBottom: 3,
    fontFamily: 'monospace',
  },
  reviewDate: {
    color: '#666',
    fontSize: 13,
    fontFamily: 'monospace',
  },
  reviewText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 19,
    fontFamily: 'monospace',
    fontStyle: 'italic',
    marginTop: 8,
    paddingRight: 16,
  },
  reviewDivider: {
    height: 1,
    backgroundColor: '#222',
    marginTop: 16,
    marginHorizontal: 16,
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 120,
    minHeight: 400,
  },
  emptyStateTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
    marginTop: 8,
    marginBottom: 4,
  },
  emptyStateSubtitle: {
    color: '#ccc',
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  emptyActivityContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyActivityText: {
    color: '#666',
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyActivitySubtext: {
    color: '#555',
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 16,
  },
  // Options Modal Styles
  optionsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  optionsModalContainer: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  optionsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: '#333',
  },
  optionsText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 12,
    fontFamily: 'monospace',
  },
  cancelButton: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#ccc',
    fontSize: 16,
    fontFamily: 'monospace',
  },

});

export default ProfileScreen; 