import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  StatusBar,
  ScrollView,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mockUsers } from '../utils/mockData';
import { useFollow } from '../context/FollowContext';
import { useUserProfile } from '../context/UserProfileContext';
import { auth, db } from '../config/firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

interface FollowersFollowingScreenProps {
  onBack?: () => void;
  initialTab?: 'followers' | 'following';
  onPressUser?: (user: any) => void;
  selectedUser?: any; // User whose followers/following we're viewing
}

export const FollowersFollowingScreen: React.FC<FollowersFollowingScreenProps> = ({ 
  onBack, 
  initialTab = 'followers',
  onPressUser,
  selectedUser
}) => {
  const [activeTab, setActiveTab] = useState<'followers' | 'following'>(initialTab);
  const { followedUsers, followers, unfollowUser, followUser, isFollowing } = useFollow();
  const { userProfile } = useUserProfile();
  const [actualFollowing, setActualFollowing] = useState<any[]>([]);
  const [actualFollowers, setActualFollowers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);



  // Determine which user's data to show
  const targetUser = selectedUser || userProfile;

  // Data fetching function
  const fetchUserData = async (isRefreshing = false) => {
    if (isRefreshing) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    
    try {
      // Determine which user's data to fetch
      const isCurrentUser = !selectedUser || (selectedUser && userProfile && selectedUser.username === userProfile.username);
      let userIds = { followed: [], followers: [] };
      
      if (isCurrentUser) {
        // Use FollowContext data for current user
        userIds.followed = Array.from(followedUsers);
        userIds.followers = Array.from(followers);
      } else if (targetUser?.id) {
        // Fetch data for another user
        const userRef = doc(db, 'users', targetUser.id);
        const userDoc = await getDoc(userRef);
        if (userDoc.exists()) {
          const userData = userDoc.data();
          userIds.followed = userData.followedUsers || [];
          userIds.followers = userData.followers || [];
        }
      }
      
      // Fetch user data for both followed and followers
      const fetchUserById = async (userId: string) => {
        try {
          const userRef = doc(db, 'users', userId);
          const userDoc = await getDoc(userRef);
          if (userDoc.exists()) {
            const userData = userDoc.data();
                          return {
                id: userId,
                uid: userId, // Add uid for navigation compatibility
                username: userData.username,
                displayName: userData.displayName || userData.username,
                bio: userData.bio || '',
                location: userData.location || '',
                avatar: userData.profilePicture || 'green',
                verified: userData.verified || false,
                followersCount: userData.followersCount || 0,
                followingCount: userData.followingCount || 0,
                instagram: userData.instagram || '',
                twitter: userData.twitter || '',
                joinDate: userData.joinDate || '',
              };
          }
          return null;
        } catch (error) {
          console.error('Error fetching user:', error);
          return null;
        }
      };
      
      // Fetch all user data in parallel
      const [followingUsersData, followerUsersData] = await Promise.all([
        Promise.all(userIds.followed.map(fetchUserById)),
        Promise.all(userIds.followers.map(fetchUserById))
      ]);
      
      // Filter out null values and set state
      const filteredFollowing = followingUsersData.filter(user => user !== null);
      const filteredFollowers = followerUsersData.filter(user => user !== null);
      
      setActualFollowing(filteredFollowing);
      setActualFollowers(filteredFollowers);
      
    } catch (error) {
      console.error('Error fetching user data:', error);
      setActualFollowing([]);
      setActualFollowers([]);
    } finally {
      if (isRefreshing) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchUserData();
  }, [followedUsers, followers, selectedUser, userProfile, targetUser]);

  // Refresh function
  const onRefresh = () => {
    fetchUserData(true);
  };

  const renderUserItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.userItem}
      onPress={() => {
        console.log('User item pressed:', item);
        console.log('onPressUser function:', onPressUser);
        onPressUser?.(item);
      }}
    >
      <View style={styles.userContent}>
        {item.avatar === 'green' ? (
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
        {item.username !== userProfile.username && (
          <TouchableOpacity
            style={[
              styles.followButton,
              isFollowing(item.id) && styles.followingButton
            ]}
            onPress={() => {
              if (isFollowing(item.id)) {
                Alert.alert(
                  'Unfollow User',
                  `Are you sure you want to unfollow @${item.username}?`,
                  [
                    {
                      text: 'Cancel',
                      style: 'cancel',
                    },
                    {
                      text: 'Unfollow',
                      style: 'destructive',
                      onPress: () => unfollowUser(item.id, item.username),
                    },
                  ]
                );
              } else {
                followUser(item.id, item.username);
              }
            }}
          >
            <Text style={[
              styles.followButtonText,
              isFollowing(item.id) && styles.followingButtonText
            ]}>
              {isFollowing(item.id) ? 'FOLLOWING' : 'FOLLOW'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <Ionicons 
        name={activeTab === 'followers' ? 'people-outline' : 'person-add-outline'} 
        size={64} 
        color="#666" 
      />
      <Text style={styles.emptyStateTitle}>
        {activeTab === 'followers' ? 'No Followers Yet' : 'Not Following Anyone'}
      </Text>
      <Text style={styles.emptyStateSubtitle}>
        {activeTab === 'followers' 
          ? "When people follow you, you'll see them here"
          : "People you follow will appear here"
        }
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {activeTab === 'followers' ? 'Followers' : 'Following'}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Loading State */}
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {activeTab === 'followers' ? 'Followers' : 'Following'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tab Buttons */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'followers' && styles.activeTabButton]}
          onPress={() => setActiveTab('followers')}
        >
          <Text style={[styles.tabText, activeTab === 'followers' && styles.activeTabText]}>
            Followers ({actualFollowers.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'following' && styles.activeTabButton]}
          onPress={() => setActiveTab('following')}
        >
          <Text style={[styles.tabText, activeTab === 'following' && styles.activeTabText]}>
            Following ({actualFollowing.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* User List */}
      <FlatList
        data={activeTab === 'followers' ? actualFollowers : actualFollowing}
        renderItem={renderUserItem}
        keyExtractor={(item) => item.id}
        style={styles.userList}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.userListContent,
          (activeTab === 'followers' ? actualFollowers : actualFollowing).length === 0 && styles.emptyContentContainer
        ]}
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
    fontFamily: 'monospace',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    backgroundColor: '#000',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
    marginHorizontal: 4,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#333',
  },
  activeTabButton: {
    backgroundColor: '#333',
    borderColor: '#666',
  },
  tabText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  activeTabText: {
    color: '#fff',
  },
  userList: {
    flex: 1,
  },
  userListContent: {
    paddingBottom: 20,
  },
  userItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  userContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  userDisplayName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginRight: 4,
  },
  userUsername: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  userStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userStatText: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  followButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  followingButton: {
    backgroundColor: 'transparent',
    borderColor: '#333',
  },
  followButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    fontFamily: 'monospace',
  },
  followingButtonText: {
    color: '#fff',
  },
  emptyContentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
    marginTop: -40,
  },
  emptyStateTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    color: '#666',
    fontSize: 14,
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
  },
});