import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Linking,
  StatusBar,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTVShowDetails } from '../hooks/useApi';
import { getTVShowSeasons } from '../services/tmdbApi';
import { WatchedBottomSheet, RatingDetails } from '../components/RatingDetailsBottomSheet';
import { useLibrary } from '../context/LibraryContext';
import { getMovieWatchProviders } from '../services/tmdbApi';
import Svg, { Circle } from 'react-native-svg';
import { mockMovieActivityPosts, mockUsers } from '../utils/mockData';
import WatchedTVShowBottomSheet from '../components/WatchedTVShowBottomSheet';
import SavedTVShowBottomSheet from '../components/SavedTVShowBottomSheet';
import { ShareRecommendationSheet } from '../components/ShareRecommendationSheet';
import { formatRuntime } from '../utils/runtimeUtils';

const { width, height } = Dimensions.get('window');

interface TVShowDetailsScreenProps {
  route: {
    params: {
      tvShowId: string;
    };
  };
  onBack?: () => void;
  onAddUserAction?: (action: any) => void;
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

const TVShowDetailsScreen: React.FC<TVShowDetailsScreenProps> = ({ route, onBack, onAddUserAction }) => {
  const { tvShowId } = route.params;
  const navigation = useNavigation();
  const { data: tvShow, loading, error } = useTVShowDetails(tvShowId);
  const [userRating, setUserRating] = useState<'loved' | 'liked' | 'disliked' | null>(null);
  const [showRecommend, setShowRecommend] = useState(false);
  const [showRatingDetails, setShowRatingDetails] = useState(false);
  const [showReviewSheet, setShowReviewSheet] = useState(false);
  const { addToLibrary, removeFromLibrary, toggleWatched, library, addReview, reviews } = useLibrary();
  const [watchProviders, setWatchProviders] = useState<any>(null);
  const [isWatched, setIsWatched] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isShared, setIsShared] = useState(false);
  const [seasons, setSeasons] = useState<any[]>([]);
  const [seasonsLoading, setSeasonsLoading] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [seasonsExpanded, setSeasonsExpanded] = useState(false);
  const [showWatchedSheet, setShowWatchedSheet] = useState(false);
  const [showSavedSheet, setShowSavedSheet] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);

  // Fetch watch providers and seasons when TV show data is available
  React.useEffect(() => {
    if (tvShow) {
      // Fetch watch providers
      const fetchProviders = async () => {
        try {
          const providers = await getMovieWatchProviders(tvShowId);
          setWatchProviders(providers);
        } catch (error) {
          console.error('Error fetching watch providers:', error);
        }
      };
      fetchProviders();

      // Fetch seasons if the show has multiple seasons
      if (tvShow.numberOfSeasons > 0) {
        const fetchSeasons = async () => {
          setSeasonsLoading(true);
          try {
            const seasonsData = await getTVShowSeasons(tvShowId);
            setSeasons(seasonsData);
          } catch (error) {
            console.error('Error fetching seasons:', error);
          } finally {
            setSeasonsLoading(false);
          }
        };
        fetchSeasons();
      }
    }
  }, [tvShow, tvShowId]);

  // Check if TV show is already in library and watched
  const savedTVShow = library.find(t => t.id === tvShowId);
  const libraryIsWatched = savedTVShow?.isWatched || false;
  const libraryIsSaved = !!savedTVShow && !libraryIsWatched;

  // Check if user has already reviewed this TV show
  const userReview = reviews.find(r => r.movieId === tvShowId);

  // Mock previously rated TV shows
  const previouslyRatedTVShows = [
    {
      id: '1',
      title: 'Breaking Bad',
      poster: 'https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg'
    },
    {
      id: '2',
      title: 'Stranger Things',
      poster: 'https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg'
    },
    {
      id: '3',
      title: 'The Crown',
      poster: 'https://image.tmdb.org/t/p/w500/7k9yDdl7bqYtJjJqHqJqJqJqJqJq.jpg'
    }
  ];

  const formatRating = (rating: number | undefined) => {
    if (!rating) return 'N/A';
    return rating.toFixed(1);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatYear = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.getFullYear().toString();
  };

  const handleBackPress = () => {
    if (onBack) {
      onBack();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleTrailerPress = () => {
    if (tvShow?.trailerUrl) {
      Linking.openURL(tvShow.trailerUrl);
    }
  };

  const handleCastPress = (personId: string) => {
    (navigation as any).navigate('PersonDetails', { personId });
  };

  const handleSimilarTVShowPress = (tvShowId: string) => {
    (navigation as any).navigate('TVShowDetails', { tvShowId });
  };

  const handleCreatorPress = (creatorName: string) => {
    console.log('Navigate to creator:', creatorName);
  };

  const handleRating = (ratingType: 'loved' | 'liked' | 'disliked') => {
    const newRating = userRating === ratingType ? null : ratingType;
    setUserRating(newRating);
    
    if (newRating !== null) {
      setShowRatingDetails(true);
    }
    
    console.log(`User rated TV show ${tvShowId} as: ${ratingType}`);
  };

  const handleRatingDetailsSave = (details: RatingDetails) => {
    console.log('Rating details saved:', details);
    setShowRatingDetails(false);
  };

  const handleRatingDetailsClose = () => {
    setShowRatingDetails(false);
  };

  const handleReviewSheetClose = () => {
    Keyboard.dismiss();
    setShowReviewSheet(false);
  };

  const handleReviewSheetSave = (details: RatingDetails) => {
    console.log('Review sheet saved:', details);
    setShowReviewSheet(false);
    // Add review to library
    addReview({
      id: `${tvShowId}-review-${Date.now()}`,
      movieId: tvShowId,
      movieTitle: tvShow?.title || '',
      moviePoster: tvShow?.poster || '',
      reviewText: details.recommendations,
      rating: details.wouldRecommend || details.reviewRating || 'liked',
      dateAdded: new Date().toISOString(),
      watchDate: details.watchDate ? details.watchDate.toISOString() : undefined,
      watchedWith: details.watchedWith,
      wouldRecommend: details.wouldRecommend,
      taggedFriend: details.taggedFriend,
      movieDirector: tvShow?.creator || '',
      movieRuntime: tvShow?.runtime || '',
      movieGenre: Array.isArray(tvShow?.genre) ? tvShow.genre.join(', ') : '',
      movieYear: tvShow?.year?.toString() || '',
    });
  };

  const handleSave = () => {
    if (!tvShow) return;
    
    if (isSaved) {
      removeFromLibrary(tvShowId);
    } else {
      let yearValue = '';
      if (tvShow.year) {
        yearValue = tvShow.year.toString();
      } else if (tvShow.firstAirDate) {
        yearValue = tvShow.firstAirDate.slice(0, 4);
      } else {
        yearValue = 'N/A';
      }
      
      if (isWatched) {
        removeFromLibrary(tvShowId);
      }
      
      addToLibrary({
        id: tvShow.id.toString(),
        title: tvShow.title,
        year: parseInt(yearValue) || 0,
        director: tvShow.creator || '',
        poster: tvShow.poster || '',
        genre: Array.isArray(tvShow.genre) ? tvShow.genre.join(', ') : '',
        runtime: tvShow.runtime || '',
        dateAdded: new Date().toISOString(),
        isWatched: false,
      });
      
      if (onAddUserAction) {
        onAddUserAction({
          id: `${tvShow.id}-saved-${Date.now()}`,
          user: mockUser,
          movie: {
            id: tvShow.id.toString(),
            title: tvShow.title,
            year: parseInt(yearValue) || 0,
            poster: tvShow.poster,
            rating: tvShow.rating || 0,
            genre: Array.isArray(tvShow.genre) ? tvShow.genre : [],
            director: tvShow.creator || '',
            runtime: tvShow.runtime || '',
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

  const handleWatchedToggle = () => {
    if (!tvShow) return;
    
    if (isWatched) {
      removeFromLibrary(tvShowId);
    } else {
      let yearValue = '';
      if (tvShow.year) {
        yearValue = tvShow.year.toString();
      } else if (tvShow.firstAirDate) {
        yearValue = tvShow.firstAirDate.slice(0, 4);
      } else {
        yearValue = 'N/A';
      }
      
      if (isSaved) {
        removeFromLibrary(tvShowId);
      }
      
      addToLibrary({
        id: tvShow.id.toString(),
        title: tvShow.title,
        year: parseInt(yearValue) || 0,
        director: tvShow.creator || '',
        poster: tvShow.poster || '',
        genre: Array.isArray(tvShow.genre) ? tvShow.genre.join(', ') : '',
        runtime: tvShow.runtime || '',
        dateAdded: new Date().toISOString(),
        isWatched: true,
      });
      
      if (onAddUserAction) {
        onAddUserAction({
          id: `${tvShow.id}-watched-${Date.now()}`,
          user: mockUser,
          movie: {
            id: tvShow.id.toString(),
            title: tvShow.title,
            year: parseInt(yearValue) || 0,
            poster: tvShow.poster,
            rating: tvShow.rating || 0,
            genre: Array.isArray(tvShow.genre) ? tvShow.genre : [],
            director: tvShow.creator || '',
            runtime: tvShow.runtime || '',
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

  if (error || !tvShow) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Failed to load TV show details</Text>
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

  const getRatingIcon = (rating: 'loved' | 'liked' | 'disliked') => {
    switch (rating) {
      case 'loved': return 'heart';
      case 'liked': return 'thumbs-up';
      case 'disliked': return 'thumbs-down';
      default: return 'star';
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

  // Get button styles based on state
  const getActionButtonStyle = (isSelected: boolean) => ({
    backgroundColor: isSelected ? '#2a2a2a' : 'transparent',
    borderColor: isSelected ? '#444' : '#555',
  });

  // Get button colors for different actions
  const getActionButtonColor = (action: string, isSelected: boolean) => {
    if (isSelected) return '#fff';
    
    // Return white for outline icons when not selected
    return '#fff';
  };

  const getActionButtonTextStyle = (isSelected: boolean) => ({
    color: isSelected ? '#fff' : '#fff',
    fontWeight: isSelected ? '600' as const : '400' as const,
  });

  // Replace handleWatchedPress and handleSavePress to open bottom sheets
  const handleWatchedPress = () => {
    setShowWatchedSheet(true);
  };
  const handleSavePress = () => {
    setShowSavedSheet(true);
  };

  const handleSharePress = () => {
    setShowShareSheet(true);
  };

  const handleSeasonSelect = (seasonNumber: number) => {
    setSelectedSeason(seasonNumber);
    setSeasonsExpanded(false);
  };

  const toggleSeasonsExpanded = () => {
    setSeasonsExpanded(!seasonsExpanded);
  };

  // Add handlers for saving from bottom sheets
  const handleWatchedTVShowSave = (details: any) => {
    // Add to library as watched, including season/episode if provided
    if (!tvShow) return;
    let yearValue = '';
    if (tvShow.year) {
      yearValue = tvShow.year.toString();
    } else if (tvShow.firstAirDate) {
      yearValue = tvShow.firstAirDate.slice(0, 4);
    } else {
      yearValue = 'N/A';
    }
    addToLibrary({
      id: tvShow.id.toString(),
      title: tvShow.title,
      year: parseInt(yearValue) || 0,
      director: tvShow.creator || '',
      poster: tvShow.poster || '',
      genre: Array.isArray(tvShow.genre) ? tvShow.genre.join(', ') : '',
      runtime: tvShow.runtime || '',
      dateAdded: new Date().toISOString(),
      isWatched: true,
      watchedWith: details.watchedWith,
      rating: details.rating,
    });
    setShowWatchedSheet(false);
  };
  const handleSavedTVShowSave = (details: any) => {
    // Add to library as saved, including season/episode if provided
    if (!tvShow) return;
    let yearValue = '';
    if (tvShow.year) {
      yearValue = tvShow.year.toString();
    } else if (tvShow.firstAirDate) {
      yearValue = tvShow.firstAirDate.slice(0, 4);
    } else {
      yearValue = 'N/A';
    }
    addToLibrary({
      id: tvShow.id.toString(),
      title: tvShow.title,
      year: parseInt(yearValue) || 0,
      director: tvShow.creator || '',
      poster: tvShow.poster || '',
      genre: Array.isArray(tvShow.genre) ? tvShow.genre.join(', ') : '',
      runtime: tvShow.runtime || '',
      dateAdded: new Date().toISOString(),
      isWatched: false,
      priority: details.priority,
      whenToWatch: details.whenToWatch,
      whyWatch: details.whyWatch,
    });
    setShowSavedSheet(false);
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Compact Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{tvShow.title}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Compact Hero Section */}
      <View style={styles.heroSection}>
          <View style={styles.posterContainer}>
            <Image
              source={{
                uri: tvShow.poster || 'https://via.placeholder.com/300x450/333/666?text=No+Poster'
              }}
              style={styles.poster}
              resizeMode="cover"
            />
          </View>
          <View style={styles.heroContent}>
            <Text style={styles.movieTitle}>{tvShow.title}</Text>
            <Text style={styles.movieYear}>{tvShow.creator || 'N/A'}</Text>
            <View style={styles.heroStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Rating</Text>
                <Text style={styles.statValue}>{formatRating(tvShow.rating)}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Seasons</Text>
                <Text style={styles.statValue}>{tvShow.numberOfSeasons || 'N/A'}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Year</Text>
                <Text style={styles.statValue}>{tvShow.year || formatYear(tvShow.firstAirDate)}</Text>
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
                  name={isWatched ? "checkmark-circle" : "checkmark-circle-outline"} 
                size={20} 
                  color={getActionButtonColor('watched', isWatched)} 
                />
                <Text style={[styles.actionTagButtonText, getActionButtonTextStyle(isWatched)]}>
                  WATCHED
                </Text>
        </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.actionTagButton, getActionButtonStyle(isSaved)]}
                onPress={handleSavePress}
              >
                <Ionicons 
                  name={isSaved ? "bookmark" : "bookmark-outline"} 
                size={20} 
                  color={getActionButtonColor('save', isSaved)} 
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
                  color={getActionButtonColor('share', isShared)} 
              />
                <Text style={[styles.actionTagButtonText, getActionButtonTextStyle(isShared)]}>
                  {isShared ? 'SHARED' : 'SHARE'}
                </Text>
              </TouchableOpacity>
            {tvShow.trailerUrl && (
              <TouchableOpacity 
                style={[styles.actionTagButton, getActionButtonStyle(false)]}
                onPress={() => (navigation as any).navigate('Reviews', { 
                  movieId: tvShowId, 
                  movieTitle: tvShow.title, 
                  totalReviews: 24,
                  moviePoster: tvShow.poster || '',
                  movieYear: tvShow.year?.toString() || '',
                  movieDirector: tvShow.creator || '',
                  movieRuntime: tvShow.runtime || '',
                  movieGenre: Array.isArray(tvShow.genre) ? tvShow.genre.join(', ') : ''
                })}
              >
                <Ionicons 
                  name="chatbubble-outline" 
                  size={20} 
                  color={getActionButtonColor('comments', false)} 
                />
                <Text style={[styles.actionTagButtonText, getActionButtonTextStyle(false)]}>
                  COMMENTS
                </Text>
              </TouchableOpacity>
            )}
            </View>
          </View>
          </View>

        {/* Overview Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <Text style={styles.overviewText}>{tvShow.overview}</Text>
          
          {/* Trailer Button */}
          <TouchableOpacity 
            style={styles.trailerButton}
            onPress={handleTrailerPress}
          >
            <Ionicons 
              name="play-circle" 
              size={20} 
              color="#888" 
            />
            <Text style={styles.trailerButtonText}>Watch Trailer</Text>
          </TouchableOpacity>
        </View>

        {/* Stream Providers Section */}
        {watchProviders && watchProviders.flatrate && watchProviders.flatrate.length > 0 && (
        <View style={styles.section}>
            <View style={styles.genreSection}>
              <Text style={styles.genreLabel}>STREAM</Text>
              <View style={styles.genreTags}>
                {watchProviders.flatrate
                  .filter((provider: any) => !['Fandango', 'Spectrum On Demand', 'Microsoft Store', 'Netflix Standard with Ads', 'FANDANGO at home', 'Paramount Plus Apple TV Channel', 'Paramount+ Amazon Channel', 'Amazon Prime Video with Ads', 'Paramount+ Roku Premium Channel', 'Paramount Plus Apple TV', 'Paramount+ Apple TV Channel', 'Paramount Plus Apple TV Channel', 'Peacock Premium Plus'].includes(provider.provider_name))
                  .map((provider: any) => (
                    <View key={provider.provider_id} style={styles.genreTag}>
                      <Text style={styles.genreTagText}>
                        {provider.provider_name === 'Google Play Movies' ? 'Google Play' : 
                         provider.provider_name === 'Amazon Video' ? 'Prime Video' : 
                         provider.provider_name === 'Amazon Prime Video' ? 'Prime Video' : 
                         provider.provider_name === 'Paramount Plus' ? 'Paramount+' : 
                         provider.provider_name === 'Paramount Plus Apple TV Channel' ? 'Paramount+ Apple TV Channel' : 
                         provider.provider_name === 'Peacock Premium' ? 'Peacock' : 
                         provider.provider_name === 'Peacock Premium Plus' ? 'Peacock' : 
                         provider.provider_name}
                    </Text>
                  </View>
                  ))}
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
                  .filter((provider: any) => !['Fandango', 'Spectrum On Demand', 'Microsoft Store', 'Netflix Standard with Ads', 'FANDANGO at home', 'Fandango At Home', 'FlixFling'].includes(provider.provider_name))
                  .map((provider: any) => (
                    <View key={provider.provider_id + '-rent'} style={styles.genreTag}>
                      <Text style={styles.genreTagText}>
                        {provider.provider_name === 'Google Play Movies' ? 'Google Play' : 
                         provider.provider_name === 'Amazon Video' ? 'Prime Video' : 
                         provider.provider_name}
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
        {tvShow.genre && tvShow.genre.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Genres</Text>
              <View style={styles.genreTags}>
                {tvShow.genre?.map((genre: string, index: number) => (
                  <View key={index} style={styles.genreTag}>
                    <Text style={styles.genreTagText}>{genre}</Text>
                  </View>
                ))}
                  </View>
                </View>
        )}

        {/* Seasons Section */}
        {seasons.length > 0 && (
          <View style={styles.section}>
            <TouchableOpacity 
              style={styles.seasonsHeader}
              onPress={toggleSeasonsExpanded}
            >
              <View style={styles.seasonsHeaderContent}>
                <Text style={styles.sectionTitle}>Seasons</Text>
                <View style={styles.seasonsHeaderMeta}>
                  <Text style={styles.seasonsCount}>{seasons.length} season{seasons.length !== 1 ? 's' : ''}</Text>
                  <Ionicons 
                    name={seasonsExpanded ? "chevron-up" : "chevron-down"} 
                    size={18} 
                    color="#666" 
                  />
                </View>
              </View>
            </TouchableOpacity>
            
            {seasonsLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.loadingText}>Loading seasons...</Text>
              </View>
            ) : (
              <>
                {/* Season Selector */}
                {seasonsExpanded && (
                  <View style={styles.seasonSelector}>
                    {seasons.map((season) => (
                      <TouchableOpacity
                        key={season.seasonNumber}
                        style={[
                          styles.seasonTab,
                          selectedSeason === season.seasonNumber && styles.seasonTabActive
                        ]}
                        onPress={() => handleSeasonSelect(season.seasonNumber)}
                      >
                        <Text style={[
                          styles.seasonTabText,
                          selectedSeason === season.seasonNumber && styles.seasonTabTextActive
                        ]}>
                          {season.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Selected Season Content */}
                {selectedSeason !== null && (
                  <View style={styles.selectedSeasonContainer}>
                    {(() => {
                      const season = seasons.find(s => s.seasonNumber === selectedSeason);
                      if (!season) return null;
                      
                      return (
                        <View style={styles.seasonCard}>
                          <View style={styles.seasonHeader}>
                            <Image
                              source={{ uri: season.poster || 'https://via.placeholder.com/100x150/333/666?text=No+Poster' }}
                              style={styles.seasonPoster}
                              resizeMode="cover"
                            />
                            <View style={styles.seasonInfo}>
                              <Text style={styles.seasonTitle}>{season.name}</Text>
                              <Text style={styles.seasonMeta}>
                                {season.episodeCount} episodes • {season.airDate ? formatYear(season.airDate) : 'N/A'}
                              </Text>
                              {season.overview && (
                                <Text style={styles.seasonOverview} numberOfLines={2}>
                                  {season.overview}
                                </Text>
                              )}
                            </View>
                          </View>
                          {season.episodes.length > 0 && (
                            <View style={styles.episodesContainer}>
                              <Text style={styles.episodesTitle}>Episodes</Text>
                              {season.episodes.slice(0, 5).map((episode: any) => (
                                <View key={episode.episodeNumber} style={styles.episodeItem}>
                                  <View style={styles.episodeDetails}>
                                    <Text style={styles.episodeName} numberOfLines={1}>
                                      {episode.episodeNumber}. {episode.name}
                                    </Text>
                                    <Text style={styles.episodeMeta}>
                                      {episode.runtime ? formatRuntime(episode.runtime) : 'N/A'} • {episode.airDate ? formatDate(episode.airDate) : 'N/A'}
                                    </Text>
                                    {episode.overview && (
                                      <Text style={styles.episodeOverview}>
                                        {episode.overview}
                                      </Text>
                                    )}
                                  </View>
                                </View>
                              ))}
                              {season.episodes.length > 5 && (
                                <TouchableOpacity style={styles.showMoreButton}>
                                  <Text style={styles.showMoreText}>
                                    Show {season.episodes.length - 5} more episodes
                                  </Text>
                                  <Ionicons name="chevron-down" size={16} color="#666" />
                                </TouchableOpacity>
                              )}
                            </View>
                          )}
                        </View>
                      );
                    })()}
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* Cast Section */}
        {tvShow.cast && tvShow.cast.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cast</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.castScroll}>
              {tvShow.cast?.slice(0, 10).map((person: any) => (
                <TouchableOpacity
                  key={person.id}
                  style={styles.castCard}
                  onPress={() => handleCastPress(person.id)}
                >
                  <Image source={{ uri: person.photo }} style={styles.castPhoto} />
                  <Text style={styles.castName} numberOfLines={1}>{person.name}</Text>
                  <Text style={styles.castCharacter} numberOfLines={1}>{person.character}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
              </View>
            )}


      </ScrollView>
      
      <WatchedBottomSheet
        isVisible={showRatingDetails}
        onClose={handleRatingDetailsClose}
        onSave={handleRatingDetailsSave}
        selectedRating={userRating || undefined}
        movieTitle={tvShow?.title || ''}
      />
      
      <WatchedBottomSheet
        isVisible={showReviewSheet}
        onClose={handleReviewSheetClose}
        onSave={handleReviewSheetSave}
        movieTitle={tvShow?.title || ''}
        mode="review"
      />
      {/* TV Show Bottom Sheets */}
      <WatchedTVShowBottomSheet
        isVisible={showWatchedSheet}
        onClose={() => setShowWatchedSheet(false)}
        onSave={handleWatchedTVShowSave}
        tvShowTitle={tvShow.title}
        tvShowPoster={tvShow.poster}
        seasons={seasons}
      />
      <SavedTVShowBottomSheet
        isVisible={showSavedSheet}
        onClose={() => setShowSavedSheet(false)}
        onSave={handleSavedTVShowSave}
        tvShowTitle={tvShow.title}
        tvShowPoster={tvShow.poster}
        seasons={seasons}
      />
      <ShareRecommendationSheet
        isVisible={showShareSheet}
        onClose={() => setShowShareSheet(false)}
        movieTitle={tvShow.title}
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
    paddingHorizontal: 16,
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
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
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
  buttonStackContainer: {
    paddingHorizontal: 20,
    width: '100%',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    marginHorizontal: 4,
    minWidth: 0,
  },
  actionButtonText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  actionButtonSelected: {
    backgroundColor: '#333',
    borderColor: '#666',
  },
  actionButtonTextSelected: {
    color: '#fff',
  },
  buttonIcon: {
    marginLeft: 4,
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: 12,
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
  directorSection: {
    marginBottom: 16,
  },
  directorLabel: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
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
  placeholderRectangle: {
    width: 80,
    height: 28,
    backgroundColor: '#444',
    borderRadius: 4,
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
  overviewText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'monospace',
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
    gap: 12,
  },
  reviewCard: {
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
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
    marginBottom: 8,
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
  actionButtonActive: {
    backgroundColor: '#333',
    borderColor: '#666',
  },
  actionButtonTextActive: {
    color: '#fff',
  },
  detailCardDisabled: {
    backgroundColor: '#111',
    borderColor: '#333',
  },
  detailLabelDisabled: {
    color: '#888',
  },
  detailCardSelected: {
    backgroundColor: '#333',
    borderColor: '#666',
  },
  detailLabelSelected: {
    color: '#fff',
  },
  trailerContainer: {
    aspectRatio: 16 / 9,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#000',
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
  placeholderButton: {
    padding: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    alignSelf: 'flex-start',
    marginTop: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  actionTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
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
    textTransform: 'uppercase' as const,
  },
  trailerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  trailerButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '400',
    fontFamily: 'monospace',
    marginLeft: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // Seasons Styles
  seasonsContainer: {
    gap: 16,
  },
  seasonCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  seasonHeader: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  seasonPoster: {
    width: 70,
    height: 105,
    borderRadius: 10,
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  seasonInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  seasonTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  seasonMeta: {
    color: '#888',
    fontSize: 12,
    marginBottom: 6,
    fontFamily: 'monospace',
  },
  seasonOverview: {
    color: '#ccc',
    fontSize: 12,
    lineHeight: 16,
    fontFamily: 'monospace',
  },
  episodesContainer: {
    marginTop: 8,
  },
  episodesTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  episodeItem: {
    flexDirection: 'row',
    marginBottom: 16,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    backgroundColor: '#0a0a0a',
    borderRadius: 8,
  },
  episodeImage: {
    width: 90,
    height: 50,
    marginRight: 14,
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  episodeStill: {
    width: '100%',
    height: '100%',
  },
  episodePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  episodeNumber: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  episodeDetails: {
    flex: 1,
  },
  episodeName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 6,
    fontFamily: 'monospace',
  },
  episodeMeta: {
    color: '#888',
    fontSize: 13,
    marginBottom: 6,
    fontFamily: 'monospace',
  },
  episodeOverview: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  // Tab Filter Styles
  seasonsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  seasonsHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flex: 1,
  },
  seasonsHeaderMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seasonsCount: {
    color: '#666',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  seasonSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  seasonTab: {
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    minWidth: 80,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  seasonTabActive: {
    backgroundColor: '#333',
    borderColor: '#666',
    shadowOpacity: 0.2,
  },
  seasonTabText: {
    color: '#888',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  seasonTabTextActive: {
    color: '#fff',
  },
  selectedSeasonContainer: {
    marginTop: 12,
  },
  showMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginTop: 8,
  },
  showMoreText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
    marginRight: 8,
  },
});

export default TVShowDetailsScreen; 