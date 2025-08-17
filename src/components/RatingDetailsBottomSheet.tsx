import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  ScrollView,
  KeyboardAvoidingView, 
  Platform,
  Image,
  ToastAndroid,
  Alert,
  Modal
} from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { auth } from '../config/firebase';

interface WatchedBottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  onSave: (details: RatingDetails) => void;
  onDone?: () => void;
  selectedRating?: 'loved' | 'liked' | 'disliked';
  movieTitle: string;
  moviePoster?: string;
  movieYear?: string;
  movieDirector?: string;
  movieGenre?: string;
  movieRuntime?: string;
  mode?: 'rating' | 'review';
  movieId?: string;
}

export interface RatingDetails {
  watchedWith: string;
  watchDate?: Date;
  recommendations: string;
  taggedFriend: string;
  selectedLists: string[];
  comparisonMovie?: {id: string, title: string, poster: string};
  comparisonResult?: 'current' | 'other' | 'equal';
  reviewRating?: 'loved' | 'liked' | 'disliked';
  eloComparisons?: Array<{
    currentMovieId: string;
    otherMovieId: string;
    winner: 'current' | 'other' | 'equal';
    currentMovieRating: number;
    otherMovieRating: number;
  }>;
  wouldRecommend?: 'loved' | 'liked' | 'disliked';
}

const WATCHED_WITH_OPTIONS = [
  { id: 'alone', label: 'Alone', icon: 'person' },
  { id: 'partner', label: 'Partner', icon: 'heart' },
  { id: 'friends', label: 'Friends', icon: 'people' },
  { id: 'family', label: 'Family', icon: 'home' },
  { id: 'date', label: 'Date', icon: 'rose' },
  { id: 'tag', label: 'Tag', icon: 'at' },
];

// Remove LIST_OPTIONS constant

export const WatchedBottomSheet: React.FC<WatchedBottomSheetProps> = ({
  isVisible,
  onClose,
  onSave,
  onDone,
  selectedRating,
  movieTitle,
  moviePoster,
  movieYear,
  movieDirector,
  movieGenre,
  movieRuntime,
  mode = 'rating',
  movieId,
}) => {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const [watchedWith, setWatchedWith] = useState<string>('');
  const [watchDate, setWatchDate] = useState<Date>(new Date());
  const [taggedFriend, setTaggedFriend] = useState<string>('');
  const [showComparison, setShowComparison] = useState(false);
  const [comparisonMovie, setComparisonMovie] = useState<{id: string, title: string, poster: string} | null>(null);
  const [comparisonResult, setComparisonResult] = useState<'current' | 'other' | 'equal' | null>(null);
  const [comparisonRound, setComparisonRound] = useState(1);
  const [comparisonHistory, setComparisonHistory] = useState<Array<{
    round: number;
    currentMovie: string;
    otherMovie: string;
    result: 'current' | 'other' | 'equal';
  }>>([]);
  const [reviewPosted, setReviewPosted] = useState(false);
  const [reviewRating, setReviewRating] = useState<'loved' | 'liked' | 'disliked' | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [hasSelectedDate, setHasSelectedDate] = useState(true);
  const [showDateConfirmation, setShowDateConfirmation] = useState(false);
  const [showEloComparison, setShowEloComparison] = useState(false);
  const [eloComparisons, setEloComparisons] = useState<Array<{
    currentMovieId: string;
    otherMovieId: string;
    winner: 'current' | 'other' | 'equal';
    currentMovieRating: number;
    otherMovieRating: number;
  }>>([]);
  const [currentEloRound, setCurrentEloRound] = useState(1);
  const [currentComparisonMovie, setCurrentComparisonMovie] = useState<any>(null);
  const [eloComparisonResults, setEloComparisonResults] = useState<Array<{
    round: number;
    currentMovie: string;
    otherMovie: string;
    result: 'current' | 'other' | 'equal';
  }>>([]);
  const [selectedLists, setSelectedLists] = useState<string[]>([]);
  const [showListSelector, setShowListSelector] = useState(false);
  const [showCreateList, setShowCreateList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [customLists, setCustomLists] = useState<Array<{id: string, label: string, icon: string, color: string}>>([]);
  const [watchedCount, setWatchedCount] = useState(0);
  // Add wouldRecommend state back
  const [wouldRecommend, setWouldRecommend] = useState<'loved' | 'liked' | 'disliked' | undefined>(undefined);
  // Add review text state

  // Remove watchLists state
  // const [watchLists, setWatchLists] = useState<string[]>([]);
  const [noDateSelected, setNoDateSelected] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(new Date());

  const scrollViewRef = useRef<ScrollView>(null);
  const reviewInputRef = useRef<any>(null);
  
  // Use the LibraryContext


  // Reset scroll position when modal becomes visible
  useEffect(() => {
    if (isVisible && scrollViewRef.current) {
      // Small delay to ensure the modal is fully rendered
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: false });
      }, 100);
    }
  }, [isVisible]);

  // Mock data for previously rated movies (in real app, this would come from user's rating history)
  const previouslyRatedMovies = [
    {
      id: '1',
      title: 'Inception',
      poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg'
    },
    {
      id: '2',
      title: 'The Matrix',
      poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg'
    },
    {
      id: '3',
      title: 'Interstellar',
      poster: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg'
    },
    {
      id: '4',
      title: 'Blade Runner 2049',
      poster: 'https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg'
    },
    {
      id: '5',
      title: 'Mad Max: Fury Road',
      poster: 'https://image.tmdb.org/t/p/w500/hA2ple9q4qnwxp3hKVNhroR2dfP.jpg'
    },
    {
      id: '6',
      title: 'The Dark Knight',
      poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg'
    },
    {
      id: '7',
      title: 'Pulp Fiction',
      poster: 'https://image.tmdb.org/t/p/w500/fIE3lAGcZDV1G6XM5KmuWnNsPp1.jpg'
    },
    {
      id: '8',
      title: 'Fight Club',
      poster: 'https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg'
    }
  ];

  // Get the current comparison movie based on round
  const getCurrentComparisonMovie = () => {
    if (comparisonRound <= previouslyRatedMovies.length) {
      return previouslyRatedMovies[comparisonRound - 1];
    }
    return null;
  };

  const handleNextRound = () => {
    if (comparisonResult) {
      const currentComparisonMovie = getCurrentComparisonMovie();
      if (currentComparisonMovie) {
        setComparisonHistory(prev => [...prev, {
          round: comparisonRound,
          currentMovie: movieTitle,
          otherMovie: currentComparisonMovie.title,
          result: comparisonResult
        }]);
      }
      
      if (comparisonRound < 3) {
        setComparisonRound(prev => prev + 1);
        setComparisonResult(null);
        setComparisonMovie(getCurrentComparisonMovie());
      } else {
        // All rounds completed
        setShowComparison(false);
      }
    }
  };

  const resetComparison = () => {
    setComparisonRound(1);
    setComparisonResult(null);
    setComparisonHistory([]);
    setComparisonMovie(getCurrentComparisonMovie());
  };

  const snapPoints = useMemo(() => ['85%'], []);

  React.useEffect(() => {
    if (isVisible && bottomSheetRef.current) {
      // Small delay to ensure the component is mounted
      setTimeout(() => {
      bottomSheetRef.current?.expand();
      }, 100);
    }
  }, [isVisible]);

  React.useEffect(() => {
    if (showComparison && comparisonRound === 1) {
      setComparisonMovie(getCurrentComparisonMovie());
    }
  }, [showComparison]);

  // Initialize Elo comparison automatically when component loads
  React.useEffect(() => {
    if (isVisible && mode === 'rating') {
      setShowEloComparison(true);
      setCurrentEloRound(1);
      setEloComparisons([]);
      setEloComparisonResults([]);
    }
  }, [isVisible, mode]);

  const resetFields = () => {
    setWatchedWith('');
    setWatchDate(new Date());
    setTaggedFriend('');
    setReviewPosted(false);
    setReviewRating(null);
    setShowDatePicker(false);
    setHasSelectedDate(true);
    setShowDateConfirmation(false);
    setSelectedLists([]);
    setWouldRecommend(undefined);

    setNoDateSelected(false);
  };

  const handleClose = useCallback(() => {
    resetFields();
    bottomSheetRef.current?.close();
    onClose();
  }, [onClose]);

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setWatchDate(selectedDate);
      setHasSelectedDate(true);
      setNoDateSelected(false);
    }
  };

  const handleDatePress = () => {
    setTempDate(watchDate);
    setShowDatePicker(true);
    setHasSelectedDate(true);
    setNoDateSelected(false);
  };

  const handleConfirmDateChange = () => {
    setShowDateConfirmation(false);
    setShowDatePicker(true);
  };

  const handleCancelDateChange = () => {
    setShowDateConfirmation(false);
  };

  const handleEloComparison = (result: 'current' | 'other' | 'equal') => {
    const currentComparisonMovie = getCurrentComparisonMovie();
    if (currentComparisonMovie) {
      setEloComparisons(prev => [...prev, {
        currentMovieId: movieTitle,
        otherMovieId: currentComparisonMovie.title,
        winner: result,
        currentMovieRating: 1500, // Default Elo rating
        otherMovieRating: 1500, // Default Elo rating
      }]);
      
      if (currentEloRound < 3) {
        setCurrentEloRound(prev => prev + 1);
      } else {
        // All 3 rounds completed
        setShowEloComparison(false);
        // No more recommendation logic
      }
    }
  };

  const handleSave = async () => {
    // Ensure we have a watchedWith value
    const finalWatchedWith = watchedWith || 'alone';
    
    console.log('RatingDetailsBottomSheet - handleSave called');
    console.log('RatingDetailsBottomSheet - mode:', mode);
    console.log('RatingDetailsBottomSheet - reviewPosted:', reviewPosted);

    
    const details: RatingDetails = {
      watchedWith: finalWatchedWith,
      ...(hasSelectedDate ? { watchDate } : {}),
      recommendations: '', // No review text
      taggedFriend: finalWatchedWith === 'tag' ? taggedFriend : '',
      selectedLists,
      reviewRating: selectedRating || reviewRating || undefined,
      ...(wouldRecommend !== undefined ? { wouldRecommend } : {}),
    };

    console.log('RatingDetailsBottomSheet - Final details object:', details);



    // Always call onSave for rating mode
    if (mode === 'rating') {
      console.log('RatingDetailsBottomSheet - Calling onSave for rating mode');
      onSave(details);
    } else if (mode === 'review' && !reviewPosted) {
      console.log('RatingDetailsBottomSheet - Setting reviewPosted to true');
      setReviewPosted(true);
      // Don't close yet, show follow-up options
    } else {
      console.log('RatingDetailsBottomSheet - Calling onSave for other mode');
      onSave(details);
    }
  };

  // Check if any field has been completed
  const isAnyFieldCompleted = () => {
    return watchedWith !== '' || 
           (watchedWith && watchedWith === 'tag' && taggedFriend.trim() !== '') ||
           (mode === 'review' && reviewRating !== null) ||
           hasSelectedDate ||
           wouldRecommend !== undefined;
  };

  const getRatingColor = () => {
    switch (selectedRating) {
      case 'loved': return '#FF6B6B';
      case 'liked': return '#4ECDC4';
      case 'disliked': return '#95A5A6';
      default: return '#888';
    }
  };

  const getRatingIcon = () => {
    switch (selectedRating) {
      case 'loved': return 'heart';
      case 'liked': return 'thumbs-up';
      case 'disliked': return 'thumbs-down';
      default: return 'star';
    }
  };

  const getRatingText = () => {
    switch (selectedRating) {
      case 'loved': return 'I LOVED';
      case 'liked': return 'I LIKED';
      case 'disliked': return 'I DISLIKED';
      default: return 'RATED';
    }
  };

  if (!isVisible) {
    return null;
  }

  return (
    <BottomSheet
        ref={bottomSheetRef}
        index={0}
        snapPoints={snapPoints}
        onClose={handleClose}
        backgroundStyle={styles.bottomSheetBackground}
        handleIndicatorStyle={styles.handleIndicator}
        enablePanDownToClose={false}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
      >
      <BottomSheetView style={styles.container}>
        <KeyboardAvoidingView 
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView 
            ref={scrollViewRef}
            style={styles.scrollView} 
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.scrollViewContent, { paddingBottom: 150 }]}
            automaticallyAdjustKeyboardInsets={true}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerContent}>
                <View style={styles.savedBadge}>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={[styles.ratingText, { color: '#fff' }]}>
                    WATCHED
                  </Text>
                </View>
                <Text style={styles.movieTitle}>{movieTitle}</Text>
              </View>
              <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Watch Date Section - Only show in rating mode */}
            {mode === 'rating' && (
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
                        console.log('Bottom sheet - No Date button: switching to date mode');
                      } else {
                        setNoDateSelected(true);
                        setHasSelectedDate(false);
                        console.log('Bottom sheet - No Date button: switching to no date mode');
                      }
                    }}
                  >
                    <Text style={styles.noDateButtonText}>No Date</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Date Picker */}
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
                    onChange={(event, selectedDate) => {
                      if (selectedDate) setTempDate(selectedDate);
                    }}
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

            {/* Date Change Confirmation */}
            {showDateConfirmation && (
              <View style={styles.confirmationOverlay}>
                <View style={styles.confirmationDialog}>
                  <Text style={styles.confirmationTitle}>Change Watch Date?</Text>
                  <Text style={styles.confirmationText}>
                    The default date is today. Would you like to select a different date?
                  </Text>
                  <View style={styles.confirmationButtons}>
                    <TouchableOpacity 
                      style={styles.confirmationButton} 
                      onPress={handleCancelDateChange}
                    >
                      <Text style={styles.confirmationButtonText}>Keep Today</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.confirmationButton, styles.confirmationButtonPrimary]} 
                      onPress={handleConfirmDateChange}
                    >
                      <Text style={[styles.confirmationButtonText, styles.confirmationButtonTextPrimary]}>
                        Select Date
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* Watched With Section - Only show in rating mode */}
            {mode === 'rating' && (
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
                    <BottomSheetTextInput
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

            {/* Rating Selection for Review Mode */}
            {mode === 'review' && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Rating</Text>
                <View style={styles.ratingButtonsContainer}>
                  <TouchableOpacity
                    style={[
                      styles.ratingButton,
                      reviewRating === 'loved' && styles.ratingButtonSelected
                    ]}
                    onPress={() => setReviewRating('loved')}
                  >
                    <Ionicons 
                      name="heart" 
                      size={20} 
                      color={reviewRating === 'loved' ? '#FF6B6B' : '#888'} 
                    />
                    <Text style={[
                      styles.ratingButtonText,
                      reviewRating === 'loved' && styles.ratingButtonTextSelected
                    ]}>
                      I loved it
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.ratingButton,
                      reviewRating === 'liked' && styles.ratingButtonSelected
                    ]}
                    onPress={() => setReviewRating('liked')}
                  >
                    <Ionicons 
                      name="thumbs-up" 
                      size={20} 
                      color={reviewRating === 'liked' ? '#4ECDC4' : '#888'} 
                    />
                    <Text style={[
                      styles.ratingButtonText,
                      reviewRating === 'liked' && styles.ratingButtonTextSelected
                    ]}>
                      I liked it
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.ratingButton,
                      reviewRating === 'disliked' && styles.ratingButtonSelected
                    ]}
                    onPress={() => setReviewRating('disliked')}
                  >
                    <Ionicons 
                      name="thumbs-down" 
                      size={20} 
                      color={reviewRating === 'disliked' ? '#FFA500' : '#888'} 
                    />
                    <Text style={[
                      styles.ratingButtonText,
                      reviewRating === 'disliked' && styles.ratingButtonTextSelected
                    ]}>
                      I disliked it
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Rating Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Rating</Text>
              <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                <TouchableOpacity
                  style={[
                    styles.optionButton,
                    styles.recommendButton,
                    wouldRecommend === 'loved' && styles.optionButtonSelected
                  ]}
                  onPress={() => setWouldRecommend('loved')}
                >
                  <Ionicons 
                    name="heart" 
                    size={16} 
                    color={wouldRecommend === 'loved' ? '#fff' : '#888'} 
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[
                    styles.optionText,
                    styles.recommendButtonText,
                    wouldRecommend === 'loved' && styles.optionTextSelected
                  ]}>Loved</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.optionButton,
                    styles.recommendButton,
                    wouldRecommend === 'liked' && styles.optionButtonSelected
                  ]}
                  onPress={() => setWouldRecommend('liked')}
                >
                  <Ionicons 
                    name="thumbs-up" 
                    size={16} 
                    color={wouldRecommend === 'liked' ? '#fff' : '#888'} 
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[
                    styles.optionText,
                    styles.recommendButtonText,
                    wouldRecommend === 'liked' && styles.optionTextSelected
                  ]}>Liked</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.optionButton,
                    styles.recommendButton,
                    wouldRecommend === 'disliked' && styles.optionButtonSelected
                  ]}
                  onPress={() => setWouldRecommend('disliked')}
                >
                  <Ionicons 
                    name="thumbs-down" 
                    size={16} 
                    color={wouldRecommend === 'disliked' ? '#fff' : '#888'} 
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[
                    styles.optionText,
                    styles.recommendButtonText,
                    wouldRecommend === 'disliked' && styles.optionTextSelected
                  ]}>Disliked</Text>
                </TouchableOpacity>
              </View>
            </View>



            {/* Follow-up Section - Only show after posting review */}
            {mode === 'review' && reviewPosted && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Want to add more details?</Text>
                <Text style={styles.followUpSubtitle}>
                  Help others discover this movie with additional context
                </Text>
                
                {/* Quick Options */}
                <View style={styles.followUpOptions}>
                  <TouchableOpacity 
                    style={styles.followUpOption}
                    onPress={() => setWatchedWith('alone')}
                  >
                    <Ionicons name="person" size={20} color="#888" />
                    <Text style={styles.followUpOptionText}>Watched alone</Text>
                  </TouchableOpacity>
                  

                </View>
              </View>
            )}

            {/* Save Button */}
            <TouchableOpacity 
              style={[
                styles.saveButton, 
                styles.saveButtonActive
              ]} 
              onPress={() => {
                console.log('RatingDetailsBottomSheet - Save button pressed!');
                handleSave();
              }}
            >
              <Text style={[
                styles.saveButtonText,
                styles.saveButtonTextActive
              ]}>
                {mode === 'rating' ? 'DONE' : (reviewPosted ? 'DONE' : 'Post Review')}
              </Text>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      </BottomSheetView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  bottomSheetBackground: {
    backgroundColor: '#0F0F0F',
  },
  handleIndicator: {
    backgroundColor: '#666',
  },
  container: {
    flex: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 200,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerContent: {
    flex: 1,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  reviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  savedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  movieTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  closeButton: {
    padding: 4,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#555',
    backgroundColor: '#1A1A1A',
    minWidth: 100,
  },
  optionButtonSelected: {
    backgroundColor: '#333',
    borderColor: '#fff',
  },
  optionText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  optionTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#1A1A1A',
  },
  tagButtonSelected: {
    backgroundColor: '#333',
    borderColor: '#555',
  },
  tagText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  tagTextSelected: {
    color: '#fff',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'transparent',
  },
  dateButtonSelected: {
    borderColor: '#fff',
    backgroundColor: 'transparent',
  },
  dateText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    fontFamily: 'monospace',
  },
  dateTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  confirmationOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  confirmationDialog: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 24,
    margin: 20,
    borderWidth: 1,
    borderColor: '#333',
    minWidth: 280,
  },
  confirmationTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  confirmationText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  confirmationButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmationButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#222',
    alignItems: 'center',
  },
  confirmationButtonPrimary: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  confirmationButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  confirmationButtonTextPrimary: {
    color: '#fff',
  },
  starRatingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },

  recommendationsInput: {
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    padding: 16,
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    textAlignVertical: 'top',
    minHeight: 100,
    maxHeight: 200,
  },
  saveButton: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 20,
    paddingVertical: 16,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fff',
  },
  saveButtonActive: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  saveButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  saveButtonTextActive: {
    color: '#000',
    fontWeight: '700',
  },
  tagFriendContainer: {
    marginTop: 16,
  },
  tagFriendLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  tagFriendInput: {
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    padding: 12,
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  ratingButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  ratingButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'transparent',
  },
  ratingButtonSelected: {
    backgroundColor: '#222',
    borderColor: '#444',
  },
  ratingButtonText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  ratingButtonTextSelected: {
    color: '#fff',
  },
  followUpSubtitle: {
    color: '#888',
    fontSize: 14,
    marginBottom: 16,
    fontFamily: 'monospace',
    lineHeight: 20,
  },
  followUpOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  followUpOption: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    alignItems: 'center',
    gap: 8,
  },
  followUpOptionText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  recommendationContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  recommendationButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'transparent',
  },
  recommendationButtonSelected: {
    backgroundColor: '#222',
    borderColor: '#444',
  },
  recommendationText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  recommendationTextSelected: {
    color: '#fff',
  },
  comparisonSubtitle: {
    color: '#888',
    fontSize: 14,
    marginBottom: 16,
    fontFamily: 'monospace',
    lineHeight: 20,
  },
  comparisonProgress: {
    color: '#888',
    fontSize: 14,
    marginBottom: 16,
    fontFamily: 'monospace',
    lineHeight: 20,
  },
  newEloComparisonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  newEloMovieCard: {
    flex: 1,
    backgroundColor: '#222',
    borderRadius: 6,
    padding: 16,
    alignItems: 'center',
  },
  newEloMoviePoster: {
    width: 80,
    height: 120,
    borderRadius: 6,
    marginBottom: 6,
  },
  newEloMovieInfo: {
    flexDirection: 'column',
    alignItems: 'center',
    width: '100%',
  },
  newEloMovieTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 4,
  },
  newEloMovieSubtitle: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  eloHeadToHeadContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  sectionSubtitle: {
    color: '#888',
    fontSize: 14,
    marginBottom: 16,
    fontFamily: 'monospace',
    lineHeight: 20,
  },
  startEloButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fff',
    backgroundColor: 'transparent',
    marginTop: 16,
  },
  startEloButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  eloComparisonContainer: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  eloRoundText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 12,
  },
  movieCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#222',
    borderRadius: 6,
    padding: 16,
  },
  moviePosterLarge: {
    width: 120,
    height: 180,
    borderRadius: 6,
    marginBottom: 8,
  },
  moviePosterSmall: {
    width: 60,
    height: 90,
    borderRadius: 6,
    marginBottom: 6,
  },
  movieLabel: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  vsBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#333',
    borderRadius: 6,
    marginHorizontal: 16,
  },
  vsText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  eloActionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
  },
  eloActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#1A1A1A',
  },
  eloActionButtonLeft: {
    borderColor: '#4ECDC4',
  },
  eloActionButtonCenter: {
    borderColor: '#888',
  },
  eloActionButtonRight: {
    borderColor: '#FF6B6B',
  },
  eloActionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  movieCardSimple: {
    flex: 1,
    alignItems: 'center',
  },
  recommendationOptionsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  recommendationOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#1A1A1A',
  },
  recommendationOptionSelected: {
    backgroundColor: '#333',
    borderColor: '#555',
  },
  recommendationOptionText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  recommendationOptionTextSelected: {
    color: '#fff',
  },
  noDateButton: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  noDateButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  recommendButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
  },
  recommendButtonText: {
    textAlign: 'left',
  },
  reviewInput: {
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    padding: 16,
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    textAlignVertical: 'top',
    minHeight: 100,
    maxHeight: 200,
  },
}); 