import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useLibrary } from '../context/LibraryContext';
import { useUserProfile } from '../context/UserProfileContext';
import { useProfile } from '../context/ProfileContext';

const { width, height } = Dimensions.get('window');

interface Review {
  id: string;
  reviewer: string;
  username: string;
  rating: 'loved' | 'liked' | 'disliked' | null;
  date: string;
  text: string;
  helpful: number;
  avatar: string;
  fromFriends: boolean;
  movieYear?: string;
}

interface ReviewsScreenProps {
  route: {
    params: {
      movieId: string;
      movieTitle: string;
      totalReviews: number;
      moviePoster?: string;
      movieYear?: string;
      movieDirector?: string;
      movieRuntime?: string;
      movieGenre?: string;
    };
  };
}

const ReviewsScreen: React.FC<ReviewsScreenProps> = ({ route }) => {
  const { movieId, movieTitle, totalReviews, moviePoster, movieYear, movieDirector, movieRuntime, movieGenre } = route.params;
  const navigation = useNavigation();
  const { userProfile } = useUserProfile();
  const { profilePictureUri } = useProfile();

  const [sortBy, setSortBy] = useState<'all'>('all');
  const [commentText, setCommentText] = useState('');
  const [isCommentExpanded, setIsCommentExpanded] = useState(false);
  const [commentRating, setCommentRating] = useState<'loved' | 'liked' | 'disliked' | null>(null);
  const { addToLibrary, addReview, removeReview, addComment, removeComment, reviews: firebaseReviews, comments: firebaseComments } = useLibrary();

  // Use Firebase reviews and comments instead of mock data
  const [reviews, setReviews] = useState<Review[]>([]);

  // Load Firebase reviews and comments for this movie
  useEffect(() => {
    const movieReviews = firebaseReviews
      ?.filter(review => review.movieId === movieId)
      .map(review => ({
        id: review.id,
        reviewer: userProfile?.displayName || userProfile?.username || 'User',
        username: userProfile?.username || 'user',
        rating: review.rating,
        date: new Date(review.dateAdded).toLocaleDateString(),
        text: review.reviewText,
        helpful: 0,
        avatar: profilePictureUri || '',
        fromFriends: false,
      })) || [];

    const movieComments = firebaseComments
      ?.filter(comment => comment.movieId === movieId)
      .map(comment => ({
        id: comment.id,
        reviewer: comment.displayName || comment.username || 'User',
        username: comment.username || 'user',
        rating: comment.rating || null,
        date: new Date(comment.dateAdded).toLocaleDateString(),
        text: comment.commentText,
        helpful: 0,
        avatar: comment.userAvatar || '',
        fromFriends: false,
      })) || [];

    // Combine reviews and comments, with reviews first
    setReviews([...movieReviews, ...movieComments]);
  }, [firebaseReviews, firebaseComments, movieId, userProfile, profilePictureUri]);

  const handleBackPress = () => {
    navigation.goBack();
  };



  const handleSubmitComment = async () => {
    if (commentText.trim()) {
      const commentId = `${movieId}-comment-${Date.now()}`;
      
      // Add to local state immediately for instant feedback
      const newReview = {
        id: commentId,
        reviewer: userProfile?.displayName || userProfile?.username || 'User',
        username: userProfile?.username || 'user',
        rating: commentRating,
        date: 'Just now',
        text: commentText,
        helpful: 0,
        avatar: profilePictureUri || '',
        fromFriends: false,
      };
      setReviews([newReview, ...reviews]);
      
      // Clear the form immediately
      setCommentText('');
      setCommentRating(null);
      setIsCommentExpanded(false);
      
      // Save to Firebase in the background (non-blocking)
      addComment({
        id: commentId,
        movieId: movieId,
        movieTitle: movieTitle,
        moviePoster: moviePoster || '',
        commentText: commentText,
        rating: commentRating || null,
        dateAdded: new Date().toISOString(),
        userId: userProfile?.uid || '',
        username: userProfile?.username || 'user',
        displayName: userProfile?.displayName || userProfile?.username || 'User',
        userAvatar: profilePictureUri || '',
        movieYear: movieYear || '',
        movieDirector: movieDirector || '',
        movieRuntime: movieRuntime || '',
        movieGenre: movieGenre || '',
      }).catch(error => {
        console.error('Error saving comment to Firebase:', error);
        // Optionally show an error message to the user
      });
      
      // If user also selected a rating, mark as watched and add to library (also non-blocking)
      if (commentRating) {
        addToLibrary({
          id: movieId,
          title: movieTitle,
          year: parseInt(movieYear || '0') || 0,
          director: movieDirector || '',
          poster: moviePoster || '',
          genre: Array.isArray(movieGenre) ? movieGenre.join(', ') : movieGenre || '',
          runtime: movieRuntime || '',
          dateAdded: new Date().toISOString(),
          isWatched: true,
          watchStatus: 'watched',
          rating: commentRating,
        }).catch(error => {
          console.error('Error adding movie to library:', error);
        });

        // Also add to reviews collection for the Reviews tab
        addReview({
          id: `${movieId}-review-${Date.now()}`,
          movieId: movieId,
          movieTitle: movieTitle,
          moviePoster: moviePoster || '',
          reviewText: commentText,
          rating: commentRating,
          dateAdded: new Date().toISOString(),
          userId: userProfile?.uid || '',
          username: userProfile?.username || 'user',
          displayName: userProfile?.displayName || userProfile?.username || 'User',
          userAvatar: profilePictureUri || '',
          movieYear: movieYear || '',
          movieDirector: movieDirector || '',
          movieRuntime: movieRuntime || '',
          movieGenre: Array.isArray(movieGenre) ? movieGenre : movieGenre || '',
        }).catch(error => {
          console.error('Error adding review to Firebase:', error);
        });
      }
    }
  };

  const handleExpandComment = () => {
    setIsCommentExpanded(true);
    setCommentRating(null); // Reset rating to neutral when expanding
  };

  const handleCollapseComment = () => {
    setIsCommentExpanded(false);
    setCommentText('');
  };

  const getRatingColor = (rating: 'loved' | 'liked' | 'disliked' | null) => {
    switch (rating) {
      case 'loved': return '#FF6B6B';
      case 'liked': return '#4ECDC4';
      case 'disliked': return '#95A5A6';
      default: return '#888';
    }
  };

  const getRatingIcon = (rating: 'loved' | 'liked' | 'disliked' | null) => {
    switch (rating) {
      case 'loved': return 'heart';
      case 'liked': return 'thumbs-up';
      case 'disliked': return 'thumbs-down';
      default: return 'star';
    }
  };

  const getRatingText = (rating: 'loved' | 'liked' | 'disliked' | null) => {
    switch (rating) {
      case 'loved': return 'I LOVED';
      case 'liked': return 'I LIKED';
      case 'disliked': return 'I DISLIKED';
      default: return 'RATED';
    }
  };

  const handleAddRating = (reviewId: string, rating: 'loved' | 'liked' | 'disliked') => {
    setReviews(reviews.map(review => 
      review.id === reviewId 
        ? { ...review, rating: rating }
        : review
    ));
  };

  const handleDeleteReview = async (reviewId: string) => {
    Alert.alert(
      'Delete Comment',
      'Are you sure you want to delete this comment? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            // Remove from local state
            setReviews(reviews.filter(review => review.id !== reviewId));
            
            // Check if it's a comment (starts with movieId-comment-) or a review
            if (reviewId.includes('-comment-')) {
              await removeComment(reviewId);
            } else {
              // It's a review with rating
              await removeReview(reviewId);
            }
          },
        },
      ]
    );
  };

  // Filter and sort reviews based on selected option
  const getFilteredReviews = () => {
    // Display all comments in recent order (most recent first)
    return [...reviews];
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Comments</Text>
          <Text style={styles.movieTitle}>{movieTitle}</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      {/* Sort Options */}
      <View style={styles.sortContainer}>
        <View style={styles.sortButtons}>
          <TouchableOpacity
            style={[styles.sortButton, styles.sortButtonActive]}
          >
            <Text style={[styles.sortButtonText, styles.sortButtonTextActive]}>
              All{reviews.length > 0 ? ` (${reviews.length})` : ''}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Comment Input */}
      <View style={styles.commentInputContainer}>
        {!isCommentExpanded ? (
          <TouchableOpacity 
            style={styles.commentButton}
            onPress={handleExpandComment}
          >
            <Text style={styles.commentButtonText}>Add a comment...</Text>
          </TouchableOpacity>
        ) : (
          <>
            {/* Rating Selector above the comment box */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8, alignSelf: 'flex-start' }}>
              {['loved', 'liked', 'disliked'].map((rating) => (
                <TouchableOpacity
                  key={rating}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderRadius: 6,
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    borderWidth: 1,
                    borderColor: commentRating === rating ? '#fff' : '#444', // White border when selected
                    backgroundColor: commentRating === rating ? '#222' : '#181818',
                    marginRight: 8,
                  }}
                  onPress={() => setCommentRating(rating as 'loved' | 'liked' | 'disliked')}
                >
                  <Ionicons
                    name={rating === 'loved' ? 'heart' : rating === 'liked' ? 'thumbs-up' : 'thumbs-down'}
                    size={16}
                    color={commentRating === rating ? '#fff' : (rating === 'loved' ? '#FF6B6B' : rating === 'liked' ? '#4ECDC4' : '#95A5A6')}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={{ color: commentRating === rating ? '#fff' : '#888', fontWeight: '500', fontSize: 13, textTransform: 'capitalize' }}>
                    {rating.charAt(0).toUpperCase() + rating.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={[styles.commentInputWrapper, { minHeight: 120, alignItems: 'stretch' }]}> 
              <TextInput
                style={[
                  styles.commentInput,
                  { minHeight: 80, maxHeight: 180, fontSize: 16, paddingVertical: 16, textAlignVertical: 'top' }
                ]}
                placeholder="Write your comment..."
                placeholderTextColor="#666"
                value={commentText}
                onChangeText={setCommentText}
                multiline
                maxLength={500}
                autoFocus
              />
              <View style={styles.commentActions}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={handleCollapseComment}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.submitButton, !commentText.trim() && styles.submitButtonDisabled]}
                  onPress={handleSubmitComment}
                  disabled={!commentText.trim()}
                >
                  <Text style={[styles.submitButtonText, !commentText.trim() && styles.submitButtonTextDisabled]}>
                    Post
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}
      </View>

      {/* Reviews List */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.reviewsContainer}>
          {getFilteredReviews().map((review) => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                                  <View style={styles.reviewerInfo}>
                    <View style={styles.reviewerAvatar}>
                      {review.avatar ? (
                        <Image source={{ uri: review.avatar }} style={styles.reviewerAvatarImage} />
                      ) : (
                        <View style={styles.reviewerAvatarPlaceholder} />
                      )}
                    </View>
                    <View style={styles.nameAndRatingContainer}>
                      <View>
                        <Text style={styles.reviewerName}>{review.reviewer}</Text>
                        <View style={styles.usernameDateRow}>
                          <Text style={styles.reviewerUsername}>@{review.username.replace(/^@/, '')}</Text>
                          <Text style={styles.dateSeparator}> • </Text>
                          <Text style={styles.reviewDate}>{review.date}</Text>
                        </View>
                      </View>
                      <View style={styles.reviewActions}>
                        {review.rating && (
                          <View style={styles.ratingIconContainer}>
                            <Ionicons 
                              name={review.rating === 'loved' ? 'heart' : review.rating === 'liked' ? 'thumbs-up' : 'thumbs-down'} 
                              size={14} 
                              color="#fff" 
                            />
                          </View>
                        )}
                        
                        {/* Three dots menu for user's own reviews */}
                        {review.username === userProfile?.username && (
                          <TouchableOpacity 
                            style={styles.reviewMenuButton}
                            onPress={() => handleDeleteReview(review.id)}
                          >
                            <Ionicons name="ellipsis-horizontal" size={16} color="#666" />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </View>
              </View>
              
              <Text style={styles.reviewText}>{review.text}</Text>
              

              

            </View>
          ))}
        </View>
        
        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    padding: 8,
  },
  headerContent: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  movieTitle: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  headerSpacer: {
    width: 40,
  },
  sortContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  sortLabel: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  sortButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#1A1A1A',
  },
  sortButtonActive: {
    backgroundColor: '#333',
    borderColor: '#555',
  },
  sortButtonText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  sortButtonTextActive: {
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  reviewsContainer: {
    padding: 16,
    gap: 16,
  },
  reviewCard: {
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  reviewerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#444',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reviewerAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  reviewerAvatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#444',
  },
            nameAndRatingContainer: {
            flex: 1,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          },
  ratingIconContainer: {
    backgroundColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderWidth: 0.3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  reviewMenuButton: {
    padding: 4,
    marginLeft: 4,
  },
  reviewerInitial: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  reviewerName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  usernameDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateSeparator: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  reviewerUsername: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  reviewDate: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  ratingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  reviewText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  reviewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  helpfulButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  helpfulText: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  replyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  replyText: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  ratingOptionContainer: {
    marginBottom: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  ratingOptionText: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  ratingButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  ratingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#181818',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  ratingButtonText: {
    fontWeight: '500',
    fontSize: 13,
    fontFamily: 'monospace',
    textTransform: 'capitalize',
  },
  bottomSpacing: {
    height: 40,
  },
  commentInputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    backgroundColor: '#0F0F0F',
  },
  commentInputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  commentInput: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    minHeight: 40,
    maxHeight: 100,
    textAlignVertical: 'top',
  },
  submitButton: {
    padding: 8,
    marginLeft: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  commentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  commentButtonText: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  commentActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  cancelButtonText: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  submitButtonText: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  submitButtonTextDisabled: {
    color: '#444',
  },
  moviePosterContainer: {
    width: 40,
    height: 60,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#333',
    marginRight: 12,
  },
  moviePoster: {
    width: '100%',
    height: '100%',
  },
});

export default ReviewsScreen; 