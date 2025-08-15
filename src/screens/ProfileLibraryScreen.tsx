import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  FlatList,
  Modal,
  TextInput,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useLibrary, Movie, Review } from '../context/LibraryContext';
import { useUserProfile } from '../context/UserProfileContext';

interface ProfileLibraryScreenProps {
  route: {
    params: {
      initialTab: string;
      targetUser?: any;
    };
  };
  navigation: any;
}

const ProfileLibraryScreen: React.FC<ProfileLibraryScreenProps> = ({
  route,
  navigation
}) => {
  const { initialTab, targetUser } = route.params;
  const { library, reviews, removeFromLibrary, getUserLibrary } = useLibrary();
  const { userProfile } = useUserProfile();
  
  // Debug reviews in ProfileLibraryScreen
  console.log('ProfileLibraryScreen - Reviews loaded:', reviews);
  console.log('ProfileLibraryScreen - Reviews count:', reviews?.length);
  console.log('ProfileLibraryScreen - Target user:', targetUser);
  console.log('ProfileLibraryScreen - Target user UID:', targetUser?.uid);
  console.log('ProfileLibraryScreen - Target user ID:', targetUser?.id);
  console.log('ProfileLibraryScreen - Current library count:', library.length);

  // Fetch target user's library data if viewing another user's profile
  useEffect(() => {
    const fetchTargetUserLibrary = async () => {
      if (targetUser && (targetUser.uid || targetUser.id)) {
        setTargetUserLoading(true);
        try {
          const userId = targetUser.uid || targetUser.id;
          const userLibrary = await getUserLibrary(userId);
          setTargetUserLibrary(userLibrary);
          console.log('ProfileLibraryScreen - Target user library loaded:', userLibrary);
        } catch (error) {
          console.error('Error fetching target user library:', error);
          setTargetUserLibrary({ watchedMovies: [], savedMovies: [], reviews: [] });
        } finally {
          setTargetUserLoading(false);
        }
      }
    };

    fetchTargetUserLibrary();
  }, [targetUser, getUserLibrary]);


  const [activeTab, setActiveTab] = useState<'Watched' | 'Saved' | 'Reviews'>(
    initialTab as 'Watched' | 'Saved' | 'Reviews'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  // State for target user's library data
  const [targetUserLibrary, setTargetUserLibrary] = useState<{ watchedMovies: any[], savedMovies: any[], reviews: any[] } | null>(null);
  const [targetUserLoading, setTargetUserLoading] = useState(false);


  // Check if we're viewing another user's profile (not our own)
  // Compare by username and uid to handle different object structures
  const isViewingOtherUser = targetUser && userProfile && (
    targetUser.username !== userProfile.username || 
    (targetUser.uid && userProfile.uid && targetUser.uid !== userProfile.uid) ||
    (targetUser.id && userProfile.uid && targetUser.id !== userProfile.uid)
  );
  
  // Filter movies based on active tab, sorted by most recently added
  // Use consistent sorting to maintain order from profile screen
  const watchedMovies = (isViewingOtherUser && targetUserLibrary ? targetUserLibrary.watchedMovies : library.filter(movie => movie.isWatched))
    .sort((a, b) => {
      // Use dateAdded for sorting, fallback to current date if missing
      const dateA = a.dateAdded ? new Date(a.dateAdded).getTime() : new Date().getTime();
      const dateB = b.dateAdded ? new Date(b.dateAdded).getTime() : new Date().getTime();
      return dateB - dateA;
    });
  const savedMovies = (isViewingOtherUser && targetUserLibrary ? targetUserLibrary.savedMovies : library.filter(movie => !movie.isWatched))
    .sort((a, b) => {
      // Use dateAdded for sorting, fallback to current date if missing
      const dateA = a.dateAdded ? new Date(a.dateAdded).getTime() : new Date().getTime();
      const dateB = b.dateAdded ? new Date(b.dateAdded).getTime() : new Date().getTime();
      return dateB - dateA;
    });
  const filteredReviews = (isViewingOtherUser && targetUserLibrary ? targetUserLibrary.reviews : reviews)
    .sort((a, b) => {
      // Use dateAdded for sorting, fallback to current date if missing
      const dateA = a.dateAdded ? new Date(a.dateAdded).getTime() : new Date().getTime();
      const dateB = b.dateAdded ? new Date(b.dateAdded).getTime() : new Date().getTime();
      return dateB - dateA;
    });

  const filteredWatchedMovies = watchedMovies;
  const filteredSavedMovies = savedMovies;
  const filteredReviewsList = filteredReviews;

  // Debug logging
  console.log('ProfileLibraryScreen - Target user:', targetUser?.username, targetUser?.uid, targetUser?.id);
  console.log('ProfileLibraryScreen - Current user:', userProfile?.username, userProfile?.uid);
  console.log('ProfileLibraryScreen - Is viewing other user:', isViewingOtherUser);
  console.log('ProfileLibraryScreen - Target user library:', targetUserLibrary);
  console.log('ProfileLibraryScreen - Watched movies count:', watchedMovies.length);
  console.log('ProfileLibraryScreen - Saved movies count:', savedMovies.length);
  console.log('ProfileLibraryScreen - Filtered reviews count:', filteredReviews.length);

  const handleMoviePress = (movie: Movie) => {
    navigation.navigate('MovieDetails', { movieId: movie.id });
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const formatWatchDate = (movie: Movie) => {
    if (movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0]) {
      // Check if the date is "No Date" string
      if (movie.watchedDates[0] === 'No Date') {
        return 'No Date';
      }
      const date = new Date(movie.watchedDates[0]);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const year = date.getFullYear().toString().slice(-2);
      return `${month}/${day}/${year}`;
    } else {
      return 'No Date';
    }
  };

  const formatReviewDate = (dateString: string) => {
    const date = new Date(dateString);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const year = date.getFullYear().toString().slice(-2);
    return `${month}/${day}/${year}`;
  };

  const renderWatchedGridItem = ({ item }: { item: Movie }) => {
    const getRatingIcon = (rating: 'loved' | 'liked' | 'disliked') => {
      switch (rating) {
        case 'loved': return 'heart';
        case 'liked': return 'thumbs-up';
        case 'disliked': return 'thumbs-down';
        default: return 'star';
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

    return (
      <View style={styles.gridItem}>
        <TouchableOpacity 
          activeOpacity={0.7}
          onPress={() => handleMoviePress(item)}
        >
          <Image source={{ uri: item.poster }} style={styles.gridPoster} />
          
          {/* Top right corner icons for key info */}
          <View style={styles.gridTopIcons}>
            {/* Rating icon - only show if different from recommendation */}
            {item.rating && item.rating !== item.wouldRecommend && (
              <View style={styles.ratingIconContainer}>
                <Ionicons name={getRatingIcon(item.rating)} size={14} color="#fff" />
              </View>
            )}
            
            {/* Recommendation icon - show if exists */}
            {item.wouldRecommend && typeof item.wouldRecommend === 'string' && (
              <View style={styles.ratingIconContainer}>
                <Ionicons name={getRecommendationIcon(item.wouldRecommend)} size={14} color="#fff" />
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

  const renderSavedGridItem = ({ item }: { item: Movie }) => {
    const getPriorityIcon = (priority: 'high' | 'medium' | 'low') => {
      switch (priority) {
        case 'high': return 'star';
        case 'medium': return 'star-half';
        case 'low': return 'star-outline';
        default: return 'star-outline';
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

  const renderReviewItem = ({ item, index }: { item: Review; index: number }) => {
    // Use review data directly instead of trying to find movie in library
    return (
      <TouchableOpacity
        style={styles.reviewItem}
        onPress={() => {
          // Create a mock movie object for navigation
          const mockMovie = {
            id: item.movieId,
            title: item.movieTitle,
            poster: item.moviePoster,
            year: parseInt(item.movieYear || '0') || 0,
            director: item.movieDirector || 'Unknown',
            dateAdded: item.dateAdded,
            isWatched: true,
          };
          handleMoviePress(mockMovie);
        }}
      >
        <View style={styles.reviewPosterContainer}>
          <Image source={{ uri: item.moviePoster }} style={styles.reviewPoster} resizeMode="cover" />
        </View>
        <View style={styles.reviewInfo}>
          <View style={styles.reviewHeader}>
            <Text style={styles.reviewMovieTitle} numberOfLines={2}>
              {item.movieTitle} <Text style={styles.reviewMovieYear}>({item.movieYear || 'Unknown'})</Text>
            </Text>
            <Text style={styles.reviewDate}>
              {formatReviewDate(item.dateAdded)}
            </Text>
          </View>
          <Text style={styles.reviewMovieDirector}>Dir. {item.movieDirector || 'Unknown'}</Text>
          {item.reviewText && item.reviewText.trim() !== '' && (
            <Text style={styles.reviewText} numberOfLines={3}>
              {item.reviewText}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'Watched':
        return (
          <FlatList
            key="watched-grid"
            data={filteredWatchedMovies}
            renderItem={renderWatchedGridItem}
            keyExtractor={(item) => item.id}
            numColumns={4}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.listContainer, styles.gridContainer]}
          />
        );
      case 'Saved':
        return (
          <FlatList
            key="saved-grid"
            data={filteredSavedMovies}
            renderItem={renderSavedGridItem}
            keyExtractor={(item) => item.id}
            numColumns={4}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.listContainer, styles.gridContainer]}
          />
        );
      case 'Reviews':
        return (
          <FlatList
            key="reviews-list"
            data={filteredReviewsList}
            renderItem={renderReviewItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.reviewsList}
          />
        );
      default:
        return null;
    }
  };

  const getTabCount = (tab: 'Watched' | 'Saved' | 'Reviews') => {
    switch (tab) {
      case 'Watched':
        return filteredWatchedMovies.length;
      case 'Saved':
        return filteredSavedMovies.length;
      case 'Reviews':
        return filteredReviewsList.length;
      default:
        return 0;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {targetUser ? `@${targetUser.username.replace(/^@/, '')}'s activity` : 'activity'}
        </Text>
        <View style={{ width: 40 }} />
      </View>



      {/* Filter Tabs */}
      <View style={styles.filterTabsContainer}>
        <View style={styles.filterTabs}>
          {['Watched', 'Saved', 'Reviews'].map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.filterTab, activeTab === tab && styles.filterTabActive]}
              onPress={() => setActiveTab(tab as 'Watched' | 'Saved' | 'Reviews')}
            >
              <Text style={[styles.filterTabText, activeTab === tab && styles.filterTabTextActive]}>
                {tab}
                {tab === 'Watched' && watchedMovies.length > 0 && (
                  <Text style={[styles.filterTabCount, activeTab === tab && styles.filterTabCountActive]}>
                    {' '}({watchedMovies.length})
                  </Text>
                )}
                {tab === 'Saved' && savedMovies.length > 0 && (
                  <Text style={[styles.filterTabCount, activeTab === tab && styles.filterTabCountActive]}>
                    {' '}({savedMovies.length})
                  </Text>
                )}
                {tab === 'Reviews' && filteredReviews.length > 0 && (
                  <Text style={[styles.filterTabCount, activeTab === tab && styles.filterTabCountActive]}>
                    {' '}({filteredReviews.length})
                  </Text>
                )}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Content */}
      {targetUserLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading {targetUser?.displayName}'s library...</Text>
        </View>
      ) : (
        renderContent()
      )}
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
    textAlign: 'center',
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
  filterTabCount: {
    color: '#666',
    fontSize: 12,
    fontWeight: '400',
  },
  filterTabCountActive: {
    color: '#fff',
  },

  listContainer: {
    paddingHorizontal: 16,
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
  gridTopLeftIcon: {
    position: 'absolute',
    top: 4,
    left: 4,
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
    fontSize: 12,
    fontWeight: '400',
    marginTop: -2,
  },
  gridTaggedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  gridTaggedText: {
    color: '#FF6B6B',
    fontSize: 10,
    fontFamily: 'monospace',
  },
  movieInfo: {
    paddingHorizontal: 4,
  },
  movieTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  movieYear: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  watchDate: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  saveDate: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  reviewsList: {
    padding: 16,
    paddingTop: 8,
  },
  reviewItem: {
    flexDirection: 'row',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  reviewPosterContainer: {
    width: 80,
    height: 120,
    borderRadius: 8,
    marginRight: 16,
    borderWidth: 2,
    borderColor: '#333',
    overflow: 'hidden',
  },
  reviewPoster: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  reviewInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  reviewMovieTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  reviewMovieYear: {
    color: '#888',
    fontWeight: 'normal',
  },
  reviewMovieDirector: {
    color: '#888',
    fontSize: 14,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },

  reviewDate: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  reviewText: {
    color: '#ccc',
    fontSize: 13,
    fontFamily: 'monospace',
    fontStyle: 'italic',
    lineHeight: 18,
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
  searchContainer: {
    padding: 16,
  },
  searchInput: {
    backgroundColor: '#111',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    borderWidth: 1,
    borderColor: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#888',
    fontSize: 16,
    fontFamily: 'monospace',
  },
});

export default ProfileLibraryScreen; 