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
import { SettingsScreen } from './SettingsScreen';
import { EditProfileScreen } from './EditProfileScreen';
import MovieDetailsScreen from './MovieDetailsScreen';
import PersonDetailsScreen from './PersonDetailsScreen';
import LibraryScreen from './LibraryScreen';
import MovieListScreen from './MovieListScreen';
import GenresScreen from './GenresScreen';
import DirectorsScreen from './DirectorsScreen';
import ActorsScreen from './ActorsScreen';
import DecadesScreen from './DecadesScreen';
import CompanionsScreen from './CompanionsScreen';
import LeaderboardScreen from './LeaderboardScreen';

import RatingDistributionScreen from './RatingDistributionScreen';
import WatchStatsScreen from './WatchStatsScreen';
import { MoviePost as MoviePostType, Movie, MovieActivityPost } from '../types';
import { Movie as LibraryMovie } from '../context/LibraryContext';
import { mockMovies } from '../utils/mockData';
import { getMovieDetails } from '../services/tmdbApi';

export const MainScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedThreadPost, setSelectedThreadPost] = useState<MoviePostType | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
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
  

  
  // Rating Distribution screen state
  const [showRatingDistribution, setShowRatingDistribution] = useState(false);
  
  // Watch Stats screen state
  const [showWatchStats, setShowWatchStats] = useState(false);
  

  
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
    console.log('navigateToScreen called with:', { type, data });
    
    // Add to navigation stack
    setNavigationStack(prev => {
      const newStack = [...prev, { type, data }];
      console.log('Updated navigation stack:', newStack);
      return newStack;
    });
    
    switch (type) {
      case 'movie':
        console.log('Setting selectedMovie:', data);
        setSelectedMovie(data);
        setSelectedPerson(null);
        setSelectedUser(null);
        setSelectedThreadPost(null);
        break;
      case 'person':
        console.log('Setting selectedPerson:', data);
        setSelectedPerson(data);
        setSelectedMovie(null); // Clear selectedMovie to show PersonDetailsScreen
        setSelectedUser(null);
        setSelectedThreadPost(null);
        break;
      case 'user':
        setSelectedUser(data);
        setSelectedMovie(null);
        setSelectedPerson(null);
        setSelectedThreadPost(null);
        break;
      case 'thread':
        setSelectedThreadPost(data);
        setSelectedMovie(null);
        setSelectedPerson(null);
        break;
      case 'editProfile':
        setShowEditProfile(true);
        setSelectedMovie(null);
        setSelectedPerson(null);
        setSelectedThreadPost(null);
        break;
      case 'settings':
        setShowSettings(true);
        setSelectedMovie(null);
        setSelectedPerson(null);
        setSelectedThreadPost(null);
        break;
      case 'settings':
        setShowSettings(true);
        setSelectedMovie(null);
        setSelectedPerson(null);
        setSelectedThreadPost(null);
        break;
    }
  };

  // Helper function to go back to previous screen
  const goBack = () => {
    console.log('goBack called');
    setNavigationStack(prev => {
      console.log('Current navigation stack before going back:', prev);
      const newStack = [...prev];
      newStack.pop(); // Remove current screen
      console.log('Navigation stack after removing current screen:', newStack);
      
      if (newStack.length === 0) {
        console.log('No more screens in stack, clearing all selections');
        // No more screens in stack, clear all selections
        setSelectedMovie(null);
        setSelectedPerson(null);
        setSelectedThreadPost(null);
        return [];
      }
      
      // Navigate to the previous screen
      const previousScreen = newStack[newStack.length - 1];
      console.log('Navigating to previous screen:', previousScreen);
      switch (previousScreen.type) {
        case 'movie':
          console.log('Setting selectedMovie:', previousScreen.data);
          setSelectedMovie(previousScreen.data);
          setSelectedPerson(null);
          setSelectedUser(null);
          setSelectedThreadPost(null);
          break;
        case 'person':
          console.log('Setting selectedPerson:', previousScreen.data);
          setSelectedPerson(previousScreen.data);
          setSelectedMovie(null);
          setSelectedUser(null);
          setSelectedThreadPost(null);
          break;
        case 'user':
          setSelectedUser(previousScreen.data);
          setSelectedMovie(null);
          setSelectedPerson(null);
          setSelectedThreadPost(null);
          break;
        case 'thread':
          setSelectedThreadPost(previousScreen.data);
          setSelectedMovie(null);
          setSelectedPerson(null);
          break;
        case 'editProfile':
          setShowEditProfile(true);
          setSelectedMovie(null);
          setSelectedPerson(null);
          setSelectedThreadPost(null);
          break;
        case 'settings':
          setShowSettings(true);
          setSelectedMovie(null);
          setSelectedPerson(null);
          setSelectedThreadPost(null);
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
        showLeaderboard || showRatingDistribution || showWatchStats ||
        showSettings || showEditProfile ||
        selectedMovie || selectedPerson || selectedUser || selectedThreadPost) {
      // Close all expanded pages
      setShowGenres(false);
      setShowDirectors(false);
      setShowDecades(false);
      setShowCompanions(false);
      setShowLeaderboard(false);
      setShowRatingDistribution(false);
      setShowWatchStats(false);

      setShowSettings(false);
      setShowEditProfile(false);
      
      // Close all detail pages and clear navigation stack
      setSelectedMovie(null);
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
    console.log('handlePressMovie called with:', movie);
    
    // Convert LibraryMovie to Movie if needed
    let convertedMovie: Movie;
    if ('dateAdded' in movie) {
      // It's a LibraryMovie, convert to Movie
      convertedMovie = {
        id: movie.id,
        title: movie.title,
        year: typeof movie.year === 'number' ? movie.year : parseInt(movie.year?.toString() || '0'),
        poster: movie.poster || '',
        rating: movie.rating || 0,
        genre: movie.genre ? [movie.genre] : [],
        director: movie.director || '',
        runtime: movie.runtime || ''
      };
    } else {
      // It's already a Movie
      convertedMovie = movie;
    }
    
    // Otherwise, use normal navigation
    navigateToScreen('movie', convertedMovie);
  };

  const handleBackFromMovieDetails = () => {
    console.log('Back from movie details');
    goBack();
  };

  const handlePressPerson = (person: any) => {
    console.log('handlePressPerson called with:', person);
    console.log('Person ID:', person.id);
    console.log('Current navigation stack:', navigationStack);
    
    // Extract the numeric ID from person.id (remove 'person_' prefix if present)
    const personId = person.id.replace(/^person_/, '');
    console.log('Extracted Person ID:', personId);
    
    navigateToScreen('person', personId);
    console.log('Navigation stack after adding person:', [...navigationStack, { type: 'person', data: personId }]);
  };

  const handlePressUser = (user: any) => {
    console.log('handlePressUser called with:', user);
    navigateToScreen('user', user);
  };

  const handleBackFromPersonDetails = () => {
    console.log('Back from person details');
    goBack();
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



  const handleOpenSettings = () => {
    console.log('handleOpenSettings called');
    // Clear any existing navigation stack and start fresh with settings
    setNavigationStack([{ type: 'settings', data: {} }]);
    setShowSettings(true);
    setSelectedMovie(null);
    setSelectedPerson(null);
    setSelectedThreadPost(null);
  };

  const handleBackFromSettings = () => {
    console.log('Back from settings');
    setShowSettings(false);
    // Clear the navigation stack since we're going back to the main app
    setNavigationStack([]);
  };

  const handleOpenEditProfile = () => {
    console.log('handleOpenEditProfile called');
    setShowEditProfile(true);
  };

  const handleBackFromEditProfile = () => {
    console.log('Back from edit profile');
    setShowEditProfile(false);
    // If we came from settings, make sure settings is still shown
    if (navigationStack.length > 0 && navigationStack[navigationStack.length - 1].type === 'settings') {
      setShowSettings(true);
    }
  };

  const renderScreen = () => {
    // Handle overlay screens first
    if (showProfileOverlay) {
      return (
        <ProfileScreen 
          onPressMovie={handlePressMovie}
          onOpenGenres={handleOpenGenres}
          onOpenDirectors={handleOpenDirectors}
          onOpenDecades={handleOpenDecades}
          onOpenCompanions={handleOpenCompanions}
          onOpenLeaderboard={handleOpenLeaderboard}
          onOpenRatingDistribution={handleOpenRatingDistribution}
          onOpenWatchStats={handleOpenWatchStats}
          onOpenSettings={handleOpenSettings}
          showBackButton={true}
          onBack={() => setShowProfileOverlay(false)}
        />
      );
    }

    if (showMovieOverlay && overlayMovie) {
      return (
        <MovieDetailsScreen 
          route={{ params: { movieId: overlayMovie.id } }}
          onBack={() => setShowMovieOverlay(false)}
          onAddUserAction={action => setMovieActivityPosts(prev => [action, ...prev])}
          onPressPerson={handlePressPerson}
          onPressMovie={handlePressMovie}
        />
      );
    }

    // Handle detail screens
    if (selectedThreadPost) {
      return (
        <PostThreadScreen 
          post={selectedThreadPost}
          onGoBack={() => setSelectedThreadPost(null)}
        />
      );
    }

    if (selectedMovie) {
      return (
        <MovieDetailsScreen 
          route={{ params: { movieId: selectedMovie.id } }}
          onBack={handleBackFromMovieDetails}
          onAddUserAction={action => setMovieActivityPosts(prev => [action, ...prev])}
          onPressPerson={handlePressPerson}
          onPressMovie={handlePressMovie}
        />
      );
    }

    if (selectedPerson) {
      return (
        <PersonDetailsScreen 
          route={{ params: { personId: selectedPerson } }}
          onBack={handleBackFromPersonDetails}
          onPressMovie={movieId => {
            console.log('onPressMovie called with movieId:', movieId);
            console.log('Current navigation stack before fetching movie:', navigationStack);
            
            // Fetch the full movie details before navigating
            getMovieDetails(movieId)
              .then(movieData => {
                console.log('Movie details fetched successfully:', movieData);
                const movie: Movie = {
                  id: movieId,
                  title: movieData.title || '',
                  year: movieData.year || 0,
                  poster: movieData.poster || '',
                  rating: movieData.rating || 0,
                  genre: movieData.genre || [],
                  director: movieData.director || '',
                  runtime: movieData.runtime || ''
                };
                console.log('Created movie object:', movie);
                navigateToScreen('movie', movie);
              })
              .catch(error => {
                console.error('Error fetching movie details:', error);
                // Fallback to basic movie object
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
              });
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
          onOpenSettings={handleOpenSettings}
          selectedUser={selectedUser}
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

    if (showSettings) {
      return (
        <SettingsScreen
          onBack={handleBackFromSettings}
          onOpenEditProfile={handleOpenEditProfile}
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
        onOpenRatingDistribution={handleOpenRatingDistribution}
        onOpenWatchStats={handleOpenWatchStats}
        onOpenSettings={handleOpenSettings}
        onOpenProfile={handleOpenEditProfile}
      />;
    }

    switch (activeTab) {
      case 'search':
        return <SearchScreen 
          onTabPress={handleTabPress} 
          onPressMovie={handlePressMovie}
          onPressPerson={handlePressPerson}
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
          onOpenRatingDistribution={handleOpenRatingDistribution}
          onOpenWatchStats={handleOpenWatchStats}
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
      {!showProfileOverlay && !showMovieOverlay && !selectedThreadPost && !selectedMovie && !selectedPerson && !selectedUser && !showTrendingMovies && !showNotifications && !showGenres && !showDirectors && !showActors && !showDecades && !showCompanions && !showLeaderboard && !showRatingDistribution && !showWatchStats && !showCreatePostModal && (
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