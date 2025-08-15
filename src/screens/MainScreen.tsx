import React, { useState } from 'react';
import { View, StyleSheet, Text, Modal } from 'react-native';
import { FeedScreen } from './FeedScreen';
import { SearchScreen } from './SearchScreen';
import { AlertsScreen } from './AlertsScreen';
import ProfileScreen from './ProfileScreen';
import { BottomNavigation } from '../components/BottomNavigation';
import { PostThreadScreen } from './PostThreadScreen';
import { TrendingMoviesScreen } from './TrendingMoviesScreen';

import { CreatePostModalContent } from './CreatePostScreen';
import { FollowersFollowingScreen } from './FollowersFollowingScreen';
import { SettingsScreen } from './SettingsScreen';
import { EditProfileScreen } from './EditProfileScreen';
import MovieDetailsScreen from './MovieDetailsScreen';
import TVShowDetailsScreen from './TVShowDetailsScreen';
import PersonDetailsScreen from './PersonDetailsScreen';
import LibraryScreen from './LibraryScreen';
import MovieListScreen from './MovieListScreen';
import GenresScreen from './GenresScreen';
import DirectorsScreen from './DirectorsScreen';
import ActorsScreen from './ActorsScreen';
import DecadesScreen from './DecadesScreen';
import CompanionsScreen from './CompanionsScreen';
import LeaderboardScreen from './LeaderboardScreen';
import FriendLeaderboardScreen from './FriendLeaderboardScreen';
import RatingDistributionScreen from './RatingDistributionScreen';
import WatchStatsScreen from './WatchStatsScreen';
import { MoviePost as MoviePostType, Movie, MovieActivityPost } from '../types';
import { Movie as LibraryMovie } from '../context/LibraryContext';
import { mockMovies } from '../utils/mockData';

export const MainScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedThreadPost, setSelectedThreadPost] = useState<MoviePostType | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [selectedTVShow, setSelectedTVShow] = useState<any | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [newPost, setNewPost] = useState<MovieActivityPost | null>(null);
  const [showTrendingMovies, setShowTrendingMovies] = useState(false);

  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Navigation stack to track screen history
  const [navigationStack, setNavigationStack] = useState<Array<{type: string, data: any}>>([]);
  
  // Preserve search state when navigating to/from detail screens
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActiveFilter, setSearchActiveFilter] = useState('All');

  // Preserve library tab state when navigating to/from detail screens
  const [libraryActiveTab, setLibraryActiveTab] = useState('All');

  // Movie list screen state
  const [showMovieList, setShowMovieList] = useState(false);
  const [movieListTitle, setMovieListTitle] = useState('');
  const [movieListData, setMovieListData] = useState<any[]>([]);

  // Genres screen state
  const [showGenres, setShowGenres] = useState(false);
  
  // Directors screen state
  const [showDirectors, setShowDirectors] = useState(false);
  
  // Actors screen state
  const [showActors, setShowActors] = useState(false);
  
  // Decades screen state
  const [showDecades, setShowDecades] = useState(false);
  
  // Companions screen state
  const [showCompanions, setShowCompanions] = useState(false);
  
  // Leaderboard screen state
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  
  // Friend Leaderboard screen state
  const [showFriendLeaderboard, setShowFriendLeaderboard] = useState(false);
  
  // Rating Distribution screen state
  const [showRatingDistribution, setShowRatingDistribution] = useState(false);
  
  // Watch Stats screen state
  const [showWatchStats, setShowWatchStats] = useState(false);
  
  // Followers/Following screen state
  const [showFollowersFollowing, setShowFollowersFollowing] = useState(false);
  const [followersFollowingTab, setFollowersFollowingTab] = useState<'followers' | 'following'>('followers');
  
  // Settings screen state
  const [showSettings, setShowSettings] = useState(false);
  
  // Edit Profile screen state
  const [showEditProfile, setShowEditProfile] = useState(false);

  const [userActionPosts, setMovieActivityPosts] = useState<MovieActivityPost[]>([]);
  const [cameFromFriendsFeed, setCameFromFriendsFeed] = useState(false);
  const [previousTab, setPreviousTab] = useState('home');
  const [feedActiveTab, setFeedActiveTab] = useState(0);
  const [showProfileOverlay, setShowProfileOverlay] = useState(false);
  const [showMovieOverlay, setShowMovieOverlay] = useState(false);
  const [overlayMovie, setOverlayMovie] = useState<import('../types').Movie | null>(null);

  // Helper function to convert LibraryMovie to Movie (types/index)
  const convertLibraryMovieToMovie = (libraryMovie: LibraryMovie): Movie => {
    return {
      id: libraryMovie.id,
      title: libraryMovie.title,
      year: libraryMovie.year,
      poster: libraryMovie.poster,
      rating: 0, // Default rating since LibraryContext Movie doesn't have rating
      genre: libraryMovie.genre ? libraryMovie.genre.split(', ') : [],
      director: libraryMovie.director,
      runtime: libraryMovie.runtime || '',
    };
  };

  // Helper function to navigate to a screen and update the stack
  const navigateToScreen = (type: string, data: any) => {
    setNavigationStack(prev => [...prev, { type, data }]);
    
    switch (type) {
      case 'movie':
        setSelectedMovie(data);
        setSelectedTVShow(null);
        setSelectedPerson(null);
        setSelectedUser(null);
        setSelectedThreadPost(null);
        break;
      case 'tvshow':
        setSelectedTVShow(data);
        setSelectedMovie(null);
        setSelectedPerson(null);
        setSelectedUser(null);
        setSelectedThreadPost(null);
        break;
      case 'person':
        setSelectedPerson(data);
        setSelectedMovie(null);
        setSelectedTVShow(null);
        setSelectedUser(null);
        setSelectedThreadPost(null);
        break;
      case 'user':
        setSelectedUser(data);
        setSelectedMovie(null);
        setSelectedTVShow(null);
        setSelectedPerson(null);
        setSelectedThreadPost(null);
        break;
      case 'thread':
        setSelectedThreadPost(data);
        setSelectedMovie(null);
        setSelectedTVShow(null);
        setSelectedPerson(null);
        break;
    }
  };

  // Helper function to go back to previous screen
  const goBack = () => {
    setNavigationStack(prev => {
      const newStack = [...prev];
      newStack.pop(); // Remove current screen
      
      if (newStack.length === 0) {
        // No more screens in stack, clear all selections
        setSelectedMovie(null);
        setSelectedTVShow(null);
        setSelectedPerson(null);
        setSelectedThreadPost(null);
        return [];
      }
      
      // Navigate to the previous screen
      const previousScreen = newStack[newStack.length - 1];
      switch (previousScreen.type) {
        case 'movie':
          setSelectedMovie(previousScreen.data);
          setSelectedTVShow(null);
          setSelectedPerson(null);
          setSelectedUser(null);
          setSelectedThreadPost(null);
          break;
        case 'tvshow':
          setSelectedTVShow(previousScreen.data);
          setSelectedMovie(null);
          setSelectedPerson(null);
          setSelectedUser(null);
          setSelectedThreadPost(null);
          break;
        case 'person':
          setSelectedPerson(previousScreen.data);
          setSelectedMovie(null);
          setSelectedTVShow(null);
          setSelectedUser(null);
          setSelectedThreadPost(null);
          break;
        case 'user':
          setSelectedUser(previousScreen.data);
          setSelectedMovie(null);
          setSelectedTVShow(null);
          setSelectedPerson(null);
          setSelectedThreadPost(null);
          break;
        case 'thread':
          setSelectedThreadPost(previousScreen.data);
          setSelectedMovie(null);
          setSelectedTVShow(null);
          setSelectedPerson(null);
          break;
      }
      
      return newStack;
    });
  };

  const handleTabPress = (tab: string) => {
    // If user taps the plus tab, open the create post modal
    if (tab === 'plus') {
      handleOpenCreatePost();
      return;
    }
    
    // If user is in any expanded page or detail page, close it and navigate to the selected tab
    if (showGenres || showDirectors || showDecades || showCompanions || 
        showLeaderboard || showFriendLeaderboard || showRatingDistribution || showWatchStats ||
        showFollowersFollowing || showSettings || showEditProfile ||
        selectedMovie || selectedTVShow || selectedPerson || selectedUser || selectedThreadPost) {
      // Close all expanded pages
      setShowGenres(false);
      setShowDirectors(false);
      setShowDecades(false);
      setShowCompanions(false);
      setShowLeaderboard(false);
      setShowFriendLeaderboard(false);
      setShowRatingDistribution(false);
      setShowWatchStats(false);
      setShowFollowersFollowing(false);
      setShowSettings(false);
      setShowEditProfile(false);
      
      // Close all detail pages and clear navigation stack
      setSelectedMovie(null);
      setSelectedTVShow(null);
      setSelectedPerson(null);
      setSelectedUser(null);
      setSelectedThreadPost(null);
      setNavigationStack([]);
      
      // Navigate to the selected tab
      setActiveTab(tab);
      return;
    }
    
    // If user is in notifications and taps home, go back to main feed
    if (showNotifications && tab === 'home') {
      setShowNotifications(false);
      return;
    }
    
    // Close profile overlay if it's open and navigating to a different tab
    if (showProfileOverlay && tab !== 'profile') {
      setShowProfileOverlay(false);
    }
    
    setActiveTab(tab);
  };

  const handleOpenThread = (post: MoviePostType) => {
    navigateToScreen('thread', post);
  };

  const handleBackFromThread = () => {
    goBack();
  };

  const handleAddPost = (post: MovieActivityPost) => {
    setNewPost(post);
  };

  const handleOpenTrendingMovies = (feedType: 'friends' | 'explore') => {
    setShowTrendingMovies(true);
  };

  const handleBackFromTrendingMovies = () => {
    setShowTrendingMovies(false);
  };





  const handleOpenCreatePost = () => {
    setShowCreatePostModal(true);
  };

  const handleCloseCreatePost = () => {
    setShowCreatePostModal(false);
    // Keep the current active tab when modal is closed
    // Don't change activeTab - stay on whatever screen user was on
  };

  const handleCreatePost = (post: MovieActivityPost) => {
    setNewPost(post);
    setShowCreatePostModal(false);
    // Keep the current active tab when post is created
    // Don't change activeTab - stay on whatever screen user was on
  };

  const handlePressMovie = (movie: Movie | LibraryMovie) => {
    // Convert LibraryMovie to Movie if needed
    const convertedMovie = 'rating' in movie ? movie : convertLibraryMovieToMovie(movie);
    
    // If we're on the friends feed, show as overlay
    if (activeTab === 'home' && feedActiveTab === 2) {
      // Convert to the correct Movie type for overlay
      const movieForOverlay: import('../types').Movie = {
        id: convertedMovie.id,
        title: convertedMovie.title,
        year: convertedMovie.year,
        poster: convertedMovie.poster,
        rating: typeof convertedMovie.rating === 'number' ? convertedMovie.rating : 0,
        genre: Array.isArray(convertedMovie.genre) ? convertedMovie.genre : [],
        director: convertedMovie.director,
        runtime: convertedMovie.runtime || '',
      };
      setOverlayMovie(movieForOverlay);
      setShowMovieOverlay(true);
      return;
    }
    
    // Otherwise, use normal navigation
    navigateToScreen('movie', convertedMovie);
  };

  const handleBackFromMovieDetails = () => {
    console.log('Back from movie details');
    // Clear the movie selection and return to previous screen
    setSelectedMovie(null);
    // Clear the navigation stack to prevent going to wrong screens
    setNavigationStack([]);
  };

  const handlePressTVShow = (tvShow: any) => {
    navigateToScreen('tvshow', tvShow);
  };

  const handleBackFromTVShowDetails = () => {
    console.log('Back from TV show details');
    setSelectedTVShow(null);
    setNavigationStack([]);
  };

  const handlePressPerson = (person: any) => {
    console.log('handlePressPerson called with:', person);
    console.log('Person ID:', person.id);
    console.log('Current navigation stack:', navigationStack);
    navigateToScreen('person', person.id);
    console.log('Navigation stack after adding person:', [...navigationStack, { type: 'person', data: person.id }]);
  };

  const handlePressUser = (user: any) => {
    console.log('handlePressUser called with:', user);
    navigateToScreen('user', user);
  };

  const handleBackFromPersonDetails = () => {
    console.log('Back from person details');
    setSelectedPerson(null);
    setNavigationStack([]);
  };

  const handleBackFromUserDetails = () => {
    console.log('Back button pressed - returning from user profile');
    // Clear the selected user
    setSelectedUser(null);
    // Make sure we're on the search tab
    setActiveTab('search');
  };

  const handleOpenNotifications = () => {
    setShowNotifications(true);
  };

  const handleBackFromNotifications = () => {
    setShowNotifications(false);
  };

  // Temporary function to navigate to movie details for testing
  const handleTestMovieDetails = () => {
    setSelectedMovie(mockMovies[0]); // Navigate to Inception
  };

  // Search state handlers
  const handleSearchQueryChange = (query: string) => {
    setSearchQuery(query);
  };

  const handleSearchFilterChange = (filter: string) => {
    setSearchActiveFilter(filter);
  };

  const handleLibraryTabChange = (tab: string) => {
    setLibraryActiveTab(tab);
  };

  const handleShowMovieList = (title: string, movies: any[]) => {
    setMovieListTitle(title);
    setMovieListData(movies);
    setShowMovieList(true);
  };

  const handleBackFromMovieList = () => {
    setShowMovieList(false);
    setMovieListTitle('');
    setMovieListData([]);
  };

  const handleOpenGenres = () => {
    setShowGenres(true);
  };

  const handleBackFromGenres = () => {
    setShowGenres(false);
  };

  const handleOpenDirectors = () => {
    setShowDirectors(true);
  };

  const handleBackFromDirectors = () => {
    setShowDirectors(false);
  };

  const handleOpenActors = () => {
    setShowActors(true);
  };

  const handleBackFromActors = () => {
    setShowActors(false);
  };

  const handleOpenDecades = () => {
    setShowDecades(true);
  };

  const handleBackFromDecades = () => {
    setShowDecades(false);
  };

  const handleOpenCompanions = () => {
    setShowCompanions(true);
  };

  const handleBackFromCompanions = () => {
    setShowCompanions(false);
  };

  const handleOpenLeaderboard = () => {
    setShowLeaderboard(true);
  };

  const handleBackFromLeaderboard = () => {
    setShowLeaderboard(false);
  };

  const handleOpenFriendLeaderboard = () => {
    setShowFriendLeaderboard(true);
  };

  const handleBackFromFriendLeaderboard = () => {
    setShowFriendLeaderboard(false);
  };

  const handleOpenRatingDistribution = () => {
    setShowRatingDistribution(true);
  };

  const handleBackFromRatingDistribution = () => {
    setShowRatingDistribution(false);
  };

  const handleOpenWatchStats = () => {
    setShowWatchStats(true);
  };

  const handleBackFromWatchStats = () => {
    setShowWatchStats(false);
  };

  const handleOpenFollowersFollowing = (tab: 'followers' | 'following') => {
    setFollowersFollowingTab(tab);
    setShowFollowersFollowing(true);
  };

  const handleBackFromFollowersFollowing = () => {
    setShowFollowersFollowing(false);
  };

  const handleOpenSettings = () => {
    setShowSettings(true);
  };

  const handleBackFromSettings = () => {
    setShowSettings(false);
  };

  const handleOpenEditProfile = () => {
    setShowEditProfile(true);
  };

  const handleBackFromEditProfile = () => {
    setShowEditProfile(false);
  };

  const renderScreen = () => {
    if (showProfileOverlay) {
      return (
        <ProfileScreen 
          onPressMovie={handlePressMovie}
          showBackButton={true}
          onBack={() => {
            setShowProfileOverlay(false);
            // Ensure we're on the home tab (which contains the friends feed)
            setActiveTab('home');
            // Ensure the friends tab is active within the feed
            setFeedActiveTab(2);
          }}
          onOpenFollowersFollowing={handleOpenFollowersFollowing}
          onOpenSettings={handleOpenSettings}
        />
      );
    }

    if (showMovieOverlay && overlayMovie) {
      return (
        <MovieDetailsScreen 
          route={{ params: { movieId: overlayMovie.id } }}
          onBack={() => {
            setShowMovieOverlay(false);
            setOverlayMovie(null);
            // Ensure we're on the home tab (which contains the friends feed)
            setActiveTab('home');
            // Ensure the friends tab is active within the feed
            setFeedActiveTab(2);
          }}
          onAddUserAction={action => setMovieActivityPosts(prev => [action, ...prev])}
          onPressPerson={handlePressPerson}
        />
      );
    }

    if (selectedThreadPost) {
      return (
        <View style={{ flex: 1 }}>
          {/* Header with back button and title */}
          <View style={{ padding: 16, paddingTop: 60, backgroundColor: '#000', borderBottomWidth: 0.5, borderBottomColor: '#222', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: '#1DA1F2', fontSize: 16 }} onPress={handleBackFromThread}>&lt; Back</Text>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>Post</Text>
            <View style={{ width: 40 }} />
          </View>
          <PostThreadScreen post={selectedThreadPost} onGoBack={handleBackFromThread} />
        </View>
      );
    }

    if (selectedMovie) {
      return (
        <MovieDetailsScreen 
          route={{ params: { movieId: selectedMovie.id } }}
          onBack={handleBackFromMovieDetails}
          onAddUserAction={action => setMovieActivityPosts(prev => [action, ...prev])}
          onPressPerson={handlePressPerson}
        />
      );
    }

    if (selectedTVShow) {
      return (
        <TVShowDetailsScreen 
          route={{ params: { tvShowId: selectedTVShow.id } }}
          onBack={handleBackFromTVShowDetails}
        />
      );
    }

    if (selectedPerson) {
      return (
        <PersonDetailsScreen 
          route={{ params: { personId: selectedPerson } }}
          onBack={handleBackFromPersonDetails}
          onPressMovie={movieId => {
            // Convert to Movie type expected by handlePressMovie
            const movie: Movie = {
              id: movieId,
              title: '',
              year: 0,
              poster: '',
              rating: 0,
              genre: [],
              director: '',
              runtime: ''
            };
            navigateToScreen('movie', movie);
          }}
          onPressTVShow={tvShowId => {
            const tvShow = {
              id: tvShowId,
              title: '',
              year: '',
              director: '',
              poster: '',
              dateAdded: '',
              genre: '',
              runtime: ''
            };
            navigateToScreen('tvshow', tvShow);
          }}
        />
      );
    }

    if (selectedUser) {
      return (
        <ProfileScreen
          onPressMovie={handlePressMovie}
          showBackButton={true}
          onBack={handleBackFromUserDetails}
          onOpenFollowersFollowing={handleOpenFollowersFollowing}
          onOpenSettings={handleOpenSettings}
          selectedUser={selectedUser}
        />
      );
    }

    if (showFollowersFollowing) {
      return (
        <FollowersFollowingScreen
          onBack={handleBackFromFollowersFollowing}
          initialTab={followersFollowingTab}
          onPressUser={handlePressUser}
          selectedUser={selectedUser}
        />
      );
    }

    if (showSettings) {
      return (
        <SettingsScreen
          onBack={handleBackFromSettings}
          onOpenEditProfile={handleOpenEditProfile}
        />
      );
    }

    if (showEditProfile) {
      return (
        <EditProfileScreen
          onBack={handleBackFromEditProfile}
        />
      );
    }

    if (showMovieList) {
      return (
        <MovieListScreen
          title={movieListTitle}
          movies={movieListData}
          onPressMovie={handlePressMovie}
          onBack={handleBackFromMovieList}
        />
      );
    }

    if (showTrendingMovies) {
      return (
        <View style={{ flex: 1 }}>
          {/* Header with back button and title */}
          <View style={{ padding: 16, paddingTop: 60, backgroundColor: '#000', borderBottomWidth: 0.5, borderBottomColor: '#222', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: '#1DA1F2', fontSize: 16 }} onPress={handleBackFromTrendingMovies}>&lt; Back</Text>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>Trending Movies</Text>
            <View style={{ width: 40 }} />
          </View>
          <TrendingMoviesScreen navigation={{}} onPressMovie={handlePressMovie} />
        </View>
      );
    }



    if (showNotifications) {
      return (
        <View style={{ flex: 1 }}>
          {/* Header with back button and title */}
          <View style={{ padding: 16, paddingTop: 60, backgroundColor: '#000', borderBottomWidth: 0.5, borderBottomColor: '#222', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: '#1DA1F2', fontSize: 16 }} onPress={handleBackFromNotifications}>&lt; Back</Text>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>Notifications</Text>
            <View style={{ width: 40 }} />
          </View>
          <AlertsScreen onTabPress={handleTabPress} />
        </View>
      );
    }

    if (showGenres) {
      return (
        <View style={{ flex: 1 }}>
          <GenresScreen navigation={{ goBack: handleBackFromGenres }} />
        </View>
      );
    }

    if (showDirectors) {
      return (
        <View style={{ flex: 1 }}>
          <DirectorsScreen navigation={{ goBack: handleBackFromDirectors }} />
        </View>
      );
    }

    if (showActors) {
      return (
        <View style={{ flex: 1 }}>
          <ActorsScreen navigation={{ goBack: handleBackFromActors }} />
        </View>
      );
    }

    if (showDecades) {
      return (
        <View style={{ flex: 1 }}>
          <DecadesScreen navigation={{ goBack: handleBackFromDecades }} />
        </View>
      );
    }

    if (showCompanions) {
      return (
        <View style={{ flex: 1 }}>
          <CompanionsScreen navigation={{ goBack: handleBackFromCompanions }} />
        </View>
      );
    }

    if (showLeaderboard) {
      return (
        <View style={{ flex: 1 }}>
          <LeaderboardScreen navigation={{ goBack: handleBackFromLeaderboard }} />
        </View>
      );
    }

    if (showFriendLeaderboard) {
      return (
        <View style={{ flex: 1 }}>
          <FriendLeaderboardScreen navigation={{ goBack: handleBackFromFriendLeaderboard }} />
        </View>
      );
    }

    if (showRatingDistribution) {
      return (
        <View style={{ flex: 1 }}>
          <RatingDistributionScreen navigation={{ goBack: handleBackFromRatingDistribution }} />
        </View>
      );
    }

    if (showWatchStats) {
      return (
        <View style={{ flex: 1 }}>
          <WatchStatsScreen navigation={{ goBack: handleBackFromWatchStats }} />
        </View>
      );
    }

    if (activeTab === 'library') {
      return <LibraryScreen 
        onPressMovie={handlePressMovie} 
        initialActiveTab={libraryActiveTab}
        onTabChange={handleLibraryTabChange}
        onOpenGenres={handleOpenGenres}
        onOpenDirectors={handleOpenDirectors}
        onOpenActors={handleOpenActors}
        onOpenDecades={handleOpenDecades}
        onOpenCompanions={handleOpenCompanions}
        onOpenLeaderboard={handleOpenLeaderboard}
        onOpenFriendLeaderboard={handleOpenFriendLeaderboard}
        onOpenRatingDistribution={handleOpenRatingDistribution}
        onOpenWatchStats={handleOpenWatchStats}
      />;
    }

    switch (activeTab) {
      case 'search':
        return <SearchScreen 
          onTabPress={handleTabPress} 
          onPressMovie={handlePressMovie}
          onPressTVShow={handlePressTVShow}
          onPressPerson={handlePressPerson}
          onPressUser={handlePressUser}
          initialSearchQuery={searchQuery}
          initialActiveFilter={searchActiveFilter}
          onSearchQueryChange={handleSearchQueryChange}
          onSearchFilterChange={handleSearchFilterChange}
        />;

      case 'profile':
        return <ProfileScreen 
          onPressMovie={handlePressMovie}
          onOpenGenres={handleOpenGenres}
          onOpenDirectors={handleOpenDirectors}
          onOpenDecades={handleOpenDecades}
          onOpenCompanions={handleOpenCompanions}
          onOpenLeaderboard={handleOpenLeaderboard}
          onOpenFriendLeaderboard={handleOpenFriendLeaderboard}
          onOpenRatingDistribution={handleOpenRatingDistribution}
          onOpenWatchStats={handleOpenWatchStats}
          onOpenFollowersFollowing={handleOpenFollowersFollowing}
          onOpenSettings={handleOpenSettings}
        />;

      case 'home':
      default:
        return <FeedScreen 
          onOpenNotifications={handleOpenNotifications}
          onPressMovie={handlePressMovie}
          userActionPosts={userActionPosts}
          onTabPress={handleTabPress}
          onFeedTabChange={setFeedActiveTab}
          initialActiveTab={feedActiveTab}
          onOpenProfileOverlay={() => setShowProfileOverlay(true)}
        />;
    }
  };

  return (
    <View style={styles.container}>
      {renderScreen()}
      {!showProfileOverlay && !showMovieOverlay && !selectedThreadPost && !selectedMovie && !selectedTVShow && !selectedPerson && !selectedUser && !showTrendingMovies && !showNotifications && !showGenres && !showDirectors && !showActors && !showDecades && !showCompanions && !showLeaderboard && !showFriendLeaderboard && !showRatingDistribution && !showWatchStats && !showCreatePostModal && (
        <BottomNavigation activeTab={activeTab} onTabPress={handleTabPress} />
      )}
      
      {/* Create Post Modal */}
      <Modal
        visible={showCreatePostModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleCloseCreatePost}
      >
        <CreatePostModalContent 
          onClose={handleCloseCreatePost}
          onPost={handleCreatePost}
        />
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#181A20',
  },
}); 