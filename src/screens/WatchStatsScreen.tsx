// @ts-nocheck
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary } from '../context/LibraryContext';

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
  const uniqueDays = new Set(filteredMovies
    .filter(hasRealWatchDate)
    .map(m => new Date(m.watchedDates?.[0]).toDateString())
  ).size;
  const avgDaysAgo = filteredMovies.length > 0 ? 
    Math.round(filteredMovies.reduce((total, movie) => {
      const dateStr = hasRealWatchDate(movie) ? movie.watchedDates?.[0] : movie.dateAdded;
      const watchDate = new Date(dateStr as any);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - watchDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return total + diffDays;
    }, 0) / filteredMovies.length) : 0;
  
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
    const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    monthlyStats[monthYear] = (monthlyStats[monthYear] || 0) + 1;
  });
  
  const sortedMonths = Object.entries(monthlyStats)
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime());
  
  // Calculate daily distribution
  const dailyStats: { [key: string]: number } = {};
  moviesWithRealDates.forEach(movie => {
    const date = new Date(movie.watchedDates?.[0]);
    const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });
    dailyStats[dayOfWeek] = (dailyStats[dayOfWeek] || 0) + 1;
  });
  
  const sortedDays = Object.entries(dailyStats)
    .sort(([,a], [,b]) => b - a);

  // Calculate time distribution
  const timeStats: { [key: string]: number } = {};
  moviesWithRealDates.forEach(movie => {
    const date = new Date(movie.watchedDates?.[0]);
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
  });
  
  const sortedTimes = Object.entries(timeStats)
    .sort(([,a], [,b]) => b - a);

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
                <Text style={styles.statNumber}>{uniqueDays}</Text>
                <Text style={styles.statLabel}>Days</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{avgDaysAgo}</Text>
                <Text style={styles.statLabel}>Avg Days Ago</Text>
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
          <Text style={styles.sectionTitle}>Recent Watches</Text>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
    paddingBottom: 100, // Add space for bottom navigation
  },
  // Header Section Styles
  headerSection: {
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 20,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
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
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubText: {
    color: '#ccc',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 16,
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
  },
  overviewCards: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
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
});

export default WatchStatsScreen; 