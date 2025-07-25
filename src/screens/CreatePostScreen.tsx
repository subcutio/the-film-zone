import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { mockUsers, mockMovies } from '../utils/mockData';
import { Movie } from '../types';
import { MovieSearchModal } from '../components/MovieSearchModal';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useLibrary } from '../context/LibraryContext';

const currentUser = mockUsers[0];
const sampleMovie = mockMovies[0]; // For demo, use the first movie

const WATCHED_WITH_OPTIONS = [
  { id: 'alone', label: 'Alone', icon: 'person' },
  { id: 'partner', label: 'Partner', icon: 'heart' },
  { id: 'friends', label: 'Friends', icon: 'people' },
  { id: 'family', label: 'Family', icon: 'home' },
  { id: 'date', label: 'Date', icon: 'rose' },
  { id: 'tag', label: 'Tag', icon: 'at' },
];

interface CreatePostModalContentProps {
  onClose: () => void;
  onPost: (post: any) => void;
}

export const CreatePostModalContent: React.FC<CreatePostModalContentProps> = ({ onClose, onPost }) => {
  const scrollViewRef = useRef<ScrollView>(null);
  const { addToLibrary, addReview, addWatchedDate } = useLibrary();
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [isReviewActive, setIsReviewActive] = useState(false);
  const [comment, setComment] = useState('');
  const [stamped, setStamped] = useState(false);
  const [rating, setRating] = useState<'loved' | 'liked' | 'disliked' | null>(null);
  
  // Tag states
  const [selectedSocialTags, setSelectedSocialTags] = useState<string[]>([]);
  const [selectedLocationTag, setSelectedLocationTag] = useState<string | null>(null);
  const [selectedNotableTags, setSelectedNotableTags] = useState<string[]>([]);
  const [showTags, setShowTags] = useState(false);
  const [showMovieSearch, setShowMovieSearch] = useState(false);
  
  // Watched details state
  const [watchDate, setWatchDate] = useState<Date>(new Date());
  const [watchedWith, setWatchedWith] = useState<string>('');
  const [taggedFriend, setTaggedFriend] = useState<string>('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [hasSelectedDate, setHasSelectedDate] = useState(true);
  const [noDateSelected, setNoDateSelected] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [review, setReview] = useState<string>('');

  const handleSelectMovie = () => {
    // Open the movie search modal
    setShowMovieSearch(true);
  };
  const handleRemoveMovie = () => setSelectedMovie(null);
  const handleStamp = () => setStamped(!stamped);
  const handleRating = (ratingType: 'loved' | 'liked' | 'disliked') => {
    setRating(rating === ratingType ? null : ratingType);
  };
  const handleShowTags = () => setShowTags(!showTags);
  
  // Tag handlers
  const handleSocialTag = (tag: string) => {
    setSelectedSocialTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };
  
  const handleLocationTag = (tag: string) => {
    setSelectedLocationTag(prev => prev === tag ? null : tag);
  };
  
  const handleNotableTag = (tag: string) => {
    setSelectedNotableTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };
  
  // Smart toggle for tags section - keeps tags selected when toggling container
  const handleTagsContainerPress = () => {
    // If tags are selected, just toggle visibility
    if (totalSelectedTags > 0) {
      setShowTags(!showTags);
    } else {
      // If no tags selected, toggle visibility
      setShowTags(!showTags);
    }
  };
  
  // Direct toggle for the circle/checkmark
  const handleTagsCirclePress = () => {
    setShowTags(!showTags);
  };

  // Date picker handlers
  const handleDatePress = () => {
    setShowDatePicker(true);
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (selectedDate) {
      setTempDate(selectedDate);
    }
  };
  
  const canPost = selectedMovie;
  
  // Get total selected tags count
  const totalSelectedTags = selectedSocialTags.length + (selectedLocationTag ? 1 : 0) + selectedNotableTags.length;
  
  const handlePost = () => {
    if (canPost && selectedMovie) {
      // Add movie to library as watched
      const movieToAdd = {
        ...selectedMovie,
        genre: selectedMovie.genre?.join(', '),
        isWatched: true,
        watchStatus: 'watched' as const,
        watchedDates: [watchDate.toISOString()],
        watchedWith: watchedWith ? [watchedWith] : ['alone'],
        rating: rating || null,
        dateAdded: new Date().toISOString(),
      };
      
      addToLibrary(movieToAdd);
      
      // Add review if user wrote one
      if (review.trim().length > 0 && rating) {
        const newReview = {
          id: Date.now().toString(),
          movieId: selectedMovie.id,
          movieTitle: selectedMovie.title,
          moviePoster: selectedMovie.poster,
          movieGenre: selectedMovie.genre?.join(', '),
          reviewText: review,
          rating: rating,
          dateAdded: new Date().toISOString(),
          watchedWith: watchedWith || 'alone',
          movieYear: selectedMovie.year.toString(),
        };
        
        addReview(newReview);
      }
      
      // Add watched date
      addWatchedDate(selectedMovie.id, watchDate.toISOString());
      
      // Create post for feed (optional)
      const newPost = {
        id: Date.now().toString(),
        user: currentUser,
        movie: selectedMovie,
        content: review,
        timestamp: new Date().toISOString(),
        likes: 0,
        retweets: 0,
        replies: 0,
        bookmarks: 0,
        isLiked: false,
        isRetweeted: false,
        isBookmarked: false,
        spoiler: false,
        rating: rating,
      };
      
      onPost(newPost);
      onClose();
    }
  };

  const renderRatingOptions = () => {
    const ratingOptions = [
      { type: 'loved', text: 'I loved it', icon: 'diamond', color: '#FF6B6B' },
      { type: 'liked', text: 'I liked it', icon: 'diamond', color: '#4ECDC4' },
      { type: 'disliked', text: 'I didn\'t like it', icon: 'diamond', color: '#95A5A6' },
    ];

    return (
      <View style={styles.ratingOptionsContainer}>
        {ratingOptions.map((option) => (
          <TouchableOpacity
            key={option.type}
            style={[
              styles.ratingOption,
              rating === option.type && styles.ratingOptionSelected,
              rating === option.type && { borderColor: option.color }
            ]}
            onPress={() => handleRating(option.type as 'loved' | 'liked' | 'disliked')}
          >
            <View style={[
              styles.iconCircle,
              rating === option.type && { backgroundColor: option.color }
            ]}>
              <Ionicons
                name={option.icon as any}
                size={28}
                color={rating === option.type ? '#fff' : option.color}
              />
            </View>
            <Text style={[
              styles.ratingOptionText,
              rating === option.type && { color: option.color }
            ]}>
              {option.text}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderTagSection = (title: string, tags: string[], selectedTags: string[], onTagPress: (tag: string) => void, multiSelect: boolean = true) => (
    <View style={styles.tagSection}>
      <Text style={styles.tagSectionTitle}>{title}</Text>
      <View style={styles.tagContainer}>
        {tags.map((tag) => {
          const isSelected = multiSelect ? selectedTags.includes(tag) : selectedTags[0] === tag;
          return (
            <TouchableOpacity
              key={tag}
              style={[styles.tag, isSelected && styles.tagSelected]}
              onPress={() => onTagPress(tag)}
            >
              <Text style={[styles.tagText, isSelected && styles.tagTextSelected]}>
                {tag}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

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
          onPress={handlePost}
          disabled={!canPost}
        >
                        <Text style={[styles.postButtonText, !canPost && { color: '#888' }]}>Done</Text>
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

            {/* Watch Date Section */}
            {selectedMovie && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Watch date</Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity 
                    style={[
                      styles.dateButton,
                      { flex: 1, minWidth: 0 },
                      hasSelectedDate && styles.dateButtonSelected
                    ]} 
                    onPress={handleDatePress}
                  >
                    <Ionicons 
                      name="calendar" 
                      size={20} 
                      color={hasSelectedDate ? '#4ECDC4' : '#888'} 
                    />
                    <Text style={[
                      styles.dateText,
                      hasSelectedDate && styles.dateTextSelected
                    ]} numberOfLines={1} ellipsizeMode="tail">
                      {watchDate.toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </Text>
                    <Ionicons 
                      name="chevron-forward" 
                      size={16} 
                      color={hasSelectedDate ? '#4ECDC4' : '#888'} 
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.noDateButton,
                      noDateSelected && styles.optionButtonSelected
                    ]}
                    onPress={() => {
                      if (noDateSelected) {
                        setNoDateSelected(false);
                        setHasSelectedDate(true);
                        setWatchDate(new Date());
                      } else {
                        setNoDateSelected(true);
                        setHasSelectedDate(false);
                      }
                    }}
                  >
                    <Text style={styles.noDateButtonText}>No Date</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Watched With Section */}
            {selectedMovie && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Who did you watch it with?</Text>
                <View style={styles.optionsGrid}>
                  {WATCHED_WITH_OPTIONS.map((option) => (
                    <TouchableOpacity
                      key={option.id}
                      style={[
                        styles.optionButton,
                        watchedWith === option.id && styles.optionButtonSelected
                      ]}
                      onPress={() => setWatchedWith(option.id)}
                    >
                      <Ionicons 
                        name={option.icon as any} 
                        size={20} 
                        color={watchedWith === option.id ? '#fff' : '#888'} 
                      />
                      <Text style={[
                        styles.optionText,
                        watchedWith === option.id && styles.optionTextSelected
                      ]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                
                {/* Tag Friend Input */}
                {watchedWith === 'tag' && (
                  <View style={styles.tagFriendContainer}>
                    <Text style={styles.tagFriendLabel}>Tag a friend:</Text>
                    <TextInput
                      style={styles.tagFriendInput}
                      placeholder="Enter friend's username..."
                      placeholderTextColor="#666"
                      value={taggedFriend}
                      onChangeText={setTaggedFriend}
                    />
                  </View>
                )}
              </View>
            )}

            {/* Rating Section */}
            {selectedMovie && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>How did you feel about it?</Text>
                <View style={styles.ratingButtonsContainer}>
                  <TouchableOpacity
                    style={[
                      styles.ratingButton,
                      rating === 'loved' && styles.ratingButtonSelected
                    ]}
                    onPress={() => setRating('loved')}
                  >
                    <Text style={[
                      styles.ratingButtonText,
                      rating === 'loved' && styles.ratingButtonTextSelected
                    ]}>
                      Loved
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.ratingButton,
                      rating === 'liked' && styles.ratingButtonSelected
                    ]}
                    onPress={() => setRating('liked')}
                  >
                    <Text style={[
                      styles.ratingButtonText,
                      rating === 'liked' && styles.ratingButtonTextSelected
                    ]}>
                      Liked
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.ratingButton,
                      rating === 'disliked' && styles.ratingButtonSelected
                    ]}
                    onPress={() => setRating('disliked')}
                  >
                    <Text style={[
                      styles.ratingButtonText,
                      rating === 'disliked' && styles.ratingButtonTextSelected
                    ]}>
                      Disliked
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
                        )}

            {/* Review Section */}
            {selectedMovie && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Write your review</Text>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Write your review here... Share what you loved, what surprised you, or what didn't work for you."
                  placeholderTextColor="#666"
                  value={review}
                  onChangeText={(text) => {
                    setReview(text);
                    if (text.length > 0 && !isReviewActive) {
                      setIsReviewActive(true);
                    } else if (text.length === 0 && isReviewActive) {
                      setIsReviewActive(false);
                    }
                  }}


                  multiline
                  numberOfLines={4}
                  blurOnSubmit={false}
                />
              </View>
            )}




          </View>
        </KeyboardAvoidingView>
      </ScrollView>

      {/* Date Picker Modal */}
      <Modal
        visible={showDatePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDatePicker(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: '#181818', borderRadius: 12, padding: 20, width: 320, alignItems: 'center' }}>
            <DateTimePicker
              value={tempDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              maximumDate={new Date()}
              minimumDate={new Date(1900, 0, 1)}
              textColor="#fff"
            />
            <View style={{ flexDirection: 'row', marginTop: 16, gap: 16 }}>
              <TouchableOpacity
                style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#222', alignItems: 'center', borderWidth: 1, borderColor: '#333' }}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#4ECDC4', alignItems: 'center', borderWidth: 1, borderColor: '#4ECDC4' }}
                onPress={() => {
                  setWatchDate(tempDate);
                  setHasSelectedDate(true);
                  setShowDatePicker(false);
                  setNoDateSelected(false);
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
            setSelectedMovie(movie);
            setShowMovieSearch(false);
          }}
        />
      </Modal>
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
}); 