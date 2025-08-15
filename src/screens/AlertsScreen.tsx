import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { User } from '../types';

interface AlertsScreenProps {
  onTabPress?: (tab: string) => void;
}

interface Notification {
  id: string;
  type: 'follow' | 'like_post' | 'like_comment' | 'comment' | 'reply';
  user: User;
  timestamp: string;
  postContent?: string;
  commentContent?: string;
  isRead: boolean;
}

const mockNotifications: Notification[] = [
  {
    id: '1',
    type: 'follow',
    user: {
      id: 'user1',
      username: 'moviebuff2024',
      displayName: 'Movie Buff',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      verified: true,
      followersCount: 1234,
      followingCount: 567,
    },
    timestamp: '2m',
    isRead: false,
  },
  {
    id: '2',
    type: 'like_post',
    user: {
      id: 'user2',
      username: 'cinemalover',
      displayName: 'Cinema Lover',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
      verified: false,
      followersCount: 890,
      followingCount: 234,
    },
    timestamp: '5m',
    postContent: 'Just watched Oppenheimer and wow...',
    isRead: false,
  },
  {
    id: '3',
    type: 'comment',
    user: {
      id: 'user3',
      username: 'filmcritic',
      displayName: 'Film Critic',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
      verified: true,
      followersCount: 5678,
      followingCount: 123,
    },
    timestamp: '12m',
    postContent: 'Barbie was surprisingly deep...',
    isRead: true,
  },
  {
    id: '4',
    type: 'reply',
    user: {
      id: 'user4',
      username: 'movienerd',
      displayName: 'Movie Nerd',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
      verified: false,
      followersCount: 456,
      followingCount: 789,
    },
    timestamp: '1h',
    commentContent: 'I totally agree with your point!',
    isRead: true,
  },
  {
    id: '5',
    type: 'like_comment',
    user: {
      id: 'user5',
      username: 'blockbusterfan',
      displayName: 'Blockbuster Fan',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
      verified: false,
      followersCount: 2345,
      followingCount: 456,
    },
    timestamp: '2h',
    commentContent: 'This movie changed my life!',
    isRead: true,
  },
  {
    id: '6',
    type: 'like_post',
    user: {
      id: 'user6',
      username: 'cinephile',
      displayName: 'Cinephile',
      avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
      verified: false,
      followersCount: 1200,
      followingCount: 300,
    },
    timestamp: '3h',
    postContent: 'Loved the cinematography in Dune!',
    isRead: false,
  },
  {
    id: '7',
    type: 'comment',
    user: {
      id: 'user7',
      username: 'moviefanatic',
      displayName: 'Movie Fanatic',
      avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
      verified: true,
      followersCount: 2100,
      followingCount: 800,
    },
    timestamp: '4h',
    postContent: 'The soundtrack was amazing!',
    isRead: true,
  },
  {
    id: '8',
    type: 'reply',
    user: {
      id: 'user8',
      username: 'classicbuff',
      displayName: 'Classic Buff',
      avatar: 'https://randomuser.me/api/portraits/men/45.jpg',
      verified: false,
      followersCount: 900,
      followingCount: 400,
    },
    timestamp: '5h',
    commentContent: 'Old movies are the best!',
    isRead: true,
  },
  {
    id: '9',
    type: 'like_comment',
    user: {
      id: 'user9',
      username: 'oscarlady',
      displayName: 'Oscar Lady',
      avatar: 'https://randomuser.me/api/portraits/women/65.jpg',
      verified: true,
      followersCount: 3000,
      followingCount: 1000,
    },
    timestamp: '6h',
    commentContent: 'Congrats to all the winners!',
    isRead: true,
  },
  {
    id: '10',
    type: 'follow',
    user: {
      id: 'user10',
      username: 'indiefilm',
      displayName: 'Indie Film',
      avatar: 'https://randomuser.me/api/portraits/men/77.jpg',
      verified: false,
      followersCount: 500,
      followingCount: 200,
    },
    timestamp: '7h',
    isRead: true,
  },
  {
    id: '11',
    type: 'follow',
    user: {
      id: 'user11',
      username: 'movielover88',
      displayName: 'Movie Lover',
      avatar: 'https://randomuser.me/api/portraits/men/11.jpg',
      verified: false,
      followersCount: 800,
      followingCount: 150,
    },
    timestamp: '8h',
    isRead: false,
  },
  {
    id: '14',
    type: 'follow',
    user: {
      id: 'user14',
      username: 'reelcritic',
      displayName: 'Reel Critic',
      avatar: 'https://randomuser.me/api/portraits/men/14.jpg',
      verified: true,
      followersCount: 2000,
      followingCount: 500,
    },
    timestamp: '11h',
    isRead: false,
  },
];

// Helper to convert timestamp string to minutes for sorting
function timestampToMinutes(ts: string) {
  if (ts.endsWith('m')) return parseInt(ts) || 0;
  if (ts.endsWith('h')) return (parseInt(ts) || 0) * 60;
  if (ts.endsWith('d')) return (parseInt(ts) || 0) * 1440;
  return 999999; // fallback for unknown
}

// Sort notifications by recency (most recent first)
const sortedNotifications = [...mockNotifications].sort((a, b) => {
  return timestampToMinutes(a.timestamp) - timestampToMinutes(b.timestamp);
});

export const AlertsScreen: React.FC<AlertsScreenProps> = ({ onTabPress }) => {
  const [notifications, setNotifications] = useState<Notification[]>(sortedNotifications);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setRefreshing(false);
    }, 1200);
  }, []);

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'follow': return 'account-plus-outline';
      case 'like_post': return 'heart-outline';
      case 'like_comment': return 'heart-outline';
      case 'comment': return 'comment-outline';
      case 'reply': return 'reply';
      default: return 'bell-outline';
    }
  };

  const getText = (n: Notification) => {
    switch (n.type) {
      case 'follow': return 'started following you';
      case 'like_post': return 'liked your post';
      case 'like_comment': return 'liked your comment';
      case 'comment': return 'commented on your post';
      case 'reply': return 'replied to your post';
      default: return 'interacted with your content';
    }
  };

  const renderNotification = ({ item }: { item: Notification }) => {
    const iconName = getIcon(item.type);
    const isFollow = item.type === 'follow';
    return (
      <TouchableOpacity
        style={[styles.notificationItem, !item.isRead && styles.unreadNotification]}
        activeOpacity={0.7}
      >
        <View style={styles.notificationContent}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: item.user.avatar }} style={styles.avatar} />
            <View style={styles.iconContainer}>
              <MaterialCommunityIcons name={iconName} size={18} color="#fff" />
            </View>
          </View>
          <View style={styles.notificationText}>
            <View style={styles.notificationHeaderRow}>
              <View style={styles.notificationHeaderLeft}>
              <Text style={styles.userName}>{item.user.displayName}</Text>
              {item.user.verified && (
                  <MaterialCommunityIcons name="check-circle" size={16} color="#1DA1F2" style={styles.verifiedIcon} />
              )}
              <Text style={styles.username}>@{item.user.username.replace(/^@/, '')}</Text>
              <Text style={styles.timestamp}> · {item.timestamp}</Text>
              </View>
              {isFollow && (
                <TouchableOpacity style={styles.followButton} activeOpacity={0.8}>
                  <Text style={styles.followButtonText}>Follow</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.notificationAction}>{getText(item)}</Text>
            {item.postContent && (
              <Text style={styles.postPreview} numberOfLines={2}>
                "{item.postContent}"
              </Text>
            )}
            {item.commentContent && (
              <Text style={styles.commentPreview} numberOfLines={2}>
                "{item.commentContent}"
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Notifications List */}
      <FlatList
        data={notifications}
        renderItem={renderNotification}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        style={styles.notificationsList}
        contentContainerStyle={styles.notificationsContent}
        ListHeaderComponent={
          <Text style={styles.notificationsTitle}>Notifications</Text>
        }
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
  notificationsList: {
    flex: 1,
  },
  notificationsContent: {
    padding: 16,
  },
  notificationItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#333',
    backgroundColor: '#000',
  },
  unreadNotification: {
    backgroundColor: '#0A0A0A',
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  iconContainer: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000',
    backgroundColor: '#222',
  },
  notificationText: {
    flex: 1,
  },
  notificationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  notificationHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  username: {
    fontSize: 15,
    color: '#666',
    marginLeft: 4,
  },
  timestamp: {
    fontSize: 15,
    color: '#666',
  },
  notificationAction: {
    fontSize: 15,
    color: '#ccc',
    marginBottom: 4,
  },
  postPreview: {
    fontSize: 14,
    color: '#666',
    lineHeight: 18,
  },
  commentPreview: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 18,
  },
  followButton: {
    backgroundColor: 'transparent',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginLeft: 8,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 64,
  },
  followButtonText: {
    color: '#fff',
    fontWeight: '400',
    fontSize: 14,
    textAlign: 'center',
  },
  notificationsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
}); 