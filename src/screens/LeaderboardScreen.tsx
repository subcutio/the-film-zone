import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUsers } from '../context/UsersContext';
import { useUserProfile } from '../context/UserProfileContext';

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
  const { allUsers, loading } = useUsers();
  const { userProfile } = useUserProfile();

  // Create real leaderboard data from actual users
  const leaderboardData = useMemo(() => {
    if (!allUsers || allUsers.length === 0) {
      return [];
    }

    // Create leaderboard entries from real user data
    const leaderboardEntries: LeaderboardUser[] = allUsers.map(user => ({
      id: user.uid,
      username: user.username,
      movieCount: user.watchedMovies ? user.watchedMovies.length : 0,
      rank: 0, // Will be calculated below
      isCurrentUser: user.uid === userProfile?.uid
    }));

    // Sort by movie count (descending) and assign ranks
    leaderboardEntries.sort((a, b) => b.movieCount - a.movieCount);
    leaderboardEntries.forEach((entry, index) => {
      entry.rank = index + 1;
    });

    return leaderboardEntries;
  }, [allUsers, userProfile?.uid]);

  // Get top 20 users
  const top20Leaderboard = leaderboardData.slice(0, 20);

  // Get current user's position
  const currentUserPosition = leaderboardData.find(user => user.isCurrentUser);

  // Calculate stats
  const totalUsers = leaderboardData.length;
  const topScore = leaderboardData.length > 0 ? leaderboardData[0].movieCount : 0;
  const currentUserRank = currentUserPosition ? currentUserPosition.rank : totalUsers;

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
                <Text style={styles.statNumber}>{totalUsers}</Text>
                <Text style={styles.statLabel}>Users</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{topScore}</Text>
                <Text style={styles.statLabel}>Top Score</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{currentUserRank}</Text>
                <Text style={styles.statLabel}>Your Rank</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Leaderboard List */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Top Collectors</Text>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#4ECDC4" />
              <Text style={styles.loadingText}>Loading leaderboard...</Text>
            </View>
          ) : leaderboardData.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="trophy-outline" size={64} color="#666" style={{ marginBottom: 16 }} />
              <Text style={styles.emptyTitle}>No users yet</Text>
              <Text style={styles.emptyText}>Be the first to join the leaderboard!</Text>
            </View>
          ) : (
            <View style={styles.leaderboardList}>
              {top20Leaderboard.map(renderLeaderboardItem)}
              {/* Show current user if not in top 20 */}
              {currentUserPosition && currentUserPosition.rank > 20 && (
                <>
                  <View style={styles.separator}>
                    <Text style={styles.separatorText}>Your Position</Text>
                  </View>
                  {renderLeaderboardItem(currentUserPosition)}
                </>
              )}
            </View>
          )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#888',
    fontSize: 16,
    marginTop: 16,
    fontFamily: 'monospace',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  emptyText: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  separator: {
    alignItems: 'center',
    marginVertical: 16,
  },
  separatorText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    fontFamily: 'monospace',
  },
});

export default LeaderboardScreen; 