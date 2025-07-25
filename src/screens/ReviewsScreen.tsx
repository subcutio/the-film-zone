import React, { useState } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useLibrary } from '../context/LibraryContext';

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
    };
  };
}

const ReviewsScreen: React.FC<ReviewsScreenProps> = ({ route }) => {
  const { movieId, movieTitle, totalReviews, moviePoster, movieYear } = route.params;
  const navigation = useNavigation();
  const [sortBy, setSortBy] = useState<'recent' | 'helpful' | 'friends'>('recent');
  const [commentText, setCommentText] = useState('');
  const [isCommentExpanded, setIsCommentExpanded] = useState(false);
  const [commentRating, setCommentRating] = useState<'loved' | 'liked' | 'disliked' | null>(null);
  const { addToLibrary, addReview } = useLibrary();

  // Change reviews to state
  const [reviews, setReviews] = useState<Review[]>([
    {
      id: '1',
      reviewer: 'John Doe',
      username: '@johndoe',
      rating: 'loved',
      date: '2 days ago',
      text: 'Absolutely stunning cinematography and compelling storytelling. The director\'s vision really shines through in every frame. The performances were outstanding, especially from the lead actor who brought such depth to their character. The pacing was perfect, keeping me engaged from start to finish. Highly recommend this film to anyone who appreciates thoughtful, well-crafted cinema.',
      helpful: 24,
      avatar: 'J',
      fromFriends: false,
    },
    {
      id: '2',
      reviewer: 'Sarah Wilson',
      username: '@sarahw',
      rating: 'liked',
      date: '1 week ago',
      text: 'Great performances from the cast, especially the lead actor. The plot was engaging though a bit predictable in places. The cinematography was beautiful and the soundtrack complemented the story well. While it didn\'t completely blow me away, it was definitely worth watching and I\'d recommend it to fans of the genre.',
      helpful: 18,
      avatar: 'S',
      fromFriends: true,
    },
    {
      id: '3',
      reviewer: 'Mike Chen',
      username: '@mikechen',
      rating: 'loved',
      date: '2 weeks ago',
      text: 'A masterpiece! The soundtrack perfectly complements the visual storytelling. This is what cinema is all about. Every element works together harmoniously - the acting, direction, cinematography, and music all contribute to creating an unforgettable experience. I was completely immersed from the opening scene to the final credits.',
      helpful: 42,
      avatar: 'M',
      fromFriends: false,
    },
    {
      id: '4',
      reviewer: 'Emma Rodriguez',
      username: '@emmarod',
      rating: 'liked',
      date: '3 weeks ago',
      text: 'Really enjoyed this film. The character development was excellent and the story had some unexpected twists that kept me guessing. The production quality was top-notch and the attention to detail was impressive. While it might not be for everyone, I found it to be a rewarding viewing experience.',
      helpful: 15,
      avatar: 'E',
      fromFriends: true,
    },
    {
      id: '5',
      reviewer: 'David Kim',
      username: '@davidkim',
      rating: 'disliked',
      date: '1 month ago',
      text: 'Solid film with good performances. The story was interesting but could have been developed a bit more. The pacing was a bit slow in the middle section, but it picked up towards the end. Overall, it\'s a decent watch but not something I\'d necessarily watch again.',
      helpful: 8,
      avatar: 'D',
      fromFriends: false,
    },
    {
      id: '6',
      reviewer: 'Lisa Thompson',
      username: '@lisat',
      rating: 'loved',
      date: '1 month ago',
      text: 'Exceptional filmmaking! The director\'s vision is clear and the execution is flawless. The performances are nuanced and authentic, the cinematography is breathtaking, and the story is both entertaining and thought-provoking. This is the kind of film that stays with you long after the credits roll.',
      helpful: 31,
      avatar: 'L',
      fromFriends: true,
    },
    {
      id: '7',
      reviewer: 'Alex Johnson',
      username: '@alexj',
      rating: 'loved',
      date: '3 days ago',
      text: 'Wow, this movie blew me away! The storytelling is masterful and the character arcs are perfectly developed. I love how the director handled the pacing - it never felt rushed or slow. The cinematography is absolutely gorgeous and the score enhances every emotional moment. This is definitely going on my list of favorites!',
      helpful: 28,
      avatar: 'A',
      fromFriends: true,
    },
    {
      id: '8',
      reviewer: 'Maria Garcia',
      username: '@mariag',
      rating: 'liked',
      date: '5 days ago',
      text: 'Really solid film with great performances all around. The story kept me engaged throughout and I appreciated the attention to detail in the production design. While it might not be groundbreaking, it\'s definitely well-crafted and entertaining. I\'d recommend it to anyone looking for a quality movie night.',
      helpful: 12,
      avatar: 'M',
      fromFriends: true,
    },
  ]);

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleSortChange = (newSort: 'recent' | 'helpful' | 'friends') => {
    setSortBy(newSort);
    // In real app, this would trigger a re-fetch of reviews with new sorting
  };

  const handleSubmitComment = () => {
    if (commentText.trim()) {
      // Add new comment to reviews list
      const newReview = {
        id: Date.now().toString(),
        reviewer: 'You',
        username: '@you',
        rating: commentRating, // Use the selected rating
        date: 'Just now',
        text: commentText,
        helpful: 0,
        avatar: 'Y',
        fromFriends: false,
      };
      setReviews([newReview, ...reviews]);
      // If user also selected a rating, mark as watched and add review to library
      if (commentRating) {
        addToLibrary({
          id: movieId,
          title: movieTitle,
          year: parseInt(movieYear || '0') || 0,
          director: '',
          poster: moviePoster || '',
          dateAdded: new Date().toISOString(),
          isWatched: true,
          rating: commentRating,
        });
        addReview({
          id: `${movieId}-review-${Date.now()}`,
          movieId: movieId,
          movieTitle: movieTitle,
          moviePoster: moviePoster || '',
          reviewText: commentText,
          rating: commentRating,
          dateAdded: new Date().toISOString(),
          movieYear: movieYear || '',
        });
      }
      setCommentText('');
      setCommentRating(null);
      setIsCommentExpanded(false);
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

  // Filter and sort reviews based on selected option
  const getFilteredReviews = () => {
    let filteredReviews = [...reviews];
    
    switch (sortBy) {
      case 'friends':
        filteredReviews = reviews.filter(review => review.fromFriends);
        break;
      case 'helpful':
        filteredReviews.sort((a, b) => b.helpful - a.helpful);
        break;
      case 'recent':
      default:
        // Keep original order for recent
        break;
    }
    
    return filteredReviews;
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
        <Text style={styles.sortLabel}>Sort by:</Text>
        <View style={styles.sortButtons}>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'recent' && styles.sortButtonActive]}
            onPress={() => handleSortChange('recent')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'recent' && styles.sortButtonTextActive]}>
              Recent
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'helpful' && styles.sortButtonActive]}
            onPress={() => handleSortChange('helpful')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'helpful' && styles.sortButtonTextActive]}>
              Top
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'friends' && styles.sortButtonActive]}
            onPress={() => handleSortChange('friends')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'friends' && styles.sortButtonTextActive]}>
              From Friends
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
                    <Text style={styles.reviewerInitial}>{review.avatar}</Text>
                  </View>
                  <View>
                    <View style={styles.nameRow}>
                    <Text style={styles.reviewerName}>{review.reviewer}</Text>
                    <Text style={styles.reviewerUsername}>{review.username}</Text>
                </View>
                  </View>
                </View>
                <Text style={styles.reviewDate}>{review.date}</Text>
              </View>
              
              <Text style={styles.reviewText}>{review.text}</Text>
              
              {/* Show rating option for comments without ratings */}
              
              <View style={styles.reviewActions}>
                <TouchableOpacity style={styles.helpfulButton}>
                  <Ionicons name="flash" size={16} color="#888" />
                  <Text style={styles.helpfulText}>{review.helpful}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.replyButton}>
                  <Ionicons name="chatbubble-outline" size={16} color="#888" />
                  <Text style={styles.replyText}>Reply</Text>
                </TouchableOpacity>
              </View>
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
    gap: 16,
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