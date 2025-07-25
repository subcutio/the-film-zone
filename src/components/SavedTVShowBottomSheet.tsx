import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';

interface SavedTVShowBottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  onSave: (details: SavedTVShowDetails) => void;
  tvShowTitle: string;
  tvShowPoster?: string;
  seasons: Array<{ seasonNumber: number; name: string; episodes: Array<{ episodeNumber: number; name: string; }> }>;
}

export interface SavedTVShowDetails {
  seasonNumber?: number;
  episodeNumber?: number;
  priority: 'high' | 'medium' | 'low' | null;
  note: string;
  whyWatch: string[];
}

const PRIORITY_OPTIONS = [
  { id: 'high', label: 'High Priority', icon: 'star', color: '#FF6B6B' },
  { id: 'medium', label: 'Medium Priority', icon: 'star-half', color: '#FFD93D' },
  { id: 'low', label: 'Low Priority', icon: 'star-outline', color: '#888' },
];

const WHY_WATCH_OPTIONS = [
  { id: 'recommendation', label: 'Recommended' },
  { id: 'cast', label: 'Great cast' },
  { id: 'creator', label: 'Creator' },
  { id: 'genre', label: 'Genre' },
  { id: 'awards', label: 'Awards' },
  { id: 'reviews', label: 'Good reviews' },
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

const TAGS = [
  { id: 'remind', label: 'Remind me' },
  { id: 'rewatch', label: 'Rewatch' },
  { id: 'gift', label: 'Gift idea' },
  { id: 'research', label: 'Research' },
];

export const SavedTVShowBottomSheet: React.FC<SavedTVShowBottomSheetProps> = ({
  isVisible,
  onClose,
  onSave,
  tvShowTitle,
  tvShowPoster,
  seasons,
}) => {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const [selectedSeason, setSelectedSeason] = useState<number | undefined>(undefined);
  const [selectedEpisode, setSelectedEpisode] = useState<number | undefined>(undefined);
  const [priority, setPriority] = useState<'high' | 'medium' | 'low' | null>(null);
  const [note, setNote] = useState('');
  const [whyWatch, setWhyWatch] = useState<string[]>([]);

  const snapPoints = useMemo(() => ['85%'], []);

  const handleSave = () => {
    onSave({
      seasonNumber: selectedSeason,
      episodeNumber: selectedEpisode,
      priority,
      note,
      whyWatch,
    });
    handleClose();
  };

  const handleClose = () => {
    setSelectedSeason(undefined);
    setSelectedEpisode(undefined);
    setPriority(null);
    setNote('');
    setWhyWatch([]);
    onClose();
  };

  const episodesForSelectedSeason =
    selectedSeason !== undefined
      ? seasons.find((s) => s.seasonNumber === selectedSeason)?.episodes || []
      : [];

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
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: 150 }}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>{tvShowTitle}</Text>
              <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            {/* Season Picker */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Season (optional)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
                <TouchableOpacity
                  style={[styles.seasonButton, selectedSeason === undefined && styles.seasonButtonSelected]}
                  onPress={() => {
                    setSelectedSeason(undefined);
                    setSelectedEpisode(undefined);
                  }}
                >
                  <Text style={styles.seasonButtonText}>All</Text>
                </TouchableOpacity>
                {seasons.map((season) => (
                  <TouchableOpacity
                    key={season.seasonNumber}
                    style={[styles.seasonButton, selectedSeason === season.seasonNumber && styles.seasonButtonSelected]}
                    onPress={() => {
                      setSelectedSeason(season.seasonNumber);
                      setSelectedEpisode(undefined);
                    }}
                  >
                    <Text style={styles.seasonButtonText}>{season.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {/* Episode Picker */}
            {selectedSeason !== undefined && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Episode (optional)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
                  <TouchableOpacity
                    style={[styles.episodeButton, selectedEpisode === undefined && styles.episodeButtonSelected]}
                    onPress={() => setSelectedEpisode(undefined)}
                  >
                    <Text style={styles.episodeButtonText}>All</Text>
                  </TouchableOpacity>
                  {episodesForSelectedSeason.map((ep) => (
                    <TouchableOpacity
                      key={ep.episodeNumber}
                      style={[styles.episodeButton, selectedEpisode === ep.episodeNumber && styles.episodeButtonSelected]}
                      onPress={() => setSelectedEpisode(ep.episodeNumber)}
                    >
                      <Text style={styles.episodeButtonText}>{ep.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
            {/* Priority */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Priority</Text>
              <View style={styles.priorityContainer}>
                {PRIORITY_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[styles.priorityButton, priority === option.id && styles.priorityButtonSelected]}
                    onPress={() => setPriority(option.id as 'high' | 'medium' | 'low')}
                  >
                    <Text style={[styles.priorityButtonText, priority === option.id && styles.priorityButtonTextSelected]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            {/* Why Watch */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Why I want to watch</Text>
              <View style={styles.optionsGrid}>
                {WHY_WATCH_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[styles.optionButton, whyWatch.includes(option.id) && styles.optionButtonSelected]}
                    onPress={() => {
                      setWhyWatch((prev) =>
                        prev.includes(option.id)
                          ? prev.filter((id) => id !== option.id)
                          : [...prev, option.id]
                      );
                    }}
                  >
                    <Text style={[styles.optionText, whyWatch.includes(option.id) && styles.optionTextSelected]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            {/* Note */}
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
                <Text style={styles.saveButtonText}>Save TV Show</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </BottomSheetView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  bottomSheetBackground: { backgroundColor: '#0F0F0F' },
  handleIndicator: { backgroundColor: '#666' },
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  scrollView: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 40, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#333' },
  title: { color: '#fff', fontSize: 18, fontWeight: '600', fontFamily: 'monospace', textAlign: 'center', flex: 1 },
  closeButton: { padding: 4 },
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 8 },
  seasonButton: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#222', marginRight: 8 },
  seasonButtonSelected: { backgroundColor: '#4ECDC4' },
  seasonButtonText: { color: '#fff', fontSize: 14 },
  episodeButton: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#222', marginRight: 8 },
  episodeButtonSelected: { backgroundColor: '#FFD93D' },
  episodeButtonText: { color: '#222', fontSize: 14 },
  priorityContainer: { flexDirection: 'row', gap: 8 },
  priorityButton: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#222', marginRight: 8 },
  priorityButtonSelected: { backgroundColor: '#FF6B6B' },
  priorityButtonText: { color: '#fff', fontSize: 14 },
  priorityButtonTextSelected: { fontWeight: 'bold' },
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#222', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, marginRight: 8, marginBottom: 8 },
  optionButtonSelected: { backgroundColor: '#4ECDC4' },
  optionText: { color: '#fff', marginLeft: 6 },
  optionTextSelected: { fontWeight: 'bold' },
  noteInput: { backgroundColor: '#222', color: '#fff', borderRadius: 8, padding: 10, minHeight: 60, marginTop: 8 },
  saveButtonContainer: { alignItems: 'center', marginTop: 24 },
  saveButton: { backgroundColor: '#4ECDC4', borderRadius: 24, paddingVertical: 12, paddingHorizontal: 32 },
  saveButtonText: { color: '#222', fontWeight: 'bold', fontSize: 16 },
});

export default SavedTVShowBottomSheet; 