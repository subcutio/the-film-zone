import React, { useCallback, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { MoviePost } from '../types';

interface Comment {
  id: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
    verified: boolean;
  };
  content: string;
  timestamp: string;
  likes: number;
  isLiked: boolean;
}

interface CommentsBottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  post: MoviePost;
}

// Mock comments data
const mockComments: Comment[] = [
  {
    id: 'c1',
    user: {
      id: 'u2',
      username: 'filmfan',
      displayName: 'Film Fan',
      avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
      verified: true,
    },
    content: 'Great review! Totally agree with your points about the cinematography.',
    timestamp: '2m',
    likes: 3,
    isLiked: false,
  },
  {
    id: 'c2',
    user: {
      id: 'u3',
      username: 'cinemalover',
      displayName: 'Cinema Lover',
      avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
      verified: false,
    },
    content: 'I had a different take on the ending, but love your passion!',
    timestamp: '5m',
    likes: 1,
    isLiked: false,
  },
  {
    id: 'c3',
    user: {
      id: 'u4',
      username: 'moviereviewer',
      displayName: 'Movie Reviewer',
      avatar: 'https://randomuser.me/api/portraits/men/67.jpg',
      verified: true,
    },
    content: 'The soundtrack was incredible. What did you think of the score?',
    timestamp: '8m',
    likes: 2,
    isLiked: false,
  },
  {
    id: 'c4',
    user: {
      id: 'u5',
      username: 'filmcritic',
      displayName: 'Film Critic',
      avatar: 'https://randomuser.me/api/portraits/women/23.jpg',
      verified: true,
    },
    content: 'Solid 8/10 from me too. The pacing was perfect.',
    timestamp: '12m',
    likes: 0,
    isLiked: false,
  },
];

export const CommentsBottomSheet: React.FC<CommentsBottomSheetProps> = ({
  isVisible,
  onClose,
  post,
}) => {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const [comments, setComments] = React.useState<Comment[]>(mockComments);
  const [replyText, setReplyText] = React.useState('');

  const snapPoints = useMemo(() => ['25%', '50%', '90%'], []);

  React.useEffect(() => {
    if (isVisible) {
      bottomSheetRef.current?.expand();
    } else {
      bottomSheetRef.current?.close();
    }
  }, [isVisible]);

  const handleClose = useCallback(() => {
    bottomSheetRef.current?.close();
    onClose();
  }, [onClose]);

  const handleLikeComment = (commentId: string) => {
    setComments(prevComments =>
      prevComments.map(comment =>
        comment.id === commentId
          ? { ...comment, isLiked: !comment.isLiked, likes: comment.isLiked ? comment.likes - 1 : comment.likes + 1 }
          : comment
      )
    );
  };

  const handleSendReply = () => {
    if (!replyText.trim()) return;
    
    const newComment: Comment = {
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
    };
    
    setComments([newComment, ...comments]);
    setReplyText('');
  };

  const renderComment = ({ item }: { item: Comment }) => (
    <View style={styles.commentContainer}>
      <View style={styles.commentHeader}>
        <Image source={{ uri: item.user.avatar }} style={styles.commentAvatar} />
        <View style={styles.commentUserInfo}>
          <View style={styles.commentNameRow}>
            <Text style={styles.commentDisplayName}>{item.user.displayName}</Text>
            {item.user.verified && <Text style={styles.verified}>✔️</Text>}
            <Text style={styles.commentUsername}>@{item.user.username}</Text>
            <Text style={styles.commentTimestamp}>· {item.timestamp}</Text>
          </View>
          <Text style={styles.commentContent}>{item.content}</Text>
          <View style={styles.commentActions}>
            <TouchableOpacity 
              style={styles.commentActionButton} 
              onPress={() => handleLikeComment(item.id)}
            >
              <Ionicons 
                name={item.isLiked ? 'heart' : 'heart-outline'} 
                size={16} 
                color={item.isLiked ? '#E0245E' : '#666'} 
              />
              <Text style={[styles.commentActionText, item.isLiked && styles.activeText]}>
                {item.likes}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.commentActionButton}>
              <Ionicons name="chatbubble-outline" size={16} color="#666" />
              <Text style={styles.commentActionText}>Reply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={isVisible ? 1 : -1}
      snapPoints={snapPoints}
      onClose={handleClose}
      backgroundStyle={styles.bottomSheetBackground}
      handleIndicatorStyle={styles.handleIndicator}
    >
      <BottomSheetView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Comments</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        
        <FlatList
          data={comments}
          renderItem={renderComment}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          style={styles.commentsList}
        />
        
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.replyInputContainer}
        >
          <TextInput
            style={styles.replyInput}
            placeholder="Write a comment..."
            placeholderTextColor="#888"
            value={replyText}
            onChangeText={setReplyText}
            multiline
          />
          <TouchableOpacity 
            style={[styles.sendButton, !replyText.trim() && styles.sendButtonDisabled]} 
            onPress={handleSendReply}
            disabled={!replyText.trim()}
          >
            <Ionicons name="send" size={20} color={replyText.trim() ? '#fff' : '#666'} />
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </BottomSheetView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  bottomSheetBackground: {
    backgroundColor: '#000',
  },
  handleIndicator: {
    backgroundColor: '#666',
  },
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#222',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  commentsList: {
    flex: 1,
  },
  commentContainer: {
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#222',
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  commentUserInfo: {
    flex: 1,
  },
  commentNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  commentDisplayName: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
    marginRight: 4,
  },
  verified: {
    color: '#1DA1F2',
    marginRight: 4,
  },
  commentUsername: {
    color: '#888',
    fontSize: 14,
    marginRight: 4,
  },
  commentTimestamp: {
    color: '#888',
    fontSize: 14,
  },
  commentContent: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 8,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    paddingVertical: 4,
  },
  commentActionText: {
    color: '#666',
    fontSize: 13,
    marginLeft: 4,
  },
  activeText: {
    color: '#E0245E',
  },
  replyInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    borderTopWidth: 0.5,
    borderTopColor: '#222',
    backgroundColor: '#111',
  },
  replyInput: {
    flex: 1,
    color: '#fff',
    backgroundColor: '#222',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 16,
    marginRight: 8,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#1DA1F2',
    borderRadius: 20,
    padding: 10,
  },
  sendButtonDisabled: {
    backgroundColor: '#333',
  },
}); 