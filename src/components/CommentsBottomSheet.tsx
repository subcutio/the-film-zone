import React, { useCallback, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { MoviePost } from '../types';
import { useUserProfile } from '../context/UserProfileContext';
import { useLibrary } from '../context/LibraryContext';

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
  rating?: 'loved' | 'liked' | 'disliked' | null;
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
  const { userProfile } = useUserProfile();
  const { addToLibrary, addReview, library, setWatchStatus, updateMovieRating } = useLibrary();
  const [comments, setComments] = React.useState<Comment[]>(mockComments);
  const [replyText, setReplyText] = React.useState('');
  const [commentRating, setCommentRating] = React.useState<'loved' | 'liked' | 'disliked' | null>(null);

  // Debug: Log user profile to see what's available
  React.useEffect(() => {
    console.log('CommentsBottomSheet - User Profile:', userProfile);
    console.log('CommentsBottomSheet - User Profile Username:', userProfile?.username);
    console.log('CommentsBottomSheet - User Profile Display Name:', userProfile?.displayName);
    console.log('CommentsBottomSheet - User Profile Picture:', userProfile?.profilePictureUri);
  }, [userProfile]);



  // Monitor library changes
  React.useEffect(() => {
    console.log('CommentsBottomSheet - Library updated, current count:', library.length);
    console.log('CommentsBottomSheet - Watched movies:', library.filter(m => m.isWatched).length);
    console.log('CommentsBottomSheet - All movies in library:', library.map(m => ({ id: m.id, title: m.title, isWatched: m.isWatched, rating: m.rating })));
  }, [library]);

  // Force update any comment with "You" to use real user profile data
  React.useEffect(() => {
    if (userProfile && userProfile.username) {
      console.log('User profile loaded:', userProfile.username);
      console.log('Current comments:', comments);
      
      setComments(prevComments => {
        const updatedComments = prevComments.map(comment => {
          // Check if this comment has "You" anywhere in the user data OR contains "great movie"
          const hasYou = comment.user.displayName === 'You' || 
                        comment.user.username === 'You' || 
                        comment.user.username === 'you' || 
                        comment.user.username === 'myself' ||
                        comment.user.id === 'me' ||
                        comment.user.displayName?.includes('You') ||
                        comment.user.username?.includes('You') ||
                        comment.content?.toLowerCase().includes('great movie');
          
          if (hasYou) {
            console.log('Found comment with "You" or "great movie" - updating:', comment.content);
            return {
              ...comment,
              user: {
                id: userProfile.uid || 'me',
                username: userProfile.username,
                displayName: userProfile.displayName || userProfile.username,
                avatar: userProfile.profilePictureUri || 'https://randomuser.me/api/portraits/men/1.jpg',
                verified: userProfile.verified || false,
              }
            };
          }
          return comment;
        });
        
        console.log('Updated comments:', updatedComments);
        return updatedComments;
      });
    }
  }, [userProfile, comments.length]);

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

  const handleDeleteComment = (commentId: string) => {
    setComments(prevComments => prevComments.filter(comment => comment.id !== commentId));
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    
    const newComment: Comment = {
      id: Math.random().toString(),
      user: {
        id: userProfile?.uid || 'me',
        username: userProfile?.username || 'user',
        displayName: userProfile?.displayName || userProfile?.username || 'User',
        avatar: userProfile?.profilePicture || 'https://randomuser.me/api/portraits/men/1.jpg',
        verified: userProfile?.verified || false,
      },
      content: replyText,
      timestamp: 'now',
      likes: 0,
      isLiked: false,
      rating: commentRating,
    };
    
    setComments([newComment, ...comments]);
    
    // If user also selected a rating, mark as watched and add review to library
    if (commentRating) {
      console.log('CommentsBottomSheet - Full post.movie object:', post.movie);
      console.log('CommentsBottomSheet - Current library state:', library);
      console.log('CommentsBottomSheet - Adding movie as watched from comment rating:', {
        movieId: post.movie.id,
        movieTitle: post.movie.title,
        rating: commentRating,
        isWatched: true,
        watchStatus: 'watched'
      });
      
      // Check if movie already exists in library
      const movieId = post.movie.id.toString();
      console.log('CommentsBottomSheet - Movie ID (string):', movieId);
      const existingMovie = library.find(m => m.id === movieId);
      
      if (existingMovie) {
        // Update existing movie to be watched with rating
        console.log('CommentsBottomSheet - Updating existing movie to watched:', existingMovie.title);
        
        // Set the movie as watched
        await setWatchStatus(movieId, 'watched');
        console.log('CommentsBottomSheet - setWatchStatus completed');
        
        // Update the rating
        await updateMovieRating(movieId, commentRating);
        console.log('CommentsBottomSheet - updateMovieRating completed');
      } else {
        // Add new movie to library as watched (without watch date since it's from comment section)
        console.log('CommentsBottomSheet - Adding new movie to library:', {
          id: post.movie.id,
          title: post.movie.title,
          isWatched: true,
          watchStatus: 'watched',
          rating: commentRating
        });
        
        await addToLibrary({
          id: movieId,
          title: post.movie.title,
          year: post.movie.year,
          director: post.movie.director || '',
          poster: post.movie.poster,
          genre: post.movie.genre?.join(', ') || '',
          runtime: post.movie.runtime || '',
          dateAdded: new Date().toISOString(),
          isWatched: true,
          watchStatus: 'watched',
          rating: commentRating,
          // No watchedDates since this is from comment section, not direct watch marking
        });
        console.log('CommentsBottomSheet - addToLibrary completed');
      }
      
      // Add review to library
      console.log('CommentsBottomSheet - Adding review for movie:', post.movie.title);
      await addReview({
        id: `${movieId}-review-${Date.now()}`,
        movieId: movieId,
        movieTitle: post.movie.title,
        moviePoster: post.movie.poster,
        reviewText: replyText,
        rating: commentRating,
        dateAdded: new Date().toISOString(),
        movieYear: post.movie.year.toString(),
        movieDirector: post.movie.director || '',
        movieRuntime: post.movie.runtime || '',
        movieGenre: post.movie.genre?.join(', ') || '',
      });
      console.log('CommentsBottomSheet - addReview completed');
      
      console.log('CommentsBottomSheet - Movie should now be marked as watched with rating:', commentRating);
      console.log('CommentsBottomSheet - Final library state after operations:', library);
    }
    
    setReplyText('');
    setCommentRating(null);
  };

  const renderComment = ({ item }: { item: Comment }) => (
    <View style={styles.commentContainer}>
      <View style={styles.commentHeader}>
        <Image source={{ uri: item.user.avatar }} style={styles.commentAvatar} />
        <View style={styles.commentUserInfo}>
          <View style={styles.commentNameRow}>
            <Text style={styles.commentDisplayName}>{item.user.displayName}</Text>
            {item.user.verified && <Text style={styles.verified}>✔️</Text>}
                            <Text style={styles.commentUsername}>@{item.user.username.replace(/^@/, '')}</Text>
            <Text style={styles.commentTimestamp}>· {item.timestamp}</Text>
            
            {/* Three dots menu for user's own comments */}
            {(() => {
              const isOwnComment = item.user.id === userProfile?.uid;
              console.log('CommentsBottomSheet - Comment user ID:', item.user.id);
              console.log('CommentsBottomSheet - User profile UID:', userProfile?.uid);
              console.log('CommentsBottomSheet - Is own comment:', isOwnComment);
              // Temporarily show for all comments for testing
              return true ? (
                <TouchableOpacity 
                  style={styles.commentMenuButton}
                  onPress={() => handleDeleteComment(item.id)}
                >
                  <Ionicons name="ellipsis-horizontal" size={16} color="#fff" />
                </TouchableOpacity>
              ) : null;
            })()}
          </View>
          <Text style={styles.commentContent}>{item.content}</Text>
          
          {/* Show rating if exists */}
          {item.rating && (
            <View style={styles.commentRatingContainer}>
              <Ionicons 
                name={item.rating === 'loved' ? 'heart' : item.rating === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
                size={16} 
                color={item.rating === 'loved' ? '#E0245E' : item.rating === 'liked' ? '#1DA1F2' : '#FF6B6B'} 
              />
              <Text style={[styles.commentRatingText, { color: item.rating === 'loved' ? '#E0245E' : item.rating === 'liked' ? '#1DA1F2' : '#FF6B6B' }]}>
                {item.rating === 'loved' ? 'Loved' : item.rating === 'liked' ? 'Liked' : 'Disliked'}
              </Text>
            </View>
          )}
          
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
          {/* Rating buttons */}
          <View style={styles.ratingContainer}>
            <Text style={styles.ratingLabel}>Rate this movie:</Text>
            <View style={styles.ratingButtons}>
              <TouchableOpacity 
                style={[styles.ratingButton, commentRating === 'loved' && styles.ratingButtonActive]}
                onPress={() => setCommentRating(commentRating === 'loved' ? null : 'loved')}
              >
                <Ionicons 
                  name="heart" 
                  size={20} 
                  color={commentRating === 'loved' ? '#E0245E' : '#666'} 
                />
                <Text style={[styles.ratingText, commentRating === 'loved' && styles.ratingTextActive]}>
                  Loved
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.ratingButton, commentRating === 'liked' && styles.ratingButtonActive]}
                onPress={() => setCommentRating(commentRating === 'liked' ? null : 'liked')}
              >
                <Ionicons 
                  name="thumbs-up" 
                  size={20} 
                  color={commentRating === 'liked' ? '#1DA1F2' : '#666'} 
                />
                <Text style={[styles.ratingText, commentRating === 'liked' && styles.ratingTextActive]}>
                  Liked
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.ratingButton, commentRating === 'disliked' && styles.ratingButtonActive]}
                onPress={() => setCommentRating(commentRating === 'disliked' ? null : 'disliked')}
              >
                <Ionicons 
                  name="thumbs-down" 
                  size={20} 
                  color={commentRating === 'disliked' ? '#FF6B6B' : '#666'} 
                />
                <Text style={[styles.ratingText, commentRating === 'disliked' && styles.ratingTextActive]}>
                  Disliked
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          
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
  commentMenuButton: {
    padding: 4,
    marginLeft: 8,
    backgroundColor: '#333',
    borderRadius: 12,
  },
  commentContent: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 8,
  },
  commentRatingContainer: {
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
  ratingContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 0.5,
    borderTopColor: '#222',
    backgroundColor: '#111',
  },
  ratingLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 8,
  },
  ratingButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  ratingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: 'transparent',
  },
  ratingButtonActive: {
    backgroundColor: '#1A1A1A',
    borderColor: '#555',
  },
  ratingText: {
    color: '#666',
    fontSize: 12,
    marginLeft: 4,
  },
  ratingTextActive: {
    color: '#fff',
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