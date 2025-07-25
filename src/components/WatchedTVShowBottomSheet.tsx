import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

interface WatchedTVShowBottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  onSave: (details: WatchedTVShowDetails) => void;
  tvShowTitle: string;
  tvShowPoster?: string;
  seasons: Array<{ seasonNumber: number; name: string; episodes: Array<{ episodeNumber: number; name: string; }> }>;
}

export interface WatchedTVShowDetails {
  seasonNumbers?: number[];
  watchDate?: Date;
  watchedWith: string;
  taggedFriend?: string;
  note: string;
  rating?: 'loved' | 'liked' | 'disliked';
}

const WATCHED_WITH_OPTIONS = [
  { id: 'alone', label: 'Alone', icon: 'person' },
  { id: 'partner', label: 'Partner', icon: 'heart' },
  { id: 'friends', label: 'Friends', icon: 'people' },
  { id: 'family', label: 'Family', icon: 'home' },
  { id: 'date', label: 'Date', icon: 'rose' },
  { id: 'tag', label: 'Tag', icon: 'at' },
];

const RATING_OPTIONS = [
  { id: 'loved', label: 'Loved', icon: 'heart', color: '#FF6B6B' },
  { id: 'liked', label: 'Liked', icon: 'thumbs-up', color: '#4ECDC4' },
  { id: 'disliked', label: 'Disliked', icon: 'thumbs-down', color: '#FFA500' },
];

export const WatchedTVShowBottomSheet: React.FC<WatchedTVShowBottomSheetProps> = ({
  isVisible,
  onClose,
  onSave,
  tvShowTitle,
  tvShowPoster,
  seasons,
}) => {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const tagInputRef = useRef<any>(null);
  const reviewInputRef = useRef<any>(null);
  const [selectedSeasons, setSelectedSeasons] = useState<number[]>([]);
  const [watchDate, setWatchDate] = useState<Date>(new Date());
  const [hasSelectedDate, setHasSelectedDate] = useState(true);
  const [noDateSelected, setNoDateSelected] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [watchedWith, setWatchedWith] = useState<string>('');
  const [note, setNote] = useState('');
  const [rating, setRating] = useState<'loved' | 'liked' | 'disliked' | undefined>(undefined);
  const [taggedFriend, setTaggedFriend] = useState('');

  const snapPoints = useMemo(() => ['100%'], []);

  const handleSave = () => {
    onSave({
      seasonNumbers: selectedSeasons.length === 0 ? undefined : selectedSeasons,
      ...(noDateSelected ? {} : { watchDate }),
      watchedWith,
      taggedFriend: watchedWith === 'tag' ? taggedFriend : '',
      note,
      rating,
    });
    handleClose();
  };

  const handleClose = () => {
    setSelectedSeasons([]);
    setWatchDate(new Date());
    setHasSelectedDate(true);
    setNoDateSelected(false);
    setWatchedWith('');
    setNote('');
    setRating(undefined);
    onClose();
  };

  if (!isVisible) return null;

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
          keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 80}
        >
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            contentContainerStyle={{ paddingBottom: 150, flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={true}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerContent}>
                <View style={styles.watchedBadge}>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.ratingText}>WATCHED</Text>
                </View>
                <Text style={styles.movieTitle}>{tvShowTitle}</Text>
              </View>
              <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            {/* Season Picker */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Season</Text>
              <View style={styles.seasonRow}>
                <TouchableOpacity
                  style={[styles.seasonButton, selectedSeasons.length === 0 && styles.seasonButtonSelected]}
                  onPress={() => {
                    setSelectedSeasons([]);
                  }}
                >
                  <Text style={[styles.seasonButtonText, selectedSeasons.length === 0 && styles.seasonButtonTextSelected]}>All</Text>
                </TouchableOpacity>
                {seasons.map((season) => {
                  const isSelected = selectedSeasons.includes(season.seasonNumber);
                  return (
                    <TouchableOpacity
                      key={season.seasonNumber}
                      style={[styles.seasonButton, isSelected && styles.seasonButtonSelected]}
                      onPress={() => {
                        if (selectedSeasons.length === 0) {
                          setSelectedSeasons([season.seasonNumber]);
                        } else if (isSelected) {
                          setSelectedSeasons(selectedSeasons.filter(s => s !== season.seasonNumber));
                        } else {
                          setSelectedSeasons([...selectedSeasons, season.seasonNumber]);
                        }
                      }}
                    >
                      <Text style={[styles.seasonButtonText, isSelected && styles.seasonButtonTextSelected]}>{season.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
            {/* Watch Date */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Watch date</Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity
                  style={[
                    styles.dateButton,
                    { flex: 1, minWidth: 0 },
                    hasSelectedDate && styles.dateButtonSelected
                  ]}
                  onPress={() => {
                    setShowDatePicker(true);
                    setHasSelectedDate(true);
                    setNoDateSelected(false);
                  }}
                >
                  <Ionicons name="calendar" size={20} color={hasSelectedDate ? '#4ECDC4' : '#888'} />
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
                  <Ionicons name="chevron-forward" size={16} color={hasSelectedDate ? '#4ECDC4' : '#888'} />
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
              {showDatePicker && (
                <DateTimePicker
                  value={watchDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(_, date) => {
                    setShowDatePicker(false);
                    if (date) {
                      setWatchDate(date);
                      setHasSelectedDate(true);
                      setNoDateSelected(false);
                    }
                  }}
                  maximumDate={new Date()}
                  minimumDate={new Date(1900, 0, 1)}
                  textColor="#fff"
                />
              )}
            </View>
            {/* Watched With */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Who did you watch it with?</Text>
              <View style={styles.optionsGrid}>
                {WATCHED_WITH_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[styles.optionButton, watchedWith === option.id && styles.optionButtonSelected]}
                    onPress={() => setWatchedWith(option.id)}
                  >
                    <Ionicons name={option.icon as any} size={20} color={watchedWith === option.id ? '#fff' : '#888'} />
                    <Text style={[styles.optionText, watchedWith === option.id && styles.optionTextSelected]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {watchedWith === 'tag' && (
                <View style={styles.tagFriendContainer}>
                  <Text style={styles.tagFriendLabel}>Tag a friend:</Text>
                  <BottomSheetTextInput
                    ref={tagInputRef}
                    style={styles.tagFriendInput}
                    placeholder="Enter friend's username..."
                    placeholderTextColor="#666"
                    value={taggedFriend}
                    onChangeText={setTaggedFriend}
                    blurOnSubmit={true}
                    onFocus={() => {
                      setTimeout(() => {
                        scrollViewRef.current?.scrollTo({ y: 200, animated: true });
                      }, 100);
                    }}
                  />
                </View>
              )}
            </View>
            {/* Rating */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { textAlign: 'left' }]}>Rating</Text>
              <View style={styles.ratingRow}>
                {RATING_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[styles.ratingButton, rating === option.id && styles.ratingButtonSelected]}
                    onPress={() => setRating(option.id as 'loved' | 'liked' | 'disliked')}
                  >
                    <Text style={[styles.ratingButtonText, rating === option.id && styles.ratingButtonTextSelected]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            {/* Note/Review */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Write your review</Text>
              <BottomSheetTextInput
                ref={reviewInputRef}
                style={styles.reviewInput}
                placeholder="Write your review here... Share what you loved, what surprised you, or what didn't work for you. This will appear in your Reviews tab."
                placeholderTextColor="#666"
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                onFocus={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 100);
                }}
                onContentSizeChange={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 100);
                }}
              />
            </View>
            {/* Save Button */}
            <TouchableOpacity style={styles.doneButton} onPress={handleSave}>
              <Text style={styles.doneButtonText}>DONE</Text>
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
  scrollView: {
    flex: 1,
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
  watchedBadge: {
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
    color: '#fff',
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
  seasonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  seasonButton: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'transparent',
    marginRight: 6,
    marginBottom: 6,
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seasonButtonSelected: {
    backgroundColor: '#222',
    borderColor: '#fff',
  },
  seasonButtonText: {
    color: '#888',
    fontSize: 13,
    fontWeight: '500',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  seasonButtonTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  episodeButton: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#222', marginRight: 8 },
  episodeButtonSelected: { backgroundColor: '#FFD93D' },
  episodeButtonText: { color: '#222', fontSize: 14 },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#555',
    backgroundColor: '#1A1A1A',
    minWidth: 100,
    marginRight: 8,
    marginBottom: 8,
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
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'transparent',
  },
  dateButtonSelected: {
    backgroundColor: '#1A1A1A',
    borderColor: '#4ECDC4',
  },
  dateText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    fontFamily: 'monospace',
  },
  dateTextSelected: {
    color: '#4ECDC4',
  },
  ratingRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  ratingButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'transparent',
    marginRight: 12,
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
    textAlign: 'left',
  },
  ratingButtonTextSelected: {
    color: '#fff',
  },
  reviewInput: {
    backgroundColor: '#181818',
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
    marginTop: 8,
  },
  doneButton: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 20,
    paddingVertical: 16,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fff',
  },
  doneButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  tagFriendContainer: {
    minHeight: 70,
    marginTop: 16,
    justifyContent: 'flex-start',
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
    padding: 16,
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    textAlignVertical: 'top',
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
});

export default WatchedTVShowBottomSheet; 