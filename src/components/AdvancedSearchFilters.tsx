import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePopularGenres } from '../hooks/useApi';

interface AdvancedFilters {
  sortBy: 'popularity.desc' | 'vote_average.desc' | 'release_date.desc' | 'title.asc';
  withGenres: string[];
  withVoteAverageGte: number;
  withVoteCountGte: number;
  withReleaseDateGte: string;
  withReleaseDateLte: string;
  withRuntimeGte: number;
  withRuntimeLte: number;
  withOriginalLanguage: string;
  includeAdult: boolean;
}

interface AdvancedSearchFiltersProps {
  isVisible: boolean;
  onClose: () => void;
  onApplyFilters: (filters: Partial<AdvancedFilters>) => void;
  currentFilters: Partial<AdvancedFilters>;
}

const SORT_OPTIONS: Array<{ value: 'popularity.desc' | 'vote_average.desc' | 'release_date.desc' | 'title.asc'; label: string }> = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'release_date.desc', label: 'Newest First' },
  { value: 'title.asc', label: 'A-Z' },
];

const RATING_OPTIONS = [
  { value: 0, label: 'Any Rating' },
  { value: 5, label: '5+ Stars' },
  { value: 6, label: '6+ Stars' },
  { value: 7, label: '7+ Stars' },
  { value: 8, label: '8+ Stars' },
  { value: 9, label: '9+ Stars' },
];

const YEAR_OPTIONS = [
  { value: '', label: 'Any Year' },
  { value: '2024', label: '2024' },
  { value: '2023', label: '2023' },
  { value: '2022', label: '2022' },
  { value: '2021', label: '2021' },
  { value: '2020', label: '2020' },
  { value: '2019', label: '2019' },
  { value: '2018', label: '2018' },
  { value: '2017', label: '2017' },
  { value: '2016', label: '2016' },
  { value: '2015', label: '2015' },
];

const RUNTIME_OPTIONS = [
  { value: 0, label: 'Any Length' },
  { value: 60, label: '60+ min' },
  { value: 90, label: '90+ min' },
  { value: 120, label: '2+ hours' },
  { value: 150, label: '2.5+ hours' },
];

export const AdvancedSearchFilters: React.FC<AdvancedSearchFiltersProps> = ({
  isVisible,
  onClose,
  onApplyFilters,
  currentFilters,
}) => {
  const [filters, setFilters] = useState<Partial<AdvancedFilters>>(currentFilters);
  const { data: genresData } = usePopularGenres();

  useEffect(() => {
    setFilters(currentFilters);
  }, [currentFilters]);

  const handleApply = () => {
    onApplyFilters(filters);
    onClose();
  };

  const handleReset = () => {
    const resetFilters: Partial<AdvancedFilters> = {
      sortBy: 'popularity.desc', // Reset to default sort
      withGenres: [],
      withVoteAverageGte: 0,
      withVoteCountGte: 0,
      withReleaseDateGte: '',
      withReleaseDateLte: '',
      withRuntimeGte: 0,
      withRuntimeLte: 0,
      withOriginalLanguage: '',
      includeAdult: false,
    };
    setFilters(resetFilters);
    // Apply the reset filters immediately to clear the search
    onApplyFilters(resetFilters);
  };

  const toggleGenre = (genreId: string) => {
    const currentGenres = filters.withGenres || [];
    const newGenres = currentGenres.includes(genreId)
      ? currentGenres.filter(id => id !== genreId)
      : [...currentGenres, genreId];
    setFilters({ ...filters, withGenres: newGenres });
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.sortBy && filters.sortBy !== 'popularity.desc') count++;
    if (filters.withGenres && filters.withGenres.length > 0) count++;
    if (filters.withVoteAverageGte && filters.withVoteAverageGte > 0) count++;
    if (filters.withVoteCountGte && filters.withVoteCountGte > 0) count++;
    if (filters.withReleaseDateGte) count++;
    if (filters.withReleaseDateLte) count++;
    if (filters.withRuntimeGte && filters.withRuntimeGte > 0) count++;
    if (filters.withRuntimeLte && filters.withRuntimeLte > 0) count++;
    if (filters.withOriginalLanguage) count++;
    if (filters.includeAdult) count++;
    return count;
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Advanced Filters</Text>
          <TouchableOpacity onPress={handleReset} style={styles.resetButton}>
            <Text style={styles.resetButtonText}>Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Sort By */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sort By</Text>
            <View style={styles.optionsContainer}>
              {SORT_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionButton,
                    filters.sortBy === option.value && styles.optionButtonActive,
                  ]}
                  onPress={() => setFilters({ ...filters, sortBy: option.value })}
                >
                  <Text
                    style={[
                      styles.optionButtonText,
                      filters.sortBy === option.value && styles.optionButtonTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Genres */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Genres</Text>
            <View style={styles.genresContainer}>
              {genresData?.slice(0, 12).map((genre: any) => (
                <TouchableOpacity
                  key={genre.id}
                  style={[
                    styles.genreButton,
                    filters.withGenres?.includes(genre.id.toString()) && styles.genreButtonActive,
                  ]}
                  onPress={() => toggleGenre(genre.id.toString())}
                >
                  <Text
                    style={[
                      styles.genreButtonText,
                      filters.withGenres?.includes(genre.id.toString()) && styles.genreButtonTextActive,
                    ]}
                  >
                    {genre.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Rating */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Minimum Rating</Text>
            <View style={styles.optionsContainer}>
              {RATING_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionButton,
                    filters.withVoteAverageGte === option.value && styles.optionButtonActive,
                  ]}
                  onPress={() => setFilters({ ...filters, withVoteAverageGte: option.value })}
                >
                  <Text
                    style={[
                      styles.optionButtonText,
                      filters.withVoteAverageGte === option.value && styles.optionButtonTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Year Range */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Year Range</Text>
            <View style={styles.yearContainer}>
              <View style={styles.yearInputContainer}>
                <Text style={styles.yearLabel}>From</Text>
                <TextInput
                  style={styles.yearInput}
                  value={filters.withReleaseDateGte || ''}
                  onChangeText={(text) => setFilters({ ...filters, withReleaseDateGte: text })}
                  placeholder="2020"
                  placeholderTextColor="#666"
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.yearInputContainer}>
                <Text style={styles.yearLabel}>To</Text>
                <TextInput
                  style={styles.yearInput}
                  value={filters.withReleaseDateLte || ''}
                  onChangeText={(text) => setFilters({ ...filters, withReleaseDateLte: text })}
                  placeholder="2024"
                  placeholderTextColor="#666"
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {/* Runtime */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Minimum Runtime</Text>
            <View style={styles.optionsContainer}>
              {RUNTIME_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionButton,
                    filters.withRuntimeGte === option.value && styles.optionButtonActive,
                  ]}
                  onPress={() => setFilters({ ...filters, withRuntimeGte: option.value })}
                >
                  <Text
                    style={[
                      styles.optionButtonText,
                      filters.withRuntimeGte === option.value && styles.optionButtonTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Include Adult Content */}
          <View style={styles.section}>
            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Include Adult Content</Text>
              <Switch
                value={filters.includeAdult || false}
                onValueChange={(value) => setFilters({ ...filters, includeAdult: value })}
                trackColor={{ false: '#333', true: '#4ECDC4' }}
                thumbColor={filters.includeAdult ? '#fff' : '#666'}
              />
            </View>
          </View>
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
            <Text style={styles.applyButtonText}>
              Apply Filters {getActiveFiltersCount() > 0 && `(${getActiveFiltersCount()})`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  resetButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginVertical: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
  },
  optionButtonActive: {
    backgroundColor: '#333',
    borderColor: '#fff',
  },
  optionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  optionButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  genresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
  },
  genreButtonActive: {
    backgroundColor: '#333',
    borderColor: '#fff',
  },
  genreButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  genreButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  yearContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  yearInputContainer: {
    flex: 1,
  },
  yearLabel: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
  },
  yearInput: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 16,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  switchLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  applyButton: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
}); 