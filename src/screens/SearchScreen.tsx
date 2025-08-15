import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  Platform,
  StatusBar,
  Animated,
  Keyboard,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { mockPosts } from '../utils/mockData';
import { useUserProfile } from '../context/UserProfileContext';
import { useProfile } from '../context/ProfileContext';
import { useFollow } from '../context/FollowContext';
import { useUsers } from '../context/UsersContext';
import { MoviePost } from '../types';
import { useSearchMovies, useSearchPeople, useSearchTVShows, useSearchSuggestions, useDiscoverMovies, useDiscoverTVShows, useTrendingMovies } from '../hooks/useApi';
import { getImageUrl, IMAGE_SIZES } from '../services/tmdbApi';
import { AdvancedSearchFilters } from '../components/AdvancedSearchFilters';
import { formatRuntime } from '../utils/runtimeUtils';

const { width } = Dimensions.get('window');

interface SearchScreenProps {
  onTabPress?: (tab: string) => void;
  onPressMovie?: (movie: any) => void;
  onPressTVShow?: (tvShow: any) => void;
  onPressPerson?: (person: any) => void;
  onPressUser?: (user: any) => void;
  initialSearchQuery?: string;
  initialActiveFilter?: string;
  onSearchQueryChange?: (query: string) => void;
  onSearchFilterChange?: (filter: string) => void;
}

const FILTER_TABS = ['All', 'Movies', 'TV Shows', 'People', 'Users'];

export const SearchScreen: React.FC<SearchScreenProps> = ({ 
  onTabPress, 
  onPressMovie, 
  onPressTVShow, 
  onPressPerson,
  onPressUser,
  initialSearchQuery = '',
  initialActiveFilter = 'All',
  onSearchQueryChange,
  onSearchFilterChange
}) => {
  const { userProfile } = useUserProfile();
  const { profilePictureUri } = useProfile();
  const { followedUsers, followUser, unfollowUser, isFollowing } = useFollow();
  const { searchUsers: searchUsersFromContext, allUsers } = useUsers();
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [activeFilter, setActiveFilter] = useState(initialActiveFilter);
  const [isSearching, setIsSearching] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<any>({});
  const searchInputRef = useRef<TextInput>(null);
  const searchBarAnimation = useRef(new Animated.Value(0)).current;

  // Use different API hooks based on active filter and search type
  const shouldUseDiscover = searchQuery.length === 0 && Object.keys(advancedFilters).length > 0;
  
  const { data: moviesData, loading: moviesLoading, error: moviesError, refetch: refetchMovies } = shouldUseDiscover && (activeFilter === 'All' || activeFilter === 'Movies') 
    ? useDiscoverMovies(advancedFilters, 1)
    : useSearchMovies((activeFilter === 'All' || activeFilter === 'Movies') && searchQuery ? searchQuery : '', 1);
    
  const { data: tvShowsData, loading: tvShowsLoading, error: tvShowsError, refetch: refetchTVShows } = shouldUseDiscover && (activeFilter === 'All' || activeFilter === 'TV Shows')
    ? useDiscoverTVShows(advancedFilters, 1)
    : useSearchTVShows((activeFilter === 'All' || activeFilter === 'TV Shows') && searchQuery ? searchQuery : '', 1);
    
  const { data: peopleData, loading: peopleLoading, error: peopleError, refetch: refetchPeople } = useSearchPeople(
    (activeFilter === 'All' || activeFilter === 'People') && searchQuery ? searchQuery : '', 
    1
  );

  // Get trending movies for the "recent searches" section
  const { data: trendingData } = useTrendingMovies('week', 1);

  // User search functionality using real Firebase users
  const searchUsers = (query: string) => {
    if (!query.trim() || !userProfile) return [];
    
    // Use the context's search function which searches real Firebase users
    const firebaseUsers = searchUsersFromContext(query);
    
    // Debug logging
    console.log('SearchScreen Debug - Firebase users found:', firebaseUsers.length);
    firebaseUsers.forEach(user => {
      console.log(`SearchScreen Debug - User: ${user.username}, Profile Picture: ${user.profilePicture}, UID: ${user.uid}`);
    });
    
    // Convert Firebase users to the format expected by the UI
    return firebaseUsers.map(user => ({
      id: user.uid,
      username: user.username,
      displayName: user.displayName,
      avatar: user.profilePicture || 'green', // Use actual profile picture or default
      profilePicture: user.profilePicture || '', // Also include the original field name
      verified: user.verified,
      followersCount: user.followersCount,
      followingCount: user.followingCount,
      bio: user.bio,
      location: user.location,
      joinDate: user.joinDate,
    }));
  };

  const usersData = React.useMemo(() => {
    if (searchQuery && (activeFilter === 'All' || activeFilter === 'Users')) {
      return { users: searchUsers(searchQuery) };
    }
    return { users: [] };
  }, [searchQuery, activeFilter, allUsers]); // Recalculate when search query, filter, or user data changes

  // Determine which data to use based on active filter
  const currentData = activeFilter === 'People' ? peopleData : 
                     activeFilter === 'TV Shows' ? tvShowsData : 
                     activeFilter === 'Movies' ? moviesData :
                     activeFilter === 'Users' ? usersData :
                     activeFilter === 'All' ? { 
                       movies: moviesData?.movies || [], 
                       tvShows: tvShowsData?.tvShows || [], 
                       people: peopleData?.people || [],
                       users: usersData.users || []
                     } :
                     moviesData;

  // Helper functions to safely access data
  const getMovies = () => {
    if (activeFilter === 'Users') return [];
    if (activeFilter === 'Movies' && moviesData?.movies) return moviesData.movies;
    if (activeFilter === 'All' && moviesData?.movies) return moviesData.movies;
    return [];
  };

  const getTVShows = () => {
    if (activeFilter === 'Users') return [];
    if (activeFilter === 'TV Shows' && tvShowsData?.tvShows) return tvShowsData.tvShows;
    if (activeFilter === 'All' && tvShowsData?.tvShows) return tvShowsData.tvShows;
    return [];
  };

  const getPeople = () => {
    if (activeFilter === 'Users') return [];
    if (activeFilter === 'People' && peopleData?.people) return peopleData.people;
    if (activeFilter === 'All' && peopleData?.people) return peopleData.people;
    return [];
  };

  const getUsers = () => {
    if (activeFilter === 'Users' && usersData?.users) return usersData.users;
    if (activeFilter === 'All' && usersData?.users) return usersData.users;
    return [];
  };
  const currentLoading = activeFilter === 'People' ? peopleLoading : 
                        activeFilter === 'TV Shows' ? tvShowsLoading : 
                        activeFilter === 'Movies' ? moviesLoading :
                        activeFilter === 'Users' ? false :
                        activeFilter === 'All' ? (moviesLoading || tvShowsLoading || peopleLoading) :
                        moviesLoading;
  const currentError = activeFilter === 'People' ? peopleError : 
                      activeFilter === 'TV Shows' ? tvShowsError : 
                      activeFilter === 'Movies' ? moviesError :
                      activeFilter === 'Users' ? null :
                      activeFilter === 'All' ? (moviesError || tvShowsError || peopleError) :
                      moviesError;
  const currentRefetch = activeFilter === 'People' ? refetchPeople : 
                        activeFilter === 'TV Shows' ? refetchTVShows : 
                        activeFilter === 'Movies' ? refetchMovies :
                        activeFilter === 'Users' ? (() => {}) :
                        activeFilter === 'All' ? async () => { await Promise.all([refetchMovies(), refetchTVShows(), refetchPeople()]); } :
                        refetchMovies;

  // Search suggestions
  const { data: suggestionsData } = useSearchSuggestions(
    searchQuery.length >= 2 && showSuggestions ? searchQuery : ''
  );

  // Debug logging
  React.useEffect(() => {
    console.log('SearchScreen Debug:', {
      searchQuery,
      currentData,
      currentLoading,
      currentError,
      moviesCount: getMovies().length,
      hasData: !!currentData,
      dataKeys: currentData ? Object.keys(currentData) : []
    });
  }, [searchQuery, currentData, currentLoading, currentError]);

  // Note: Removed the useEffect that was clearing search on mount
  // This allows the search state to persist when returning from detail screens

  const handleSearch = useCallback((text: string) => {
    console.log('Search query changed:', text);
    setSearchQuery(text);
    setIsSearching(text.length > 0);
    setShowSuggestions(text.length >= 2);
    
    // Notify parent component of search query change
    if (onSearchQueryChange) {
      onSearchQueryChange(text);
    }
    
    // Auto-switch to Users tab ONLY when user types with @
    if (text.length > 0 && text.startsWith('@')) {
      const cleanText = text.toLowerCase().replace(/^@/, '');
      if (activeFilter !== 'Users') {
        setActiveFilter('Users');
        if (onSearchFilterChange) {
          onSearchFilterChange('Users');
        }
      }
    }
    
    if (text.length === 0) {
      setSearchResults([]);
      setShowSuggestions(false);
      setActiveFilter('All'); // Only reset to "All" when search is completely cleared
      if (onSearchFilterChange) {
        onSearchFilterChange('All');
      }
    }
  }, [onSearchQueryChange, onSearchFilterChange, activeFilter]);

  const handleFocus = () => {
    Animated.timing(searchBarAnimation, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const handleBlur = () => {
    Animated.timing(searchBarAnimation, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const handleSubmitEditing = () => {
    Keyboard.dismiss();
  };

  const handleFilterTab = (tab: string) => {
    setActiveFilter(tab);
    // Notify parent component of filter change
    if (onSearchFilterChange) {
      onSearchFilterChange(tab);
    }
  };

  const handleSuggestionPress = (suggestion: any) => {
    // If the suggestion is a movie or TV show, go directly to details
    if (suggestion.type === 'Movie') {
      const cleanId = suggestion.id.replace(/^movie_/, '');
      handleMoviePress({ ...suggestion, id: cleanId });
      setShowSuggestions(false);
      return;
    } else if (suggestion.type === 'TV Show') {
      const cleanId = suggestion.id.replace(/^tv_/, '');
      handleTVShowPress({ ...suggestion, id: cleanId });
      setShowSuggestions(false);
      return;
    } else if (suggestion.type === 'Person') {
      handlePersonPress(suggestion);
      setShowSuggestions(false);
      return;
    }
    // Fallback: update search query and filter as before
    setSearchQuery(suggestion.title);
    setShowSuggestions(false);
    setIsSearching(true);
    if (onSearchQueryChange) {
      onSearchQueryChange(suggestion.title);
    }
    let newFilter = 'All';
    if (suggestion.type === 'Movie') {
      newFilter = 'Movies';
    } else if (suggestion.type === 'TV Show') {
      newFilter = 'TV Shows';
    } else if (suggestion.type === 'Person') {
      newFilter = 'People';
    }
    setActiveFilter(newFilter);
    if (onSearchFilterChange) {
      onSearchFilterChange(newFilter);
    }
  };

  const handleMoviePress = (movie: any) => {
    if (onPressMovie) {
      onPressMovie(movie);
    }
  };

  const handleTVShowPress = (tvShow: any) => {
    if (onPressTVShow) {
      onPressTVShow(tvShow);
    }
  };

  const handlePersonPress = (person: any) => {
    if (onPressPerson) {
      onPressPerson(person);
    }
  };

  const handleUserPress = (user: any) => {
    if (onPressUser) {
      onPressUser(user);
    }
  };

  const handleFollowUser = (userId: string, username: string) => {
    if (isFollowing(userId)) {
      Alert.alert(
        'Unfollow User',
        `Are you sure you want to unfollow @${username}?`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Unfollow',
            style: 'destructive',
            onPress: () => unfollowUser(userId, username),
          },
        ]
      );
    } else {
      followUser(userId, username);
    }
  };

  const handleApplyAdvancedFilters = (filters: any) => {
    setAdvancedFilters(filters);
    // Clear search query when using advanced filters
    setSearchQuery('');
    setIsSearching(false);
    setShowSuggestions(false);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (activeFilter === 'All') {
        // Refresh all data sources for "All" filter
        await Promise.all([
          refetchMovies(),
          refetchTVShows(),
          refetchPeople()
        ]);
      } else {
        // Refresh only the current filter's data
        await currentRefetch();
      }
    } catch (error) {
      console.error('Refresh failed:', error);
    } finally {
      setRefreshing(false);
    }
  }, [currentRefetch, activeFilter, refetchMovies, refetchTVShows, refetchPeople]);

  const renderMovieResult = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.searchResult} 
      activeOpacity={0.8}
      onPress={() => handleMoviePress(item)}
    >
      <View style={styles.moviePosterContainer}>
        <Image 
          source={{ uri: getImageUrl(item.poster, IMAGE_SIZES.poster.medium) || undefined }} 
          style={styles.moviePoster} 
        />
        <View style={styles.ratingBadge}>
          <Text style={styles.ratingText}>⭐ {item.rating}</Text>
        </View>
      </View>
      <View style={styles.movieInfo}>
        <Text style={styles.movieTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.movieYear}>{item.year}</Text>
        <Text style={styles.movieDirector} numberOfLines={1}>
          Directed by {item.director}
        </Text>
        {item.runtime && (
          <Text style={styles.movieRuntime}>{formatRuntime(item.runtime)}</Text>
        )}
        <Text style={styles.movieOverview} numberOfLines={2}>
          {item.overview}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderPersonResult = ({ item }: { item: any }) => {
    console.log('Person search result item:', item);
    // Calculate years active from filmography
    let yearsActive = '';
    if (item.filmography && item.filmography.length > 0) {
      const years = item.filmography
        .map((f: any) => parseInt(f.year, 10))
        .filter((y: number) => !isNaN(y))
        .sort((a: number, b: number) => a - b);
      if (years.length > 0) {
        yearsActive = `${years[0]}${years[0] !== years[years.length - 1] ? '–' + years[years.length - 1] : ''}`;
      }
    }
    return (
      <TouchableOpacity 
        style={styles.searchResult} 
        activeOpacity={0.8}
        onPress={() => handlePersonPress(item)}
      >
        <View style={styles.personAvatarContainer}>
          <Image 
            source={{ uri: getImageUrl(item.profile, IMAGE_SIZES.profile.medium) || undefined }} 
            style={styles.personAvatar} 
          />
        </View>
        <View style={styles.personInfo}>
          <View>
            <Text style={styles.personName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={[styles.personRole, styles.movieYear]} numberOfLines={1}>
              {item.knownFor === 'Acting' ? 'Actor' : 
               item.knownFor === 'Directing' ? 'Director' : 
               item.knownFor === 'Production' ? 'Producer' : 
               item.knownFor === 'Writing' ? 'Writer' : 
               item.knownFor === 'Sound' ? 'Sound Designer' : 
               item.knownFor === 'Camera' ? 'Cinematographer' : 
               item.knownFor === 'Editing' ? 'Editor' : 
               item.knownFor || 'Film Professional'}
            </Text>
            {item.knownForTitles && item.knownForTitles.length > 0 && (
              <Text style={styles.personKnownFor} numberOfLines={1}>
                Known for: {item.knownForTitles.join(', ')}
              </Text>
            )}
            {yearsActive && (
              <Text style={styles.personKnownFor} numberOfLines={1}>
                Years active: {yearsActive}
              </Text>
            )}
          </View>
          <View style={{ flex: 1, justifyContent: 'flex-end' }}>
            <Text style={styles.personBio} numberOfLines={2}>
              {item.biography || 'No biography available'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderTVShowResult = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.searchResult} 
      activeOpacity={0.8}
      onPress={() => handleTVShowPress(item)}
    >
      <View style={styles.moviePosterContainer}>
        <Image 
          source={{ uri: getImageUrl(item.poster, IMAGE_SIZES.poster.medium) || undefined }} 
          style={styles.moviePoster} 
        />
        <View style={styles.ratingBadge}>
          <Text style={styles.ratingText}>⭐ {item.rating}</Text>
        </View>
      </View>
      <View style={styles.movieInfo}>
        <Text style={styles.movieTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.movieYear}>{item.year}</Text>
        <Text style={styles.movieDirector} numberOfLines={1}>
          Created by {item.creator}
        </Text>
        <Text style={styles.tvShowSeasons}>
          {item.numberOfSeasons} season{item.numberOfSeasons !== 1 ? 's' : ''} • {item.numberOfEpisodes} episode{item.numberOfEpisodes !== 1 ? 's' : ''}
        </Text>
        <Text style={styles.movieOverview} numberOfLines={2}>
          {item.overview}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderUserResult = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.searchResultItem}
      onPress={() => handleUserPress(item)}
    >
      <View style={styles.userResultContent}>
        {!item.avatar || item.avatar === 'green' ? (
          <View style={[styles.userAvatar, { 
                             backgroundColor: '#333',
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.2)'
          }]}>
                             <Ionicons name="person" size={24} color="#888" />
          </View>
        ) : (
          <Image 
            source={{ uri: item.avatar }} 
            style={styles.userAvatar}
            defaultSource={require('../../assets/icon.png')}
          />
        )}
        <View style={styles.userInfo}>
          <View style={styles.userNameRow}>
            <Text style={styles.userDisplayName}>{item.displayName}</Text>
            {item.verified && (
              <Ionicons name="checkmark-circle" size={16} color="#1DA1F2" />
            )}
          </View>
          <Text style={styles.userUsername}>@{item.username.replace(/^@/, '')}</Text>
          <View style={styles.userStats}>
            <Text style={styles.userStatText}>{item.followersCount.toLocaleString()} followers</Text>
            <Text style={styles.userStatText}> • </Text>
            <Text style={styles.userStatText}>{item.followingCount.toLocaleString()} following</Text>
          </View>
        </View>
        {userProfile && item.username !== userProfile.username && (
          <TouchableOpacity 
            style={[
              styles.followButton,
              followedUsers.has(item.id) && styles.followingButton
            ]}
            onPress={(e) => {
              e.stopPropagation(); // Prevent triggering the parent onPress
              handleFollowUser(item.id, item.username);
            }}
          >
            <Text style={[
              styles.followButtonText,
              followedUsers.has(item.id) && styles.followingButtonText
            ]}>
              {followedUsers.has(item.id) ? 'Following' : 'Follow'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderSearchResult = ({ item }: { item: any }) => {
    if (activeFilter === 'People' || item._type === 'person') {
      return renderPersonResult({ item });
    }
    if (activeFilter === 'TV Shows' || item._type === 'tvshow') {
      return renderTVShowResult({ item });
    }
    if (activeFilter === 'Users' || item._type === 'user') {
      return renderUserResult({ item });
    }
    return renderMovieResult({ item });
  };

  const renderEmptyState = () => {
    // Show nothing when no search and no filters
    if (!searchQuery && Object.keys(advancedFilters).length === 0) {
      return null;
    }
    
    // Show no results for search
    if (searchQuery && Object.keys(advancedFilters).length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>
              No results found
            </Text>
            <Text style={styles.emptyStateSubtitle}>
              Try adjusting your search terms or filters
            </Text>
          </View>
        </View>
      );
    }
    
    // Show no results for advanced filters
    if (Object.keys(advancedFilters).length > 0 && !searchQuery) {
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyState}>
            <Ionicons name="options" size={48} color="#666" />
            <Text style={styles.emptyStateTitle}>No results found with current filters</Text>
            <Text style={styles.emptyStateSubtitle}>Try adjusting your search criteria</Text>
          </View>
        </View>
      );
    }
    
    return null;
  };

  const renderLoadingState = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#fff" />
      <Text style={styles.loadingText}>
        {activeFilter === 'All' ? 'Searching...' :
         activeFilter === 'Movies' ? 'Searching for movies...' :
         activeFilter === 'TV Shows' ? 'Searching for TV shows...' :
         activeFilter === 'People' ? 'Searching for people...' :
         activeFilter === 'Users' ? 'Searching for users...' :
         'Searching...'}
      </Text>
    </View>
  );

  const renderErrorState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyState}>
        <Ionicons name="alert-circle" size={64} color="#FF3B30" />
        <Text style={styles.emptyStateTitle}>Search failed</Text>
        <Text style={styles.emptyStateSubtitle}>
          {currentError || 'Please check your internet connection and try again'}
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={currentRefetch}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Search Header */}
      <Header title="Search" showNotifications={false} />
      
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#fff" style={styles.searchIcon} />
          <TextInput
            ref={searchInputRef}
            style={styles.searchInput}
            placeholder="Search for anything..."
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onSubmitEditing={handleSubmitEditing}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                setSearchQuery('');
                setSearchResults([]);
                setIsSearching(false);
                setActiveFilter('All'); // Reset filter when clearing search
                setShowSuggestions(false);
                // Notify parent component of the reset
                if (onSearchQueryChange) {
                  onSearchQueryChange('');
                }
                if (onSearchFilterChange) {
                  onSearchFilterChange('All');
                }
              }}
            >
              <Ionicons name="close-circle" size={20} color="#666" />
            </TouchableOpacity>
          )}
        </View>
        
        {/* Filter Tabs - Show when there's a search query or advanced filters */}
        {(searchQuery.length > 0 || Object.keys(advancedFilters).length > 0) && (
          <View style={styles.filterTabsContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterTabsScrollContent}
            >
              <TouchableOpacity
                style={[styles.filterTab, Object.keys(advancedFilters).length > 0 && styles.filterTabActive]}
                onPress={() => setShowAdvancedFilters(true)}
              >
                <Ionicons 
                  name="options" 
                  size={16} 
                  color={Object.keys(advancedFilters).length > 0 ? '#fff' : '#666'} 
                />
              </TouchableOpacity>
              {FILTER_TABS.map(tab => (
                <TouchableOpacity
                  key={tab}
                  style={[styles.filterTab, activeFilter === tab && styles.filterTabActive]}
                  onPress={() => handleFilterTab(tab)}
                >
                  <Text style={[styles.filterTabText, activeFilter === tab && styles.filterTabTextActive]}>
                    {tab}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        
        {/* Search Suggestions */}
        {showSuggestions && suggestionsData?.suggestions && suggestionsData.suggestions.length > 0 && (
          <View style={styles.suggestionsWrapper}>
            {/* Top Result */}
            <View style={styles.suggestionSection}>
              <Text style={styles.suggestionSectionTitle}>Top result</Text>
              
              {/* Show the best match based on active filter */}
              {(() => {
                let topSuggestion;
                
                if (activeFilter === 'Movies') {
                  // Find the best movie suggestion
                  topSuggestion = suggestionsData.suggestions.find((s: any) => s.type === 'Movie');
                } else if (activeFilter === 'TV Shows') {
                  // Find the best TV show suggestion
                  topSuggestion = suggestionsData.suggestions.find((s: any) => s.type === 'TV Show');
                } else if (activeFilter === 'People') {
                  // Find the best person suggestion
                  topSuggestion = suggestionsData.suggestions.find((s: any) => s.type === 'Person');
                } else {
                  // For "All" filter, show the best overall suggestion
                  topSuggestion = suggestionsData.suggestions[0];
                }
                
                // If no suggestion found for the selected filter, show the first available
                if (!topSuggestion) {
                  topSuggestion = suggestionsData.suggestions[0];
                }
                
                return (
                  <TouchableOpacity 
                    key={`top-${topSuggestion.id}`}
                    style={styles.suggestionContainer} 
                    onPress={() => handleSuggestionPress(topSuggestion)}
                    activeOpacity={0.7}
                  >
                    <Image 
                      source={{ uri: topSuggestion.poster || undefined }} 
                      style={topSuggestion.type === 'Person' ? [styles.suggestionPoster, styles.suggestionPersonPoster] : styles.suggestionPoster} 
                    />
                    <View style={styles.suggestionInfo}>
                      <Text style={styles.suggestionTitle} numberOfLines={1}>
                        {topSuggestion.title}
                      </Text>
                      <Text style={styles.suggestionMeta}>
                        {topSuggestion.type === 'Movie' ? `Movie • ${topSuggestion.year}` :
                         topSuggestion.type === 'TV Show' ? `TV Show • ${topSuggestion.year}` :
                         `${topSuggestion.year} • Actor`}
                      </Text>
                    </View>
                    <View style={styles.suggestionArrow}>
                      <Ionicons name="arrow-forward" size={16} color="#666" />
                    </View>
                  </TouchableOpacity>
                );
              })()}
            </View>
          </View>
        )}
      </View>



      {/* Results */}
      {(currentLoading || refreshing) && (searchQuery || Object.keys(advancedFilters).length > 0) ? (
        renderLoadingState()
      ) : currentError ? (
        renderErrorState()
      ) : (
                  <FlatList
            data={activeFilter === 'People' ? getPeople() : 
                  activeFilter === 'TV Shows' ? getTVShows() : 
                  activeFilter === 'Movies' ? getMovies() :
                  activeFilter === 'Users' ? getUsers() :
                  activeFilter === 'All' ? [
                    ...getMovies().map((item: any) => ({ ...item, _type: 'movie' })),
                    ...getTVShows().map((item: any) => ({ ...item, _type: 'tvshow' })),
                    ...getPeople().map((item: any) => ({ ...item, _type: 'person' })),
                    ...getUsers().map((item: any) => ({ ...item, _type: 'user' }))
                  ] :
                  getMovies()}
            renderItem={renderSearchResult}
            keyExtractor={(item: any) => item.id}
            showsVerticalScrollIndicator={false}
            style={styles.resultsList}
            ListEmptyComponent={renderEmptyState}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#fff"
                colors={["#fff"]}
                progressBackgroundColor="#000"
              />
            }
          />
      )}
      
      <AdvancedSearchFilters
        isVisible={showAdvancedFilters}
        onClose={() => setShowAdvancedFilters(false)}
        onApplyFilters={handleApplyAdvancedFilters}
        currentFilters={advancedFilters}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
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
    paddingVertical: 12,
    backgroundColor: '#000',
  },
  filterTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTabsScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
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
  advancedFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(78, 205, 196, 0.1)',
    borderWidth: 1,
    borderColor: '#4ECDC4',
    gap: 6,
  },
  advancedFiltersButtonText: {
    color: '#4ECDC4',
    fontSize: 12,
    fontWeight: '500',
  },
  resultsList: {
    flex: 1,
  },
  searchResult: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#333',
    backgroundColor: '#000',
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
  },
  ratingBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ratingText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '600',
  },
  movieInfo: {
    flex: 1,
    justifyContent: 'space-between',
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
  movieRuntime: {
    color: '#666',
    fontSize: 12,
    fontWeight: '400',
    marginBottom: 4,
  },
  movieOverview: {
    color: '#aaa',
    fontSize: 14,
    lineHeight: 20,
  },
  personAvatarContainer: {
    marginRight: 16,
  },
  personAvatar: {
    width: 80,
    height: 120,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  personInfo: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  personName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  personRole: {
    color: '#1DA1F2',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 6, // move down from name
    marginBottom: 2,
  },
  personBio: {
    color: '#aaa',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4, // move down from role
    marginBottom: 0,
  },
  personPopularity: {
    color: '#888',
    fontSize: 13,
    fontWeight: '400',
  },
  tvShowSeasons: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 4,
  },
  suggestionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 8,
    marginTop: 8,
    padding: 12,
    borderWidth: 0.5,
    borderColor: '#333',
  },
  suggestionPoster: {
    width: 40,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginRight: 12,
  },
  suggestionInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  suggestionMeta: {
    fontSize: 13,
    color: '#888',
  },
  suggestionArrow: {
    marginLeft: 8,
  },
  suggestionsWrapper: {
    marginTop: 8,
  },
  suggestionSection: {
    marginBottom: 12,
  },
  suggestionSectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  moreSuggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 6,
    padding: 8,
    marginBottom: 4,
    borderWidth: 0.5,
    borderColor: '#333',
  },
  moreSuggestionPoster: {
    width: 32,
    height: 48,
    borderRadius: 4,
    marginRight: 10,
  },
  moreSuggestionInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  moreSuggestionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
    marginBottom: 1,
  },
  moreSuggestionMeta: {
    fontSize: 12,
    color: '#888',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
  },
  retryButton: {
    backgroundColor: '#1DA1F2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    marginTop: 16,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  suggestionPersonPoster: {
    borderRadius: 12,
  },
  trendingSection: {
    paddingHorizontal: 0,
    paddingVertical: 20,
  },
  trendingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  trendingTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  trendingList: {
    gap: 12,
  },
  trendingItem: {
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  trendingItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  trendingItemPoster: {
    width: 40,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  trendingItemInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  trendingItemText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  trendingItemYear: {
    color: '#888',
    fontSize: 13,
  },
  personKnownFor: {
    color: '#888',
  },
  // User search result styles
  searchResultItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#222',
  },
  userResultContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  userInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  userDisplayName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  userUsername: {
    color: '#888',
    fontSize: 14,
    marginBottom: 4,
  },
  userStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userStatText: {
    color: '#666',
    fontSize: 12,
  },
  followButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  followButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  followingButton: {
    backgroundColor: 'transparent',
    borderColor: '#666',
  },
  followingButtonText: {
    color: '#fff',
  },
}); 