import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Modal, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mockUsers, mockMovies } from '../utils/mockData';
import { Movie } from '../types';
import { MovieSearchModal } from '../components/MovieSearchModal';
import { WatchedBottomSheet, RatingDetails } from '../components/RatingDetailsBottomSheet';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useLibrary } from '../context/LibraryContext';
import { useUserProfile } from '../context/UserProfileContext';

import { addUserReview, addUserWatched } from './FeedScreen';
import { getMovieDetails } from '../services/tmdbApi';
import { formatRuntime } from '../utils/runtimeUtils';

const currentUser = mockUsers[0];
const sampleMovie = mockMovies[0]; // For demo, use the first movie

interface CreatePostModalContentProps {
  onClose: () => void;
  onPost: (post: any) => void;
}

export const CreatePostModalContent: React.FC<CreatePostModalContentProps> = ({ onClose, onPost }) => {
  const scrollViewRef = useRef<ScrollView>(null);
  const { addToLibrary, addReview, addWatchedDate } = useLibrary();
  const { userProfile } = useUserProfile();

  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [showMovieSearch, setShowMovieSearch] = useState(false);
  const [showWatchedBottomSheet, setShowWatchedBottomSheet] = useState(false);
  const [rating, setRating] = useState<'loved' | 'liked' | 'disliked' | undefined>(undefined);

  const handleSelectMovie = () => {
    // Open the movie search modal
    setShowMovieSearch(true);
  };

  const handleMovieSelection = async (movie: Movie) => {
    try {
      // Fetch full movie details including runtime
      const fullMovieDetails = await getMovieDetails(movie.id.toString());
      
      console.log('CreatePostScreen Debug - Original movie.runtime:', movie.runtime);
      console.log('CreatePostScreen Debug - TMDB fullMovieDetails.runtime:', fullMovieDetails.runtime);
      console.log('CreatePostScreen Debug - TMDB runtime type:', typeof fullMovieDetails.runtime);
      
      // Update the selected movie with complete details
      const movieWithDetails = {
        ...movie,
        runtime: fullMovieDetails.runtime || movie.runtime || '',
        director: fullMovieDetails.director || movie.director || '',
        genre: fullMovieDetails.genre || movie.genre || [],
        poster: fullMovieDetails.poster || movie.poster || '',
      };
      
      console.log('CreatePostScreen Debug - Final movieWithDetails.runtime:', movieWithDetails.runtime);
      
      setSelectedMovie(movieWithDetails);
      setShowMovieSearch(false);
      // Show the watched bottom sheet immediately after movie selection
      setShowWatchedBottomSheet(true);
    } catch (error) {
      console.error('Error fetching movie details:', error);
      // Fallback to original movie data if fetch fails
      setSelectedMovie(movie);
      setShowMovieSearch(false);
      setShowWatchedBottomSheet(true);
    }
  };

  const handleRemoveMovie = () => {
    setSelectedMovie(null);
    setRating(undefined);
  };

  const handleWatchedBottomSheetClose = () => {
    setShowWatchedBottomSheet(false);
    // Reset movie selection when closing
    setSelectedMovie(null);
    setRating(undefined);
  };

  const handleWatchedBottomSheetSave = async (details: RatingDetails) => {
    if (!selectedMovie) return;

    // Format year properly
    let yearValue = '';
    if (selectedMovie.year) {
      yearValue = selectedMovie.year.toString();
    } else {
      yearValue = 'N/A';
    }

    let reviewId: string | null = null;
    // Only create a review if the user actually wrote something
    console.log('CreatePostScreen - Details recommendations:', details.recommendations);
    console.log('CreatePostScreen - Recommendations length:', details.recommendations?.trim().length);
    console.log('CreatePostScreen - About to check if review should be created');
    if (details.recommendations && details.recommendations.trim().length > 0) {
      console.log('CreatePostScreen - Creating review...');
      reviewId = `${selectedMovie.id}-review-${Date.now()}`;
      
      // Save to old LibraryContext for backward compatibility
      const review = {
        id: reviewId,
        movieId: selectedMovie.id.toString(),
        movieTitle: selectedMovie.title,
        moviePoster: selectedMovie.poster || '',
        reviewText: details.recommendations,
        rating: details.wouldRecommend || details.reviewRating || 'liked',
        dateAdded: new Date().toISOString(),
        watchDate: details.watchDate ? details.watchDate.toISOString() : undefined,
        watchedWith: details.watchedWith,
        wouldRecommend: details.wouldRecommend,
        taggedFriend: details.taggedFriend,
        recommendation: null,
        movieYear: yearValue,
        movieDirector: selectedMovie.director || '',
        movieRuntime: selectedMovie.runtime || '',
      };
      console.log('CreatePostScreen - Adding review to LibraryContext:', review);
      addReview(review);
      
      // Add to social feed if there's a review
      if (details.recommendations && details.recommendations.trim() !== '') {
        const movieForFeed: Movie = {
          id: selectedMovie.id.toString(),
          title: selectedMovie.title,
          year: parseInt(yearValue) || 0,
          poster: selectedMovie.poster || '',
          rating: selectedMovie.rating || 0,
          genre: Array.isArray(selectedMovie.genre) ? selectedMovie.genre : [selectedMovie.genre || 'Unknown'],
          director: selectedMovie.director || '',
          runtime: selectedMovie.runtime || '',
        };
        addUserReview(movieForFeed, details.recommendations, userProfile);
        console.log('🎬 Social Feed: Added review to friends feed!');
      }
    }

          // Save ALL the watch data using the same format as MovieDetailsScreen
      const movieData = {
        id: selectedMovie.id.toString(),
        title: selectedMovie.title,
        year: parseInt(yearValue) || 0,
        director: selectedMovie.director || '',
        poster: selectedMovie.poster || '',
        genre: Array.isArray(selectedMovie.genre) ? selectedMovie.genre.join(', ') : '',
        runtime: selectedMovie.runtime || '',
        dateAdded: new Date().toISOString(),
        isWatched: true,
        watchStatus: 'watched' as const,
        // Always include watchedDates - use specific date if provided, otherwise use empty array for "No Date"
        watchedDates: details.watchDate ? [details.watchDate.toISOString()] : [],
        watchedWith: details.watchedWith && details.watchedWith.trim() !== '' ? [details.watchedWith] : ['alone'],
        rating: details.reviewRating || null,
        reviewId: reviewId,
        // Additional data from bottom sheet
        taggedFriend: details.taggedFriend || null,
        selectedLists: details.selectedLists || [],
        wouldRecommend: details.wouldRecommend,
        comparisonMovie: details.comparisonMovie || null,
        comparisonResult: details.comparisonResult || null,
        eloComparisons: details.eloComparisons || [],
      };
    
    console.log('CreatePostScreen Debug - Original movie.runtime:', selectedMovie.runtime);
    console.log('CreatePostScreen Debug - Saving movie data:', movieData);
    console.log('CreatePostScreen Debug - Details from bottom sheet:', details);
    
    addToLibrary(movieData);
    
    // Only add to social feed as watched activity if there's NO review
    if (!details.recommendations || details.recommendations.trim() === '') {
      const movieForFeed: Movie = {
        id: selectedMovie.id.toString(),
        title: selectedMovie.title,
        year: parseInt(yearValue) || 0,
        poster: selectedMovie.poster || '',
        rating: selectedMovie.rating || 0,
        genre: Array.isArray(selectedMovie.genre) ? selectedMovie.genre : [selectedMovie.genre || 'Unknown'],
        director: selectedMovie.director || '',
        runtime: selectedMovie.runtime || '',
      };
              addUserWatched(movieForFeed, userProfile);
      console.log('🎬 Social Feed: Added watched activity to friends feed!');
    }
    
    // Create post for feed
    const newPost = {
      id: Date.now().toString(),
      user: currentUser,
      movie: selectedMovie,
      content: details.recommendations || '',
      timestamp: new Date().toISOString(),
      likes: 0,
      retweets: 0,
      replies: 0,
      bookmarks: 0,
      isLiked: false,
      isRetweeted: false,
      isBookmarked: false,
      spoiler: false,
      rating: details.reviewRating || details.wouldRecommend || null,
    };
    
         onPost(newPost);
     setShowWatchedBottomSheet(false);
     setSelectedMovie(null);
     setRating(undefined);
     onClose();
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#111' }}>
      {/* Header */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backButton} onPress={onClose}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerBarTitle}>Log</Text>
        <TouchableOpacity
          style={styles.postButton}
          onPress={() => {
            if (selectedMovie) {
              setShowWatchedBottomSheet(true);
            }
          }}
          disabled={!selectedMovie}
        >
          <Text style={[styles.postButtonText, !selectedMovie && { color: '#888' }]}>Done</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView 
        ref={scrollViewRef}
        style={{ flex: 1 }} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 150 }}
        automaticallyAdjustKeyboardInsets={true}
      >
        <KeyboardAvoidingView 
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <View style={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 100 }}>
            
            {/* Movie Picker */}
            <View style={{ marginTop: 20 }}>
              {selectedMovie ? (
                <View style={styles.movieCard}>
                  <Image source={{ uri: selectedMovie.poster }} style={styles.moviePoster} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.movieTitle}>{selectedMovie.title}</Text>
                    <Text style={styles.movieDirector}>Dir. {selectedMovie.director}</Text>
                    {selectedMovie.runtime && (
                      <Text style={styles.movieRuntime}>{formatRuntime(selectedMovie.runtime)}</Text>
                    )}
                  </View>
                  <TouchableOpacity onPress={handleRemoveMovie} style={styles.removeMovieButton}>
                    <Ionicons name="close" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.addTitleRow} onPress={handleSelectMovie}>
                  <Ionicons name="add" size={24} color="#888" style={{ marginRight: 12 }} />
                  <Text style={styles.addTitleText}>Add title</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Instructions */}
            {selectedMovie && (
              <View style={styles.instructionsContainer}>
                <Text style={styles.instructionsText}>
                  Tap "Done" to add details about your watch
                </Text>
              </View>
            )}

          </View>
        </KeyboardAvoidingView>
      </ScrollView>

      {/* Movie Search Modal */}
      <Modal
        visible={showMovieSearch}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowMovieSearch(false)}
      >
        <MovieSearchModal
          onClose={() => setShowMovieSearch(false)}
          onSelectMovie={(movie) => {
            handleMovieSelection(movie);
          }}
        />
      </Modal>

      {/* Watched Bottom Sheet - Same component used in MovieDetailsScreen */}
      <WatchedBottomSheet
        isVisible={showWatchedBottomSheet}
        onClose={handleWatchedBottomSheetClose}
        onSave={handleWatchedBottomSheetSave}
        selectedRating={rating}
        movieTitle={selectedMovie?.title || ''}
        moviePoster={selectedMovie?.poster || ''}
        movieYear={selectedMovie?.year ? selectedMovie.year.toString() : 'N/A'}
        movieDirector={selectedMovie?.director || ''}
        movieGenre={Array.isArray(selectedMovie?.genre) ? selectedMovie.genre.join(', ') : selectedMovie?.genre || ''}
        movieRuntime={selectedMovie?.runtime || ''}
        movieId={selectedMovie?.id?.toString() || ''}
        mode="rating"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#111',
    paddingTop: 18,
    paddingBottom: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#222',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBarTitle: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
    textAlign: 'center',
    flex: 1,
  },
  postButton: {
    minWidth: 48,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  postButtonText: {
    color: '#1DA1F2',
    fontWeight: '700',
    fontSize: 16,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  movieCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 10,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 10,
  },
  moviePoster: {
    width: 40,
    height: 60,
    borderRadius: 6,
    marginRight: 12,
  },
  movieTitle: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  movieDirector: {
    color: '#aaa',
    fontSize: 13,
    marginTop: 2,
  },
  movieRuntime: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  removeMovieButton: {
    marginLeft: 8,
    padding: 4,
  },
  addTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
  },
  addTitleText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  stampRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: 16,
    marginBottom: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
  },
  stampCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#444',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
    marginTop: 2,
  },
  stampCircleActive: {
    borderColor: '#1DA1F2',
    backgroundColor: '#222',
  },
  stampTextContainer: {
    flex: 1,
  },
  stampText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
    marginBottom: 2,
  },
  stampSubtext: {
    color: '#888',
    fontSize: 13,
  },
  commentBox: {
    backgroundColor: '#111',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    minHeight: 100,
    justifyContent: 'flex-start',
  },
  commentInput: {
    color: '#fff',
    fontSize: 16,
    padding: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  ratingContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
  },
  ratingTitle: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  ratingOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  ratingOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#111',
  },
  ratingOptionSelected: {
    backgroundColor: '#222',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ratingOptionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  tagsContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
  },
  tagSection: {
    marginBottom: 16,
  },
  tagSectionTitle: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
    marginBottom: 8,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 20,
    backgroundColor: '#111',
    marginRight: 6,
    marginBottom: 6,
  },
  tagSelected: {
    borderColor: '#1DA1F2',
    backgroundColor: '#1a3a4a',
  },
  tagText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },
  tagTextSelected: {
    color: '#1DA1F2',
    fontWeight: '600',
  },
  // New styles for watched details
  section: {
    marginHorizontal: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
    marginBottom: 12,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#444',
    gap: 8,
  },
  dateButtonSelected: {
    borderColor: '#fff',
    backgroundColor: 'transparent',
  },
  dateText: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
  },
  dateTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  noDateButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDateButtonText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#555',
    gap: 8,
    minWidth: 80,
  },
  optionButtonSelected: {
    backgroundColor: '#333',
    borderColor: '#fff',
  },
  optionText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
  },
  optionTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  tagFriendContainer: {
    marginTop: 12,
  },
  tagFriendLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  tagFriendInput: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: '#fff',
    fontSize: 14,
  },
  reviewInput: {
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    padding: 16,
    color: '#fff',
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 100,
    maxHeight: 200,
  },
  ratingButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  ratingButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#444',
  },
  ratingButtonSelected: {
    backgroundColor: '#222',
    borderColor: '#444',
  },
  ratingButtonText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
  },
  ratingButtonTextSelected: {
    color: '#fff',
  },
  watchedDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#444',
    gap: 8,
  },
  watchedDetailsButtonText: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
  },
  dateContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  instructionsContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
  },
  instructionsText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
  },
}); 