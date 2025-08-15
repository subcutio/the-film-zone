// @ts-nocheck
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary } from '../context/LibraryContext';
import { runtimeToMinutes } from '../utils/runtimeUtils';

interface WatchStatsScreenProps {
  navigation?: {
    goBack: () => void;
  };
}

const WatchStatsScreen: React.FC<WatchStatsScreenProps> = ({ navigation }) => {
  const { library } = useLibrary();
  
  // Get watched movies
  const watchedMovies = library.filter((movie) => movie.isWatched);
  
  // Helper to check if a movie has a real watch date
  const hasRealWatchDate = (movie: any) => movie.watchedDates && movie.watchedDates.length > 0 && movie.watchedDates?.[0];
  
  // Get all movies with real watch dates for distribution calculations
  const moviesWithRealDates = watchedMovies.filter(hasRealWatchDate);
  
  const FILTERS = [
    { key: 'week', label: 'This Week' },
    { key: 'month', label: 'This Month' },
    { key: 'year', label: 'This Year' },
    { key: 'recent', label: 'Recent Activity' },
    { key: 'all', label: 'All Time' },
  ];

  const [activeFilter, setActiveFilter] = React.useState('week');

  // Filtered movies for stats
  let filteredMovies = watchedMovies;
  if (activeFilter === 'week') {
    filteredMovies = watchedMovies.filter(movie => {
      if (!hasRealWatchDate(movie)) return false;
      const watchDate = new Date(movie.watchedDates?.[0]);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - watchDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    });
  } else if (activeFilter === 'month') {
    filteredMovies = watchedMovies.filter(movie => {
      if (!hasRealWatchDate(movie)) return false;
      const watchDate = new Date(movie.watchedDates?.[0]);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - watchDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 30;
    });
  } else if (activeFilter === 'year') {
    filteredMovies = watchedMovies.filter(movie => {
      if (!hasRealWatchDate(movie)) return false;
      const watchDate = new Date(movie.watchedDates?.[0]);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - watchDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 365;
    });
  } else if (activeFilter === 'recent') {
    filteredMovies = [...watchedMovies].sort((a, b) => {
      // Sort by watchedDates[0] if present, else dateAdded
      const aDate = hasRealWatchDate(a) ? new Date(a.watchedDates?.[0]) : new Date(a.dateAdded);
      const bDate = hasRealWatchDate(b) ? new Date(b.watchedDates?.[0]) : new Date(b.dateAdded);
      return bDate.getTime() - aDate.getTime();
    });
  } // 'all' just uses all watchedMovies

  // Stats for filteredMovies
  
  const thisWeek = filteredMovies.length > 0 ? 
    filteredMovies.filter(movie => {
      if (!hasRealWatchDate(movie)) return false;
      const watchDate = new Date(movie.watchedDates?.[0]);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - watchDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    }).length : 0;
  
  const thisMonth = moviesWithRealDates.filter(movie => {
    const watchDate = new Date(movie.watchedDates?.[0]);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - watchDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30;
  }).length;
  
  const thisYear = filteredMovies.length > 0 ? 
    filteredMovies.filter(movie => {
      if (!hasRealWatchDate(movie)) return false;
      const watchDate = new Date(movie.watchedDates?.[0]);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - watchDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 365;
    }).length : 0;
  
  // Calculate monthly distribution
  const monthlyStats: { [key: string]: number } = {};
  moviesWithRealDates.forEach(movie => {
    const date = new Date(movie.watchedDates?.[0]);
    // Check if date is valid
    if (!isNaN(date.getTime()) && date.toString() !== 'Invalid Date') {
      const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      monthlyStats[monthYear] = (monthlyStats[monthYear] || 0) + 1;
    } else {
      // Handle invalid dates by grouping them as "No Date"
      monthlyStats['No Date'] = (monthlyStats['No Date'] || 0) + 1;
    }
  });
  
  const sortedMonths = Object.entries(monthlyStats)
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime());
  
  // Calculate daily distribution
  const dailyStats: { [key: string]: number } = {};
  moviesWithRealDates.forEach(movie => {
    const date = new Date(movie.watchedDates?.[0]);
    // Check if date is valid
    if (!isNaN(date.getTime()) && date.toString() !== 'Invalid Date') {
      const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });
      dailyStats[dayOfWeek] = (dailyStats[dayOfWeek] || 0) + 1;
    } else {
      // Handle invalid dates by grouping them as "No Date"
      dailyStats['No Date'] = (dailyStats['No Date'] || 0) + 1;
    }
  });
  
  const sortedDays = Object.entries(dailyStats)
    .sort(([,a], [,b]) => b - a);

  // Calculate time distribution
  const timeStats: { [key: string]: number } = {};
  moviesWithRealDates.forEach(movie => {
    const date = new Date(movie.watchedDates?.[0]);
    // Check if date is valid
    if (!isNaN(date.getTime()) && date.toString() !== 'Invalid Date') {
      const hour = date.getHours();
      
      // Categorize time periods
      let timePeriod = '';
      if (hour >= 6 && hour < 12) {
        timePeriod = 'Morning (6AM-12PM)';
      } else if (hour >= 12 && hour < 17) {
        timePeriod = 'Afternoon (12PM-5PM)';
      } else if (hour >= 17 && hour < 21) {
        timePeriod = 'Evening (5PM-9PM)';
      } else if (hour >= 21 || hour < 6) {
        timePeriod = 'Night (9PM-6AM)';
      }
      
      timeStats[timePeriod] = (timeStats[timePeriod] || 0) + 1;
    } else {
      // Handle invalid dates by grouping them as "No Date"
      timeStats['No Date'] = (timeStats['No Date'] || 0) + 1;
    }
  });
  
  const sortedTimes = Object.entries(timeStats)
    .sort(([,a], [,b]) => b - a);

  // Calculate total hours watched (all watches)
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
    return total + (minutes * watchCount);
  }, 0);
  const totalHours = totalMinutesWatched / 60;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Watch Stats</Text>
        <View style={styles.headerSpacer} />
      </View>
      
      {/* Content */}
      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.headerContent}>
            <View style={styles.headerIconContainer}>
              <Ionicons name="time-outline" size={32} color="#fff" />
            </View>
            <Text style={styles.headerMainText}>Your Watch Activity</Text>
            <Text style={styles.headerSubText}>
              Track your movie watching patterns and discover your viewing habits over time
            </Text>
            {/* Filter Buttons */}
            {/* The filter buttons row is removed */}
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{watchedMovies.length}</Text>
                <Text style={styles.statLabel}>Movies</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{totalHours.toFixed(1)}</Text>
                <Text style={styles.statLabel}>Hours Watched</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Time Period Stats */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Watch Activity</Text>
          <View style={styles.overviewCards}>
            <View style={styles.statCard}>
              <Ionicons name="trending-up-outline" size={24} color="#fff" />
              <Text style={styles.statNumber}>{thisWeek}</Text>
              <Text style={styles.statLabel}>This Week</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="calendar-outline" size={24} color="#fff" />
              <Text style={styles.statNumber}>{thisMonth}</Text>
              <Text style={styles.statLabel}>This Month</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="infinite-outline" size={24} color="#fff" />
              <Text style={styles.statNumber}>{watchedMovies.length}</Text>
              <Text style={styles.statLabel}>All Time</Text>
            </View>
          </View>
        </View>

        {/* Monthly Distribution */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Monthly Distribution</Text>
          <View style={styles.topList}>
            {sortedMonths.map(([month, count], index) => (
              <View key={month} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{month}</Text>
                <Text style={styles.topListCount}>{count} movies</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Daily Distribution */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Favorite Days</Text>
          <View style={styles.topList}>
            {sortedDays.map(([day, count], index) => (
              <View key={day} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{day}</Text>
                <Text style={styles.topListCount}>{count} movies</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Time Distribution */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Favorite Times</Text>
          <View style={styles.topList}>
            {sortedTimes.map(([timePeriod, count], index) => (
              <View key={timePeriod} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{timePeriod}</Text>
                <Text style={styles.topListCount}>{count} movies</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recent Watches */}
        <View style={styles.analyticsSection}>
                      <Text style={styles.sectionTitle}>Recently Logged</Text>
          <View style={styles.topList}>
            {filteredMovies
              .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
              .slice(0, 5)
              .map((movie, index) => (
                <View key={movie.id} style={styles.topListItem}>
                  <Text style={styles.topListRank}>#{index + 1}</Text>
                  <Text style={styles.topListName}>{movie.title}</Text>
                  <Text style={styles.topListCount}>
                    {new Date(movie.dateAdded).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </Text>
                </View>
              ))}
          </View>
        </View>
      </ScrollView>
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
    marginLeft: 16,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  headerSection: {
    backgroundColor: '#111',
    paddingHorizontal: 16,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerContent: {
    alignItems: 'center',
  },
  headerIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerMainText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  headerSubText: {
    color: '#888',
    fontSize: 16,
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  statLabel: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#333',
    marginHorizontal: 16,
  },
  analyticsSection: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    fontFamily: 'monospace',
    marginBottom: 16,
  },
  overviewCards: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  topList: {
    gap: 12,
  },
  topListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  topListRank: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    width: 40,
  },
  topListName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'monospace',
    flex: 1,
  },
  topListCount: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
  },
});

export default WatchStatsScreen; 