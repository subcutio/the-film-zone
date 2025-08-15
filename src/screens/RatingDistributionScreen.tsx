import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary } from '../context/LibraryContext';

interface RatingDistributionScreenProps {
  navigation?: {
    goBack: () => void;
  };
}

const RatingDistributionScreen: React.FC<RatingDistributionScreenProps> = ({ navigation }) => {
  const { library } = useLibrary();
  
  // Get watched movies
  const watchedMovies = library.filter((movie) => movie.isWatched);
  
  // Calculate rating counts - match the same logic as LibraryScreen
  const ratingCounts = {
    loved: watchedMovies.filter(movie => movie.rating === 'loved' || movie.wouldRecommend === 'loved').length,
    liked: watchedMovies.filter(movie => movie.rating === 'liked' || movie.wouldRecommend === 'liked').length,
    disliked: watchedMovies.filter(movie => movie.rating === 'disliked' || movie.wouldRecommend === 'disliked').length,
  };
  
  // Calculate percentages
  const totalWatched = watchedMovies.length;
  const lovedPercentage = totalWatched > 0 ? Math.round((ratingCounts.loved / totalWatched) * 100) : 0;
  const likedPercentage = totalWatched > 0 ? Math.round((ratingCounts.liked / totalWatched) * 100) : 0;
  const dislikedPercentage = totalWatched > 0 ? Math.round((ratingCounts.disliked / totalWatched) * 100) : 0;
  
  // Get movies by rating for detailed view - match the same logic as LibraryScreen
  const lovedMovies = watchedMovies.filter(movie => movie.rating === 'loved' || movie.wouldRecommend === 'loved');
  const likedMovies = watchedMovies.filter(movie => movie.rating === 'liked' || movie.wouldRecommend === 'liked');
  const dislikedMovies = watchedMovies.filter(movie => movie.rating === 'disliked' || movie.wouldRecommend === 'disliked');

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
        <Text style={styles.headerTitle}>Rating Distribution</Text>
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
              <Ionicons name="stats-chart-outline" size={32} color="#fff" />
            </View>
            <Text style={styles.headerMainText}>Your Ratings</Text>
            <Text style={styles.headerSubText}>
              Discover your movie rating patterns and see how you've rated your watched collection
            </Text>
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{totalWatched}</Text>
                <Text style={styles.statLabel}>Movies</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{lovedPercentage}%</Text>
                <Text style={styles.statLabel}>Loved</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{likedPercentage}%</Text>
                <Text style={styles.statLabel}>Liked</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Overall Distribution */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Overall Distribution</Text>
          <View style={styles.ratingBars}>
            <View style={styles.ratingBar}>
              <View style={styles.ratingBarLabel}>
                <Ionicons name="heart" size={16} color="#FF6B6B" />
                <Text style={styles.ratingBarText}>Loved</Text>
              </View>
              <View style={styles.ratingBarContainer}>
                <View style={[styles.ratingBarStroke, { width: `${lovedPercentage}%`, backgroundColor: '#FF6B6B' }]} />
              </View>
              <Text style={styles.ratingBarCount}>{ratingCounts.loved}</Text>
            </View>
            <View style={styles.ratingBar}>
              <View style={styles.ratingBarLabel}>
                <Ionicons name="thumbs-up" size={16} color="#4ECDC4" />
                <Text style={styles.ratingBarText}>Liked</Text>
              </View>
              <View style={styles.ratingBarContainer}>
                <View style={[styles.ratingBarStroke, { width: `${likedPercentage}%`, backgroundColor: '#4ECDC4' }]} />
              </View>
              <Text style={styles.ratingBarCount}>{ratingCounts.liked}</Text>
            </View>
            <View style={styles.ratingBar}>
              <View style={styles.ratingBarLabel}>
                <Ionicons name="thumbs-down" size={16} color="#95A5A6" />
                <Text style={styles.ratingBarText}>Disliked</Text>
              </View>
              <View style={styles.ratingBarContainer}>
                <View style={[styles.ratingBarStroke, { width: `${dislikedPercentage}%`, backgroundColor: '#95A5A6' }]} />
              </View>
              <Text style={styles.ratingBarCount}>{ratingCounts.disliked}</Text>
            </View>
          </View>
        </View>

        {/* Loved Movies */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Loved Movies ({ratingCounts.loved})</Text>
          <View style={styles.topList}>
            {lovedMovies.map((movie, index) => (
              <View key={movie.id} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{movie.title}</Text>
                <Text style={styles.topListCount}>{movie.year}</Text>
              </View>
            ))}
            {lovedMovies.length === 0 && (
              <Text style={styles.emptyText}>No loved movies yet</Text>
            )}
          </View>
        </View>

        {/* Liked Movies */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Liked Movies ({ratingCounts.liked})</Text>
          <View style={styles.topList}>
            {likedMovies.map((movie, index) => (
              <View key={movie.id} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{movie.title}</Text>
                <Text style={styles.topListCount}>{movie.year}</Text>
              </View>
            ))}
            {likedMovies.length === 0 && (
              <Text style={styles.emptyText}>No liked movies yet</Text>
            )}
          </View>
        </View>

        {/* Disliked Movies */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Disliked Movies ({ratingCounts.disliked})</Text>
          <View style={styles.topList}>
            {dislikedMovies.map((movie, index) => (
              <View key={movie.id} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{movie.title}</Text>
                <Text style={styles.topListCount}>{movie.year}</Text>
              </View>
            ))}
            {dislikedMovies.length === 0 && (
              <Text style={styles.emptyText}>No disliked movies yet</Text>
            )}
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
  ratingBars: {
    gap: 15,
  },
  ratingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  ratingBarLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 80,
  },
  ratingBarText: {
    color: '#fff',
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  ratingBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    marginHorizontal: 15,
  },
  ratingBarStroke: {
    height: '100%',
    borderRadius: 4,
  },
  ratingBarCount: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    minWidth: 30,
    textAlign: 'right',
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
  emptyText: {
    color: '#666',
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 16,
  },
});

export default RatingDistributionScreen; 