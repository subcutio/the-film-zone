import React, { useCallback, useMemo, useRef, useState } from 'react';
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
} from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';

interface SavedBottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  onSave: (details: SavedDetails) => void;
  movieTitle: string;
  moviePoster?: string;
}

export interface SavedDetails {
  selectedList: string;
  priority: 'high' | 'medium' | 'low' | null;
  note: string;
  targetDate: Date | null;
  tags: string[];
  whenToWatch: string | null;
  watchWith: string | null;
  whyWatch: string[];
}

const SAVED_LISTS = [
  { id: 'watchlist', label: 'Watchlist', icon: 'bookmark', color: '#4ECDC4' },
];

const PRIORITY_OPTIONS = [
  { id: 'high', label: 'High Priority', icon: 'star', color: '#FF6B6B' },
  { id: 'medium', label: 'Medium Priority', icon: 'star-half', color: '#FFD93D' },
  { id: 'low', label: 'Low Priority', icon: 'star-outline', color: '#888' },
];

const WATCHLIST_TAGS = [
  { id: 'remind', label: 'Remind me' },
  { id: 'rewatch', label: 'Rewatch' },
  { id: 'gift', label: 'Gift idea' },
  { id: 'research', label: 'Research' },
];

const WHEN_TO_WATCH_OPTIONS = [
  { id: 'soon', label: 'Soon' },
  { id: 'weekend', label: 'Weekend' },
  { id: 'vacation', label: 'Vacation' },
  { id: 'someday', label: 'Someday' },
];

const WATCH_WITH_OPTIONS = [
  { id: 'alone', label: 'Alone' },
  { id: 'partner', label: 'Partner' },
  { id: 'family', label: 'Family' },
  { id: 'friends', label: 'Friends' },
];

const WHY_WATCH_OPTIONS = [
  { id: 'recommendation', label: 'Recommended' },
  { id: 'cast', label: 'Great cast' },
  { id: 'director', label: 'Director' },
  { id: 'genre', label: 'Genre' },
  { id: 'awards', label: 'Awards' },
  { id: 'reviews', label: 'Good reviews' },
];

const RATING_PREDICTION_OPTIONS = [
  { id: 'love', label: 'Will love' },
  { id: 'like', label: 'Will like' },
  { id: 'okay', label: 'Will be okay' },
  { id: 'dislike', label: 'Will dislike' },
];


export const SavedBottomSheet: React.FC<SavedBottomSheetProps> = ({
  isVisible,
  onClose,
  onSave,
  movieTitle,
  moviePoster,
}) => {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const [selectedList, setSelectedList] = useState<string>('watchlist');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low' | null>(null);
  const [note, setNote] = useState<string>('');
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [whenToWatch, setWhenToWatch] = useState<string | null>(null);
  const [watchWith, setWatchWith] = useState<string | null>(null);
  const [whyWatch, setWhyWatch] = useState<string[]>([]);

  const [showCustomList, setShowCustomList] = useState(false);
  const [customListName, setCustomListName] = useState<string>('');

  const snapPoints = useMemo(() => ['100%'], []);

  const resetFields = () => {
    setSelectedList('watchlist');
    setPriority(null);
    setNote('');
    setTargetDate(null);
    setSelectedTags([]);
    setWhenToWatch(null);
    setWatchWith(null);
    setWhyWatch([]);
    setShowCustomList(false);
    setCustomListName('');
  };

  const handleClose = () => {
    resetFields();
    onClose();
  };

  const handleSave = () => {
    const details: SavedDetails = {
      selectedList,
      priority,
      note,
      targetDate,
      tags: selectedTags,
      whenToWatch,
      watchWith,
      whyWatch,
    };
    onSave(details);
    handleClose();
  };



  const handleListSelect = (listId: string) => {
    if (listId === 'custom') {
      setShowCustomList(true);
    } else {
      setSelectedList(listId);
      setShowCustomList(false);
    }
  };

  const handleCustomListSave = () => {
    if (customListName.trim()) {
      setSelectedList(customListName.trim());
      setShowCustomList(false);
    }
  };

  const handleTagToggle = (tagId: string) => {
    setSelectedTags(prev => 
      prev.includes(tagId) 
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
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
                  <Ionicons name="bookmark" size={20} color="#fff" />
                  <Text style={[styles.ratingText, { color: '#fff' }]}>
                    SAVED
                  </Text>
                </View>
                <Text style={styles.movieTitle}>{movieTitle}</Text>
              </View>
              <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* List Selection Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Add to List</Text>
              <View style={styles.listsGrid}>
                {SAVED_LISTS.map((list) => (
                  <TouchableOpacity
                    key={list.id}
                    style={[
                      styles.listButton,
                      selectedList === list.id && styles.listButtonSelected
                    ]}
                    onPress={() => handleListSelect(list.id)}
                  >
                    <View style={styles.listButtonContent}>
                      <Ionicons 
                        name={list.icon as any} 
                        size={24} 
                        color={selectedList === list.id ? '#fff' : '#888'} 
                      />
                      <View style={styles.listButtonTextContainer}>
                        <Text style={[
                          styles.listButtonText,
                          selectedList === list.id && styles.listButtonTextSelected
                        ]}>
                          {list.label}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Custom List Input */}
              {showCustomList && (
                <View style={styles.customListContainer}>
                  <Text style={styles.customListLabel}>List name:</Text>
                  <BottomSheetTextInput
                    style={styles.customListInput}
                    placeholder="Enter list name..."
                    placeholderTextColor="#666"
                    value={customListName}
                    onChangeText={setCustomListName}
                    autoFocus
                  />
                  <TouchableOpacity 
                    style={styles.customListSaveButton}
                    onPress={handleCustomListSave}
                  >
                    <Text style={styles.customListSaveText}>Create List</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Priority Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Priority</Text>
              <View style={styles.priorityContainer}>
                {PRIORITY_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[
                      styles.priorityButton,
                      priority === option.id && styles.priorityButtonSelected
                    ]}
                    onPress={() => setPriority(option.id as 'high' | 'medium' | 'low')}
                  >
                    <Text style={[
                      styles.priorityButtonText,
                      priority === option.id && styles.priorityButtonTextSelected
                    ]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Why I want to watch Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Why I want to watch</Text>
              <View style={styles.optionsGrid}>
                {WHY_WATCH_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[
                      styles.optionButton,
                      whyWatch.includes(option.id) && styles.optionButtonSelected
                    ]}
                    onPress={() => {
                      setWhyWatch(prev => 
                        prev.includes(option.id) 
                          ? prev.filter(id => id !== option.id)
                          : [...prev, option.id]
                      );
                    }}
                  >
                    <Text style={[
                      styles.optionText,
                      whyWatch.includes(option.id) && styles.optionTextSelected
                    ]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Note Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Add a note (optional)</Text>
              <BottomSheetTextInput
                style={styles.noteInput}
                placeholder="Why do you want to watch this? Any reminders?"
                placeholderTextColor="#666"
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>



            {/* Save Button */}
            <View style={styles.saveButtonContainer}>
              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>SAVE</Text>
              </TouchableOpacity>
            </View>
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
    backgroundColor: '#0F0F0F',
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
  savedBadge: {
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
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  listsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  listButton: {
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
  listButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  listButtonTextContainer: {
    alignItems: 'center',
  },
  listButtonSelected: {
    backgroundColor: '#333',
    borderColor: '#fff',
  },
  listButtonText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  listButtonTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  customListContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#111',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  customListLabel: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  customListInput: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 6,
    padding: 12,
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  customListSaveButton: {
    backgroundColor: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  customListSaveText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'transparent',
  },
  priorityButtonSelected: {
    backgroundColor: '#222',
    borderColor: '#fff',
  },
  priorityButtonText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  priorityButtonTextSelected: {
    color: '#fff',
    fontWeight: '600',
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
    borderWidth: 1,
    borderColor: '#555',
    backgroundColor: '#1A1A1A',
    minWidth: 100,
    marginRight: 8,
    marginBottom: 8,
  },
  optionButtonSelected: {
    backgroundColor: '#222',
    borderColor: '#fff',
  },
  optionText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  optionTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  noteInput: {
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
  tagButtonText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  tagButtonTextSelected: {
    color: '#fff',
  },
  saveButtonContainer: {
    marginTop: 24,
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
  saveButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
});

export default SavedBottomSheet; 