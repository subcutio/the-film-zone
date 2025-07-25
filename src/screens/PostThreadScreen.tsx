import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Image, Alert, RefreshControl, Dimensions } from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { MoviePost as MoviePostType } from '../types';
import { MoviePost } from '../components/MoviePost';
import { Ionicons } from '@expo/vector-icons';

interface PostThreadScreenProps {
  post: MoviePostType;
  onGoBack?: () => void;
}

// Mock replies
const mockReplies = [
  {
    id: 'r1',
    user: {
      id: 'u2',
      username: 'filmfan',
      displayName: 'Film Fan',
      avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
      verified: true,
    },
    content: 'Great review! Totally agree with your points.',
    timestamp: '2m',
    likes: 2,
    isLiked: false,
  },
  {
    id: 'r2',
    user: {
      id: 'u3',
      username: 'cinemalover',
      displayName: 'Cinema Lover',
      avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
      verified: false,
    },
    content: 'I had a different take, but love your passion!',
    timestamp: '5m',
    likes: 0,
    isLiked: false,
  },
];

export const PostThreadScreen: React.FC<PostThreadScreenProps> = ({ post, onGoBack }) => {
  const [replies, setReplies] = useState(mockReplies);
  const [replyText, setReplyText] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const screenWidth = Dimensions.get('window').width;

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Simulate fetching new data (in a real app, this would fetch from an API)
    setTimeout(() => {
      // Refresh the replies data (in a real app, this would fetch new replies, likes, etc.)
      setReplies([...mockReplies]); // This will trigger a re-render with fresh data
      setRefreshing(false);
    }, 1500); // 1.5 second delay to show the refresh indicator
  }, []);

  const handleGestureEvent = (event: any) => {
    const { translationX, state } = event.nativeEvent;
    
    // Check if it's a right swipe from the left edge
    if (state === State.END && translationX > screenWidth * 0.3) {
      // Swipe threshold met - go back
      if (onGoBack) {
        onGoBack();
      }
    }
  };

  const handleSendReply = () => {
    if (!replyText.trim()) return;
    setReplies([
      {
        id: Math.random().toString(),
        user: {
          id: 'me',
          username: 'myself',
          displayName: 'You',
          avatar: 'https://randomuser.me/api/portraits/men/1.jpg',
          verified: false,
        },
        content: replyText,
        timestamp: 'now',
        likes: 0,
        isLiked: false,
      },
      ...replies,
    ]);
    setReplyText('');
  };

  const handleLikeReply = (replyId: string) => {
    setReplies(replies =>
      replies.map(r =>
        r.id === replyId
          ? { ...r, isLiked: !r.isLiked, likes: r.isLiked ? r.likes - 1 : r.likes + 1 }
          : r
      )
    );
  };

  const handleReplyToReply = (replyId: string) => {
    Alert.alert('Reply', 'Replying to this comment coming soon!');
  };

  return (
    <PanGestureHandler onGestureEvent={handleGestureEvent}>
      <View style={styles.container}>
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <FlatList
            ListHeaderComponent={<View style={{marginTop: 5}}><MoviePost post={post} onLike={()=>{}} onRetweet={()=>{}} onReply={()=>{}} onBookmark={()=>{}} onShare={()=>{}} /></View>}
            data={replies}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <View style={styles.replyContainer}>
                <View style={styles.replyHeaderRow}>
                  <Image source={{ uri: item.user.avatar }} style={styles.replyAvatar} />
                  <View style={{ flex: 1 }}>
                    <View style={styles.replyHeader}>
                      <Text style={styles.replyDisplayName}>{item.user.displayName}</Text>
                      {item.user.verified && <Text style={styles.verified}>✔️</Text>}
                      <Text style={styles.replyUsername}>@{item.user.username}</Text>
                      <Text style={styles.replyTimestamp}>· {item.timestamp}</Text>
                    </View>
                    <Text style={styles.replyContent}>{item.content}</Text>
                    <View style={styles.replyActions}>
                      <TouchableOpacity style={styles.actionButton} onPress={() => handleLikeReply(item.id)}>
                        <Ionicons name={item.isLiked ? 'heart' : 'heart-outline'} size={20} color={item.isLiked ? '#E0245E' : '#666'} />
                        <Text style={[styles.actionText, item.isLiked && styles.activeText]}>{item.likes}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.actionButton} onPress={() => handleReplyToReply(item.id)}>
                        <Ionicons name="chatbubble-outline" size={20} color="#666" />
                        <Text style={styles.actionText}>Reply</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 80 }}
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
          <View style={styles.replyInputContainer}>
            <TextInput
              style={styles.replyInput}
              placeholder="Write a reply..."
              placeholderTextColor="#888"
              value={replyText}
              onChangeText={setReplyText}
            />
            <TouchableOpacity style={styles.sendButton} onPress={handleSendReply}>
              <Text style={styles.sendButtonText}>Send</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </PanGestureHandler>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  replyContainer: { padding: 16, borderBottomWidth: 0.5, borderBottomColor: '#222' },
  replyHeaderRow: { flexDirection: 'row', alignItems: 'flex-start' },
  replyAvatar: { width: 36, height: 36, borderRadius: 18, marginRight: 10 },
  replyHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 2, flexWrap: 'wrap' },
  replyDisplayName: { color: '#fff', fontWeight: 'bold', marginRight: 4 },
  verified: { color: '#1DA1F2', marginRight: 4 },
  replyUsername: { color: '#888', marginRight: 4 },
  replyTimestamp: { color: '#888' },
  replyContent: { color: '#fff', fontSize: 15, marginBottom: 6 },
  replyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  actionText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
  },
  activeText: {
    color: '#1DA1F2',
  },
  replyInputContainer: { flexDirection: 'row', alignItems: 'center', padding: 12, borderTopWidth: 0.5, borderTopColor: '#222', backgroundColor: '#111', position: 'absolute', bottom: 0, left: 0, right: 0, borderRadius: 8, marginBottom: 40 },
  replyInput: { flex: 1, color: '#fff', backgroundColor: '#222', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8, fontSize: 16, marginRight: 8 },
  sendButton: { backgroundColor: 'transparent', borderRadius: 8, paddingHorizontal: 18, paddingVertical: 8, borderWidth: 1, borderColor: '#444' },
  sendButtonText: { color: '#fff', fontWeight: '400', fontSize: 16 },
}); 