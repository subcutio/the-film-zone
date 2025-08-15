import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface LeaderboardScreenProps {
  navigation: any;
}

interface LeaderboardUser {
  id: string;
  username: string;
  movieCount: number;
  rank: number;
  isCurrentUser: boolean;
}

const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({ navigation }) => {
  // Mock leaderboard data with top 20 users - matching the dashboard order
  const top20Leaderboard: LeaderboardUser[] = [
    { id: '1', username: 'MovieMaster', movieCount: 847, rank: 1, isCurrentUser: false },
    { id: '2', username: 'CinemaLover', movieCount: 723, rank: 2, isCurrentUser: false },
    { id: '3', username: 'FilmBuff', movieCount: 689, rank: 3, isCurrentUser: false },
    { id: '4', username: 'ScreenTime', movieCount: 542, rank: 4, isCurrentUser: false },
    { id: '5', username: 'ReelLife', movieCount: 498, rank: 5, isCurrentUser: false },
    { id: '6', username: 'Cinephile', movieCount: 456, rank: 6, isCurrentUser: false },
    { id: '7', username: 'MovieGoer', movieCount: 423, rank: 7, isCurrentUser: false },
    { id: '8', username: 'FilmFanatic', movieCount: 398, rank: 8, isCurrentUser: false },
    { id: '9', username: 'CinemaCritic', movieCount: 367, rank: 9, isCurrentUser: false },
    { id: '10', username: 'ReelReviewer', movieCount: 345, rank: 10, isCurrentUser: false },
    { id: '11', username: 'cinemafan', movieCount: 445, rank: 11, isCurrentUser: false },
    { id: '12', username: 'filmwatcher', movieCount: 423, rank: 12, isCurrentUser: false },
    { id: '13', username: 'moviecollector', movieCount: 398, rank: 13, isCurrentUser: false },
    { id: '14', username: 'cinemareviewer', movieCount: 376, rank: 14, isCurrentUser: false },
    { id: '15', username: 'filmlover', movieCount: 354, rank: 15, isCurrentUser: false },
    { id: '16', username: 'movieenthusiast', movieCount: 332, rank: 16, isCurrentUser: false },
    { id: '17', username: 'cinemacritic2', movieCount: 298, rank: 17, isCurrentUser: false },
    { id: '18', username: 'filmfan', movieCount: 276, rank: 18, isCurrentUser: false },
    { id: '19', username: 'moviewatcher2', movieCount: 254, rank: 19, isCurrentUser: false },
    { id: '20', username: 'cinemalover2', movieCount: 234, rank: 20, isCurrentUser: false },
  ];

  // Your position at #44
  const yourPosition: LeaderboardUser = {
    id: '44',
    username: 'christiandwarica',
    movieCount: 187,
    rank: 44,
    isCurrentUser: true
  };

  const getTrophyIcon = (rank: number) => {
    switch (rank) {
      case 1: return { name: 'trophy', color: '#FFD700' }; // Gold
      case 2: return { name: 'medal', color: '#C0C0C0' }; // Silver
      case 3: return { name: 'ribbon', color: '#CD7F32' }; // Bronze
      default: return { name: 'star', color: '#4ECDC4' };
    }
  };

  const getWatchedWithIcon = (watchedWith: string) => {
    switch (watchedWith) {
      case 'alone': return 'person-outline';
      case 'partner': return 'heart-outline';
      case 'friends': return 'people-outline';
      case 'family': return 'home-outline';
      case 'date': return 'rose-outline';
      default: return 'person-outline';
    }
  };

  const getWatchedWithColor = (watchedWith: string) => {
    switch (watchedWith) {
      case 'alone': return '#666';
      case 'partner': return '#FF6B6B';
      case 'friends': return '#4ECDC4';
      case 'family': return '#FFD93D';
      case 'date': return '#FF8E8E';
      default: return '#666';
    }
  };

  const renderLeaderboardItem = (user: LeaderboardUser) => (
    <View key={user.id} style={[
      styles.leaderboardItem,
      user.isCurrentUser && styles.currentUserItem
    ]}>
      <View style={styles.rankSection}>
        <Ionicons 
          name={getTrophyIcon(user.rank).name as any} 
          size={20} 
          color={getTrophyIcon(user.rank).color} 
        />
        <Text style={styles.rankText}>#{user.rank}</Text>
      </View>
      
      <View style={styles.userInfo}>
        <View style={styles.usernameSection}>
          <Text style={[
            styles.username,
            user.isCurrentUser && styles.currentUsername
          ]}>
            {user.isCurrentUser ? '⭐ ' : ''}@{user.username.replace(/^@/, '')}
          </Text>
          {user.isCurrentUser && (
            <Text style={styles.currentUserLabel}>You</Text>
          )}
        </View>
        <Text style={styles.movieCount}>{user.movieCount} movies</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Global Leaderboard</Text>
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
              <Ionicons name="trophy-outline" size={32} color="#fff" />
            </View>
            <Text style={styles.headerMainText}>Global Rankings</Text>
            <Text style={styles.headerSubText}>
              Compete with movie lovers worldwide and see where you rank among the top collectors
            </Text>
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>1M+</Text>
                <Text style={styles.statLabel}>Users</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>847</Text>
                <Text style={styles.statLabel}>Top Score</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>20</Text>
                <Text style={styles.statLabel}>Your Rank</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Leaderboard List */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Top Collectors</Text>
          <View style={styles.leaderboardList}>
            {top20Leaderboard.map(renderLeaderboardItem)}
            {renderLeaderboardItem(yourPosition)}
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
  leaderboardList: {
    gap: 12,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  currentUserItem: {
    backgroundColor: '#333',
    borderColor: '#fff',
    borderWidth: 1,
  },
  rankSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 60,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  rankText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  usernameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  username: {
    color: '#ccc',
    fontSize: 16,
    fontWeight: '600',
  },
  currentUsername: {
    color: '#fff',
    fontWeight: 'bold',
  },
  currentUserLabel: {
    color: '#4ECDC4',
    fontSize: 12,
    fontWeight: '500',
    backgroundColor: 'rgba(78, 205, 196, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  movieCount: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default LeaderboardScreen; 