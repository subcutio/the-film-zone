import React from 'react';
import { View, Text, Image, StyleSheet, FlatList, TouchableOpacity, Platform, StatusBar, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mockUsers } from '../utils/mockData';

// Extended suggested accounts with more data for the full screen
const suggestedAccounts = [
  ...mockUsers,
  {
    id: '5',
    username: 'classic_cinema',
    displayName: 'Alex Rivera',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
    verified: true,
    followersCount: 23400,
    followingCount: 1200,
  },
  {
    id: '6',
    username: 'horror_fanatic',
    displayName: 'Lisa Park',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face',
    verified: false,
    followersCount: 8900,
    followingCount: 567,
  },
  {
    id: '7',
    username: 'documentary_lover',
    displayName: 'Marcus Chen',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&crop=face',
    verified: true,
    followersCount: 15600,
    followingCount: 890,
  },
  {
    id: '8',
    username: 'animation_expert',
    displayName: 'Sophie Williams',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face',
    verified: false,
    followersCount: 7200,
    followingCount: 345,
  },
  {
    id: '9',
    username: 'foreign_films',
    displayName: 'Carlos Mendez',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
    verified: true,
    followersCount: 18900,
    followingCount: 678,
  },
  {
    id: '10',
    username: 'indie_director',
    displayName: 'Nina Patel',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
    verified: false,
    followersCount: 4500,
    followingCount: 234,
  },
];

// Mock contacts data
const contactsOnPlatform = [
  {
    id: 'c1',
    name: 'Sarah Johnson',
    phone: '+1 (555) 123-4567',
    avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
    username: 'sarah_j',
    verified: true,
    followersCount: 8900,
  },
  {
    id: 'c2',
    name: 'Mike Chen',
    phone: '+1 (555) 234-5678',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
    username: 'mike_chen',
    verified: false,
    followersCount: 3400,
  },
  {
    id: 'c3',
    name: 'Emma Davis',
    phone: '+1 (555) 345-6789',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
    username: 'emma_d',
    verified: true,
    followersCount: 15600,
  },
];

export const SuggestedAccountsScreen = ({ navigation }: { navigation: any }) => {
  const [refreshing, setRefreshing] = React.useState(false);
  const [contactsSynced, setContactsSynced] = React.useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    // Simulate fetching new data (in a real app, this would fetch from an API)
    setTimeout(() => {
      setRefreshing(false);
    }, 1500); // 1.5 second delay to show the refresh indicator
  }, []);

  const handleFollow = (userId: string) => {
    // TODO: Implement follow functionality
    console.log('Follow user:', userId);
  };

  const handleSyncContacts = () => {
    // TODO: Implement actual contacts sync
    setContactsSynced(true);
    console.log('Syncing contacts...');
  };

  // Create combined data array with contacts first, then suggested accounts
  const combinedData = [
    ...(contactsSynced ? contactsOnPlatform.map(contact => ({ ...contact, isContact: true })) : []),
    ...suggestedAccounts.map(account => ({ ...account, isContact: false }))
  ];

  const renderItem = ({ item, index }: { item: any, index: number }) => {
    const isContact = item.isContact;
    
    // Show "From your contacts" label before first contact
    if (isContact && index === 0) {
      return (
        <View>
          <View style={styles.contactsLabel}>
            <Text style={styles.contactsLabelText}>From your contacts</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.accountCard}
            onPress={() => {/* TODO: handle account press */}}
          >
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
            <View style={styles.accountInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.displayName}>{item.name || item.displayName}</Text>
                {item.verified && (
                  <Ionicons name="checkmark-circle" size={16} color="#1DA1F2" style={styles.verifiedIcon} />
                )}
              </View>
              <Text style={styles.username}>@{item.username}</Text>
              <Text style={styles.followers}>{item.followersCount.toLocaleString()} followers</Text>
            </View>
            <TouchableOpacity
              style={styles.followButton}
              onPress={() => handleFollow(item.id)}
            >
              <Text style={styles.followButtonText}>Follow</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </View>
      );
    }

    // Show "Suggested for you" label before first suggested account
    if (!isContact && (index === 0 || (contactsSynced && index === contactsOnPlatform.length))) {
      return (
        <View>
          <View style={styles.suggestedLabel}>
            <Text style={styles.suggestedLabelText}>Suggested for you</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.accountCard}
            onPress={() => {/* TODO: handle account press */}}
          >
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
            <View style={styles.accountInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.displayName}>{item.displayName}</Text>
                {item.verified && (
                  <Ionicons name="checkmark-circle" size={16} color="#1DA1F2" style={styles.verifiedIcon} />
                )}
              </View>
              <Text style={styles.username}>@{item.username}</Text>
              <Text style={styles.followers}>{item.followersCount.toLocaleString()} followers</Text>
            </View>
            <TouchableOpacity
              style={styles.followButton}
              onPress={() => handleFollow(item.id)}
            >
              <Text style={styles.followButtonText}>Follow</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </View>
      );
    }

    // Regular account card
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.accountCard}
        onPress={() => {/* TODO: handle account press */}}
      >
        <Image source={{ uri: item.avatar }} style={styles.avatar} />
        <View style={styles.accountInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.displayName}>{item.name || item.displayName}</Text>
            {item.verified && (
              <Ionicons name="checkmark-circle" size={16} color="#1DA1F2" style={styles.verifiedIcon} />
            )}
          </View>
          <Text style={styles.username}>@{item.username}</Text>
          <Text style={styles.followers}>{item.followersCount.toLocaleString()} followers</Text>
        </View>
        <TouchableOpacity
          style={styles.followButton}
          onPress={() => handleFollow(item.id)}
        >
          <Text style={styles.followButtonText}>Follow</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        contentContainerStyle={{ paddingTop: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#fff"
            colors={["#fff"]}
            progressBackgroundColor="#000"
          />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.listHeaderTitle}>Who to Follow</Text>
            <Text style={styles.listHeaderSubtitle}>Discover amazing movie enthusiasts and critics.</Text>
            {!contactsSynced && (
              <TouchableOpacity style={styles.syncButton} onPress={handleSyncContacts}>
                <Ionicons name="sync" size={14} color="#1DA1F2" />
                <Text style={styles.syncButtonText}>Find friends from contacts</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        data={combinedData}
        keyExtractor={item => item.id}
        renderItem={renderItem}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  accountCard: {
    flexDirection: 'row',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 12,
    marginBottom: 4,
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  accountInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  displayName: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  username: {
    color: '#888',
    fontSize: 14,
    marginTop: 2,
  },
  followers: {
    color: '#888',
    fontSize: 14,
    marginTop: 2,
  },
  followButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#666',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  followButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'normal',
  },
  listHeader: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 20,
  },
  listHeaderTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  listHeaderSubtitle: {
    color: '#888',
    fontSize: 16,
    lineHeight: 22,
  },
  contactsLabel: {
    padding: 16,
    paddingBottom: 8,
  },
  contactsLabelText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  suggestedLabel: {
    padding: 16,
    paddingBottom: 8,
  },
  suggestedLabelText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  syncButton: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  syncButtonText: {
    color: '#1DA1F2',
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 4,
  },
}); 