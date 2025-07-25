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
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { useLibrary, Review } from '../context/LibraryContext';
import { Movie } from '../types';
import { getTopRatedMovies } from '../services/tmdbApi';
import { useNavigation } from '@react-navigation/native';

interface ProfileScreenProps {
  onPressMovie?: (movie: Movie) => void;
  onOpenGenres?: () => void;
  onOpenDirectors?: () => void;
  onOpenDecades?: () => void;
  onOpenCompanions?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenFriendLeaderboard?: () => void;
  onOpenRatingDistribution?: () => void;
  onOpenWatchStats?: () => void;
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
  onOpenWatchStats
}) => {
  const navigation = useNavigation();
  const { library, reviews } = useLibrary();
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'stats'>('overview');
  const [showTopMoviesModal, setShowTopMoviesModal] = useState(false);
  const [showTopYearModal, setShowTopYearModal] = useState(false);
  const [selectedTopMovies, setSelectedTopMovies] = useState<'allTime' | 'thisYear'>('allTime');
  const [tmdbTopMovies, setTmdbTopMovies] = useState<Movie[]>([]);
  const [loadingTmdbMovies, setLoadingTmdbMovies] = useState(false);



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

  // Mock user data
  const user = {
    username: '@christiandwarica',
    displayName: 'Christian Dwarica',
    bio: 'Film enthusiast and movie tracker. Always on the hunt for the next great story.',
    avatar: 'https://randomuser.me/api/portraits/women/44.jpg', // Changed profile picture again
    followers: 1247,
    following: 892,
    joinDate: 'January 2024',
    location: 'San Francisco, CA'
  };

  // Get watched movies
  const watchedMovies = library.filter(movie => movie.isWatched);
  const savedMovies = library.filter(movie => !movie.isWatched);

  // Calculate top movies of all time (loved movies)
  const topMoviesAllTime = watchedMovies
    .filter(movie => movie.rating === 'loved')
    .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
    .slice(0, 10);

  // Calculate top movies of 2025 (loved movies from this year)
  const currentYear = new Date().getFullYear();
  const topMoviesThisYear = watchedMovies
    .filter(movie => movie.rating === 'loved' && movie.year === currentYear)
    .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
    .slice(0, 10);

  // Get recent activity
  const recentActivity = [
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
    ...reviews.slice(0, 3).map(review => ({
      type: 'review' as const,
      review,
      date: review.dateAdded,
      action: 'reviewed'
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
   .slice(0, 8);

  // Calculate stats
  const totalWatched = watchedMovies?.length || 0;
  const totalSaved = savedMovies?.length || 0;
  const totalReviews = reviews?.length || 0;
  const averageRating = (watchedMovies?.length || 0) > 0 
    ? watchedMovies.reduce((sum, movie) => {
        const ratingValue = movie.rating === 'loved' ? 3 : movie.rating === 'liked' ? 2 : 1;
        return sum + ratingValue;
      }, 0) / (watchedMovies?.length || 1)
    : 0;

  // Movies watched this month
  const now = new Date();
  const thisMonthCount = watchedMovies.filter(movie => {
    const date = new Date(movie.dateAdded);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).length;

  // Genre analysis
  const genreCounts: { [key: string]: number } = {};
  watchedMovies?.forEach(movie => {
    if (movie.genre) {
      const genres = movie.genre.split(', ');
      genres.forEach(genre => {
        genreCounts[genre] = (genreCounts[genre] || 0) + 1;
      });
    }
  });
  const topGenres = Object.entries(genreCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3);

  // Get recently reviewed movies
  const recentlyReviewedMovies = reviews
    ?.slice(0, 5)
    .map(review => {
      const movie = watchedMovies?.find(m => m.id === review.movieId);
      return movie;
    })
    .filter(Boolean);

  // Calculate interesting stats
  const calculateInterestingStats = () => {
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    // Movies watched this week
    const watchedThisWeek = watchedMovies?.filter(movie => {
      const watchDate = new Date(movie.dateAdded);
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
      const watchDate = new Date(movie.dateAdded);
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

  // Recent Activity logic for Block 1
  const mostRecentMovie = watchedMovies && watchedMovies.length > 0
    ? watchedMovies.reduce((latest, movie) => new Date(movie.dateAdded) > new Date(latest.dateAdded) ? movie : latest, watchedMovies[0])
    : null;
  const getRecentActivityText = () => {
    if (!mostRecentMovie) return '--';
    const date = new Date(mostRecentMovie.dateAdded);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  // Longest Streak logic for Block 2
  function getLongestStreak() {
    if (!watchedMovies || watchedMovies.length === 0) return 0;
    // Get all unique watched dates as YYYY-MM-DD
    const dates = Array.from(new Set(watchedMovies.map(m => new Date(m.dateAdded).toISOString().slice(0, 10)))).sort();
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

  // Top Year logic for Block 1
  const yearCounts: { [key: string]: number } = {};
  watchedMovies.forEach(movie => {
    const year = movie.year?.toString();
    if (year) yearCounts[year] = (yearCounts[year] || 0) + 1;
  });
  const topYear = Object.entries(yearCounts).sort(([,a],[,b]) => b-a)[0]?.[0] || '--';


  const handleMoviePress = (movie: any) => {
    if (onPressMovie) {
      const convertedMovie: Movie = {
        id: movie.id,
        title: movie.title,
        year: parseInt(movie.year) || 0,
        poster: movie.poster,
        rating: 0,
        genre: movie.genre ? movie.genre.split(', ') : [],
        director: movie.director,
        runtime: movie.runtime || '',
      };
      onPressMovie(convertedMovie);
    }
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

  const renderOverviewTab = () => (
    <View style={styles.tabContent}>
      {/* Profile Stats */}
      <View style={styles.profileStats}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{totalWatched}</Text>
          <Text style={styles.statLabel}>Watched</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{totalSaved}</Text>
          <Text style={styles.statLabel}>Saved</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{totalReviews}</Text>
          <Text style={styles.statLabel}>Reviews</Text>
        </View>
      </View>

      {/* Favorite Films Banner */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Favorite Films</Text>
        </View>
                    {(watchedMovies?.length || 0) > 0 ? (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.favoriteFilmsContainer}
          >
            {(topMoviesAllTime.length > 0 ? topMoviesAllTime : watchedMovies.slice(0, 5)).map((movie, index) => (
              <TouchableOpacity 
                key={movie.id} 
                style={styles.favoriteFilmItem}
                onPress={() => handleMoviePress(movie)}
                activeOpacity={0.7}
              >
                <Image 
                  source={{ uri: movie.poster }} 
                  style={styles.favoriteFilmPoster}
                  resizeMode="cover"
                />
                <View style={styles.favoriteFilmOverlay}>
                  <Text style={styles.favoriteFilmRank}>#{index + 1}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No movies watched yet</Text>
            <Text style={styles.emptyStateSubtext}>Start watching movies to see your favorites here</Text>
          </View>
        )}
      </View>

      {/* Top Movies Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Movies</Text>
        </View>
        
        <View style={styles.topMoviesContainer}>
          <TouchableOpacity 
            style={styles.topMoviesCard}
            onPress={() => {
              setSelectedTopMovies('allTime');
              setShowTopMoviesModal(true);
            }}
          >
            <View style={styles.topMoviesCardHeader}>
              <Ionicons name="trophy" size={20} color="#FFD700" />
              <Text style={styles.topMoviesCardTitle}>All Time</Text>
            </View>
            <Text style={styles.topMoviesCardCount}>{topMoviesAllTime.length}</Text>
            <Text style={styles.topMoviesCardSubtitle}>Loved Movies</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.topMoviesCard}
            onPress={() => {
              setSelectedTopMovies('thisYear');
              setShowTopMoviesModal(true);
            }}
          >
            <View style={styles.topMoviesCardHeader}>
              <Ionicons name="calendar" size={20} color="#FF6B6B" />
              <Text style={styles.topMoviesCardTitle}>{currentYear}</Text>
            </View>
            <Text style={styles.topMoviesCardCount}>{topMoviesThisYear.length}</Text>
            <Text style={styles.topMoviesCardSubtitle}>Loved Movies</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Top Genres */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Genres</Text>
        </View>
        <View style={styles.genresContainer}>
          {topGenres.map(([genre, count], index) => (
            <View key={genre} style={styles.genreItem}>
              <Text style={styles.genreName}>{genre}</Text>
              <Text style={styles.genreCount}>{count} movies</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
        </View>
        <View style={styles.quickStatsContainer}>
          <View style={styles.quickStatItem}>
            <Ionicons name="star" size={20} color="#FFD700" />
            <Text style={styles.quickStatValue}>{averageRating.toFixed(1)}</Text>
            <Text style={styles.quickStatLabel}>Avg Rating</Text>
          </View>
          <View style={styles.quickStatItem}>
            <Ionicons name="calendar-outline" size={20} color="#4ECDC4" />
            <Text style={styles.quickStatValue}>{new Set(watchedMovies.map(m => new Date(m.dateAdded).toDateString())).size}</Text>
            <Text style={styles.quickStatLabel}>Active Days</Text>
          </View>
          <View style={styles.quickStatItem}>
            <Ionicons name="trending-up" size={20} color="#FF6B6B" />
            <Text style={styles.quickStatValue}>
              {watchedMovies.filter(movie => {
                if (movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates[0]) {
                  const watchDate = new Date(movie.watchedDates[0]);
                  const now = new Date();
                  const diffTime = Math.abs(now.getTime() - watchDate.getTime());
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  return diffDays <= 7;
                }
                return false;
              }).length}
            </Text>
            <Text style={styles.quickStatLabel}>This Week</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderActivityTab = () => (
    <View style={styles.tabContent}>
      <FlatList
        data={recentActivity}
        keyExtractor={(item, index) => `${item.type}-${index}`}
        renderItem={renderActivityItem}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="film-outline" size={48} color="#666" />
            <Text style={styles.emptyStateText}>No activity yet</Text>
            <Text style={styles.emptyStateSubtext}>Start watching and reviewing movies to see your activity here!</Text>
          </View>
        }
      />
    </View>
  );

  const renderStatsTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Detailed Stats</Text>
        </View>
        
        <View style={styles.statsGrid}>
          <TouchableOpacity 
            style={styles.statCard}
            onPress={onOpenWatchStats}
          >
            <Ionicons name="analytics-outline" size={18} color="#fff" />
            <Text style={styles.statCardTitle}>Watch Stats</Text>
            <Text style={styles.statCardSubtitle}>Detailed analytics</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.statCard}
            onPress={onOpenRatingDistribution}
          >
            <Ionicons name="pie-chart-outline" size={18} color="#fff" />
            <Text style={styles.statCardTitle}>Rating Distribution</Text>
            <Text style={styles.statCardSubtitle}>Your ratings breakdown</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.statCard}
            onPress={onOpenGenres}
          >
            <Ionicons name="list-outline" size={18} color="#fff" />
            <Text style={styles.statCardTitle}>Genre Analysis</Text>
            <Text style={styles.statCardSubtitle}>Your genre preferences</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.statCard}
            onPress={onOpenDirectors}
          >
            <Ionicons name="person-outline" size={18} color="#fff" />
            <Text style={styles.statCardTitle}>Director Stats</Text>
            <Text style={styles.statCardSubtitle}>Your favorite directors</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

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
  const profileUsername = user.username.replace(/^@/, '');
  const userRankObj = leaderboardData.find(u => u.username.toLowerCase() === profileUsername.toLowerCase());
  const userRank = userRankObj ? `#${userRankObj.rank}` : 'N/A';

  // Calculate total hours watched (same logic as LibraryScreen)
  const totalHours = watchedMovies.reduce((total, movie) => {
    if (!movie.runtime) return total;
    const runtimeStr = movie.runtime.toString().toLowerCase();
    let minutes = 0;
    if (runtimeStr.includes('h') && runtimeStr.includes('m')) {
      const hoursMatch = runtimeStr.match(/(\d+)h/);
      const minutesMatch = runtimeStr.match(/(\d+)m/);
      const hours = hoursMatch ? parseInt(hoursMatch[1]) : 0;
      const mins = minutesMatch ? parseInt(minutesMatch[1]) : 0;
      minutes = hours * 60 + mins;
    } else if (runtimeStr.includes('h')) {
      const hoursMatch = runtimeStr.match(/(\d+(?:\.\d+)?)h/);
      const hours = hoursMatch ? parseFloat(hoursMatch[1]) : 0;
      minutes = Math.round(hours * 60);
    } else if (runtimeStr.includes('min')) {
      const minutesMatch = runtimeStr.match(/(\d+)min/);
      minutes = minutesMatch ? parseInt(minutesMatch[1]) : 0;
    } else {
      const numMatch = runtimeStr.match(/(\d+)/);
      minutes = numMatch ? parseInt(numMatch[1]) : 0;
    }
    return total + minutes;
  }, 0);

  return (
    <View style={styles.container}>
      <Header 
        title="Profile" 
        showNotifications={false} 
        showSettings={true}
        onSettingsPress={() => {
          (navigation as any).navigate('SettingsScreen');
        }}
      />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.profileInfo}>
            <Image 
              source={{ uri: user.avatar }} 
              style={styles.avatar}
              resizeMode="cover"
            />
            <View style={styles.profileText}>
              <Text style={styles.displayName}>{user.displayName}</Text>
              <Text style={styles.username}>{user.username}</Text>
                <View style={styles.profileStatsRowLeft}>
                  <View style={styles.profileStatLeft}>
                    <Text style={styles.profileStatNumberLeft}>{user.followers}</Text>
                    <Text style={styles.profileStatLabelLeft}>Followers</Text>
                  </View>
                  <View style={styles.profileStatLeft}>
                    <Text style={styles.profileStatNumberLeft}>{user.following}</Text>
                    <Text style={styles.profileStatLabelLeft}>Following</Text>
                  </View>
                  <TouchableOpacity style={styles.editProfileButtonRow} activeOpacity={0.7}>
                    <Text style={styles.editProfileButtonRowText}>Edit Profile</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.bio}>{user.bio}</Text>
            </View>
          </View>
        </View>

        {/* Divider Line */}
        <View style={{ borderBottomWidth: 1, borderBottomColor: '#222', marginVertical: 16 }} />

        {/* REMOVE streak card and overview stat cards here */}

      </ScrollView>

      {renderTopMoviesModal()}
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
  profileHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  profileInfo: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  avatar: {
    width: 88, // 10% bigger
    height: 88, // 10% bigger
    borderRadius: 8, // Square with slightly rounded corners
    borderWidth: 1, // Add border like movie posters
    borderColor: '#333', // Match movie poster border color
    marginRight: 16,
  },
  profileText: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start', // Left-align all text including bio
  },
  profileTextWithStats: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  followStatsRight: {
    flexDirection: 'row',
    marginTop: 8,
    alignSelf: 'flex-end',
  },
  displayName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  username: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  bio: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'monospace',
    marginTop: 16, // Add more space above the bio
    textAlign: 'left', // Ensure bio is left-aligned
  },
  profileMeta: {
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  metaText: {
    color: '#888',
    fontSize: 14,
    marginLeft: 6,
    fontFamily: 'monospace',
  },
  followStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingRight: 20,
  },
  followItem: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  followNumber: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  followLabel: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  socialLinks: {
    flexDirection: 'row',
    paddingTop: 8,
    paddingBottom: 16,
    paddingLeft: 0,
  },
  socialLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  socialText: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 6,
    fontFamily: 'monospace',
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
  topMoviesSectionContainer: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginTop: 6,
    marginBottom: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  moviePostersSection: {
    padding: 12,
  },
  moviePostersSectionCompact: {
    padding: 8,
    paddingTop: 0,
  },
  statsContainer: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 6,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  dashboardPreviewContainer: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 6,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dashboardTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  dashboardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  dashboardCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#222',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  dashboardCardValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 8,
    fontFamily: 'monospace',
  },
  dashboardCardLabel: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  analyticsSection: {
    marginBottom: 24,
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  overviewCards: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 24,
    marginHorizontal: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },




  moviePostersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginLeft: 0,
    paddingLeft: 0,
  },
  moviePostersTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  expandButton: {
    padding: 4,
  },
  expandButtonText: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  favoriteRankOverlay: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  favoriteRankText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  addFavoriteButton: {
    marginRight: 12,
  },
  addFavoriteOutline: {
    width: 80,
    height: 120,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#333',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(51, 51, 51, 0.1)',
  },
  addFavoriteText: {
    color: '#888',
    fontSize: 10,
    marginTop: 4,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  moviePostersContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 0,
    marginBottom: 18,
    // Remove or adjust any other margin/padding as needed for consistency
  },
  moviePosterItem: {
    marginRight: 12,
  },
  moviePoster: {
    width: 80,
    height: 120,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#333',
  },


  reviewListContainer: {
    gap: 0,
  },
  reviewItemContainer: {
    paddingVertical: 14,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  reviewMovieHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  reviewPosterContainer: {
    alignItems: 'flex-start',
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
  reviewMovieInfo: {
    flex: 1,
    justifyContent: 'center',
    marginLeft: 20,
    marginRight: 8,
  },
  reviewMovieTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '400',
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  reviewYear: {
    color: '#888',
    fontSize: 14,
    marginBottom: 6,
    fontFamily: 'monospace',
  },
  reviewRightColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  reviewRatingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewContent: {
    color: '#ccc',
    fontSize: 15,
    lineHeight: 18,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  editProfileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  editProfileButton: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 28, // Moderate length
    paddingVertical: 12,   // Moderate height
    alignItems: 'center',
    maxWidth: 260,         // Not full width, but longer
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  editProfileText: {
    color: '#fff',
    fontSize: 16,          // Slightly larger than original
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#fff',
  },
  tabText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  activeTabText: {
    color: '#fff',
  },
  tabContent: {
    padding: 20,
  },
  profileStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  statLabel: {
    color: '#ccc',
    fontSize: 8,
    fontFamily: 'monospace',
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  topMoviesContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  topMoviesCard: {
    flex: 1,
    backgroundColor: '#1a1a1a',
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
    backgroundColor: '#1a1a1a',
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
    backgroundColor: '#1a1a1a',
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
    flex: 1,
    backgroundColor: '#111',
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 4,
    borderRadius: 16,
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
  modalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  closeButton: {
    marginRight: 16,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  modalMovieItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  modalMovieRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1a1a1a',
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
  modalMoviePoster: {
    width: 50,
    height: 75,
    borderRadius: 8,
    marginRight: 12,
  },
  modalMovieInfo: {
    flex: 1,
  },
  modalMovieTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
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
  profileStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 18,
    paddingHorizontal: 8,
  },
  profileStatCard: {
    flex: 1,
    backgroundColor: '#181818',
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 6,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: '#333',
  },
  profileStatIcon: {
    marginBottom: 2,
  },
  profileStatNumber: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  profileStatLabel: {
    color: '#aaa',
    fontSize: 12,
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  profileStatsHeader: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 18,
    marginBottom: 10,
    marginLeft: 16,
    fontFamily: 'monospace',
  },
  recentlyWatchedHeader: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 18,
    marginBottom: 10,
    marginLeft: 0,
    fontFamily: 'monospace',
    textAlign: 'left',
  },
  profileMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  profileMetaLeft: {
    flexDirection: 'column',
    flex: 1,
  },
  editProfileButtonMeta: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
    marginLeft: 16,
  },
  profileStatsRowCentered: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  profileStatCentered: {
    alignItems: 'center',
    marginHorizontal: 24, // More spacing for better balance
  },
  profileStatNumberCentered: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  profileStatLabelCentered: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  profileStatsRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  profileStatLeft: {
    alignItems: 'flex-start',
    marginRight: 24,
  },
  profileStatNumberLeft: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  profileStatLabelLeft: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  editProfileButtonRow: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
    marginLeft: 16,
    height: 40,
    justifyContent: 'center',
  },
  editProfileButtonRowText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  followButtonRow: {
    backgroundColor: '#4ECDC4',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
    marginLeft: 16,
    height: 40,
    justifyContent: 'center',
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  followButtonRowText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'monospace',
    textAlign: 'center',
    letterSpacing: 1,
  },
  profileMetaInline: {
    marginTop: 12,
    alignItems: 'flex-start',
  },
  profileMetaText: {
    color: '#888',
    fontSize: 13,
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  profileMetaInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  watchStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 10,
    marginHorizontal: 8,
    marginBottom: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#222',
  },
  watchStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  watchStatNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  watchStatLabel: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  bulkAddButton: {
    backgroundColor: '#111',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 0,
    marginHorizontal: 8,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 4,
    elevation: 1,
  },
  bulkAddButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '400',
    fontFamily: 'monospace',
    textAlign: 'center',
    letterSpacing: 1,
  },
  posterOutlineRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
    paddingLeft: 12,
    paddingRight: 24,
  },
  posterOutline: {
    width: 72,
    height: 108,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#333',
    backgroundColor: 'transparent',
  },
  posterWithInfo: {
    alignItems: 'flex-start',
    width: 72,
    marginHorizontal: 0,
    marginRight: 4,
  },
  posterTitle: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'left',
    fontFamily: 'monospace',
    width: 72,
  },
  posterDirector: {
    color: '#888',
    fontSize: 10,
    marginTop: 1,
    textAlign: 'left',
    fontFamily: 'monospace',
    width: 72,
  },
  statsContainerBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginHorizontal: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  watchStatItemFilled: {
    backgroundColor: '#1a1a1a',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#222',
  },
  streakCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 16,
    marginBottom: 20,
    padding: 20,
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
  },
  streakNumber: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 6,
    marginBottom: 2,
  },
  streakLabel: {
    color: '#ccc',
    fontSize: 8,
    fontWeight: '500',
  },
});

export default ProfileScreen; 