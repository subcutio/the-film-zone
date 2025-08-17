import React, { useCallback, useMemo, useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { MoviePost } from '../types';
import { useUserProfile } from '../context/UserProfileContext';
import { useLibrary } from '../context/LibraryContext';
import { 
  FirebaseComment, 
  CreateCommentData, 
  addComment, 
  deleteComment, 
  toggleCommentLike,
  subscribeToMovieComments 
} from '../services/commentService';

interface CommentsBottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  post: MoviePost;
}

export const CommentsBottomSheet: React.FC<CommentsBottomSheetProps> = ({
  isVisible,
  onClose,
  post,
}) => {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const { userProfile } = useUserProfile();
  const { addToLibrary, addReview, addComment: addCommentToLibrary, removeComment: removeCommentFromLibrary, library, setWatchStatus, updateMovieRating } = useLibrary();
  const [comments, setComments] = useState<FirebaseComment[]>([]);
  const [replyText, setReplyText] = useState('');

  // Debug: Log user profile to see what's available
  useEffect(() => {
    console.log('CommentsBottomSheet - User Profile:', userProfile);
    console.log('CommentsBottomSheet - User Profile Username:', userProfile?.username);
    console.log('CommentsBottomSheet - User Profile Display Name:', userProfile?.displayName);
    console.log('CommentsBottomSheet - User Profile Picture:', userProfile?.profilePicture);
  }, [userProfile]);

  // Load comments for this movie
  useEffect(() => {
    if (isVisible && post.movie.id) {
      const unsubscribe = subscribeToMovieComments(post.movie.id, (movieComments) => {
        setComments(movieComments);
      });
      
      return () => unsubscribe();
    }
  }, [isVisible, post.movie.id]);

  // Monitor library changes
  useEffect(() => {
    console.log('CommentsBottomSheet - Library updated, current count:', library.length);
    console.log('CommentsBottomSheet - Watched movies:', library.filter(m => m.isWatched).length);
    console.log('CommentsBottomSheet - All movies in library:', library.map(m => ({ id: m.id, title: m.title, isWatched: m.isWatched, rating: m.rating })));
  }, [library]);

  // Force update any comment with "You" to use real user profile data
  useEffect(() => {
    if (userProfile && userProfile.username) {
      console.log('User profile loaded:', userProfile.username);
      setComments(prevComments =>
        prevComments.map(comment => {
          if (comment.userUsername === 'You' || comment.userDisplayName === 'You') {
            return {
              ...comment,
              userUsername: userProfile.username || 'user',
              userDisplayName: userProfile.displayName || userProfile.username || 'User',
              userAvatar: userProfile.profilePicture || 'https://randomuser.me/api/portraits/men/1.jpg',
            };
          }
          return comment;
        })
      );
    }
  }, [userProfile]);

  const snapPoints = useMemo(() => ['25%', '50%', '90%'], []);

  useEffect(() => {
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
    if (!userProfile?.uid) return;
    
    toggleCommentLike(commentId, userProfile.uid).then(() => {
      setComments(prevComments =>
        prevComments.map(comment =>
          comment.id === commentId
            ? { 
                ...comment, 
                likes: comment.likedBy?.includes(userProfile.uid) ? comment.likes - 1 : comment.likes + 1,
                likedBy: comment.likedBy?.includes(userProfile.uid) 
                  ? comment.likedBy.filter(id => id !== userProfile.uid)
                  : [...(comment.likedBy || []), userProfile.uid]
              }
            : comment
        )
      );
    }).catch(error => {
      console.error('Error toggling comment like:', error);
      Alert.alert('Error', 'Failed to like comment.');
    });
  };

  const handleDeleteComment = async (commentId: string) => {
    Alert.alert(
      'Delete Comment',
      'Are you sure you want to delete this comment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteComment(commentId);
              setComments(prevComments => prevComments.filter(comment => comment.id !== commentId));
              console.log('CommentsBottomSheet - Comment deleted from Firebase:', commentId);
            } catch (error) {
              console.error('Error deleting comment from Firebase:', error);
              Alert.alert('Error', 'Failed to delete comment.');
            }
          },
        },
      ],
    );
  };

  const handleSubmitComment = async () => {
    if (!replyText.trim() || !userProfile?.uid) return;

    const movieId = post.movie.id;
    const commentId = `${movieId}-comment-${Date.now()}`;
    
    console.log('CommentsBottomSheet - Adding comment for movie:', post.movie.title);
    
    const newComment: CreateCommentData = {
      userId: userProfile.uid,
      userUsername: userProfile.username || 'user',
      userDisplayName: userProfile.displayName || userProfile.username || 'User',
      userAvatar: userProfile.profilePicture || 'https://randomuser.me/api/portraits/men/1.jpg',
      movieId: movieId,
      movieTitle: post.movie.title,
      moviePoster: post.movie.poster,
      commentText: replyText,
      rating: null, // No rating for comments
    };
    
    try {
      const createdCommentId = await addComment(newComment);
      const createdComment: FirebaseComment = {
        id: createdCommentId,
        ...newComment,
        likes: 0,
        likedBy: [],
        createdAt: new Date() as any,
        updatedAt: new Date() as any,
      };
      
      setComments(prevComments => [createdComment, ...prevComments]);
      console.log('CommentsBottomSheet - Comment added to Firebase:', createdCommentId);
      
      setReplyText('');
    } catch (error) {
      console.error('Error saving comment to Firebase:', error);
      Alert.alert('Error', 'Failed to save comment.');
    }
  };

  const renderComment = ({ item }: { item: FirebaseComment }) => (
    <View style={styles.commentContainer}>
      <View style={styles.commentHeader}>
        <Image source={{ uri: item.userAvatar }} style={styles.commentAvatar} />
        <View style={styles.commentInfo}>
          <Text style={styles.commentUsername}>{item.userDisplayName}</Text>
          <Text style={styles.commentTimestamp}>
            {new Date(item.createdAt?.toDate?.() || item.createdAt).toLocaleDateString()}
          </Text>
        </View>
        {item.userId === userProfile?.uid && (
          <TouchableOpacity
            onPress={() => handleDeleteComment(item.id!)}
            style={styles.commentMenuButton}
          >
            <Ionicons name="ellipsis-horizontal" size={16} color="#666" />
          </TouchableOpacity>
        )}
      </View>
      
      <Text style={styles.commentText}>{item.commentText}</Text>
      
      <View style={styles.commentActions}>
        <TouchableOpacity 
          style={styles.commentActionButton}
          onPress={() => handleLikeComment(item.id!)}
        >
          <Ionicons 
            name={item.likedBy?.includes(userProfile?.uid || '') ? "heart" : "heart-outline"} 
            size={16} 
            color={item.likedBy?.includes(userProfile?.uid || '') ? "#E0245E" : "#666"} 
          />
          <Text style={[styles.commentActionText, item.likedBy?.includes(userProfile?.uid || '') && styles.activeText]}>
            {item.likes}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.commentActionButton}>
          <Ionicons name="chatbubble-outline" size={16} color="#666" />
          <Text style={styles.commentActionText}>Reply</Text>
        </TouchableOpacity>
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
          style={styles.replySection}
        >
          <Text style={styles.replySectionTitle}>Add a comment</Text>
          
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
            onPress={handleSubmitComment}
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
  commentInfo: {
    flex: 1,
  },
  commentUsername: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 4,
  },
  commentTimestamp: {
    color: '#888',
    fontSize: 12,
  },
  commentMenuButton: {
    padding: 4,
    marginLeft: 8,
    backgroundColor: '#333',
    borderRadius: 12,
  },
  commentText: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 8,
  },
  commentRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  commentRatingText: {
    fontSize: 13,
    marginLeft: 4,
    fontWeight: '500',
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
  replySection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 0.5,
    borderTopColor: '#222',
    backgroundColor: '#111',
  },
  replySectionTitle: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
  },
}); 