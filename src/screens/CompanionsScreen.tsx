import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary } from '../context/LibraryContext';

interface CompanionsScreenProps {
  navigation: any;
}

const CompanionsScreen: React.FC<CompanionsScreenProps> = ({ navigation }) => {
  const { library } = useLibrary();
  
  // Get watched movies for analysis
  const watchedMovies = library.filter(m => m.isWatched);
  
  // Companion analysis - get all watching companions
  const companionCounts: { [key: string]: number } = {};
  watchedMovies.forEach(movie => {
    if (movie.watchedWith && movie.watchedWith.length > 0) {
      movie.watchedWith.forEach((companion: string) => {
        const trimmedCompanion = companion.trim();
        if (trimmedCompanion) {
          companionCounts[trimmedCompanion] = (companionCounts[trimmedCompanion] || 0) + 1;
        }
      });
    }
  });
  
  const allCompanions = Object.entries(companionCounts)
    .sort(([,a], [,b]) => b - a);

  const getCompanionDisplayName = (companion: string) => {
    switch (companion) {
      case 'alone': return 'Alone';
      case 'partner': return 'Partner';
      case 'friends': return 'Friends';
      case 'family': return 'Family';
      case 'date': return 'Date';
      default: return companion;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Watching Companions</Text>
        <View style={styles.headerSpacer} />
      </View>
      
      {/* Content */}
      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.headerContent}>
            <View style={styles.headerIconContainer}>
              <Ionicons name="people-outline" size={32} color="#fff" />
            </View>
            <Text style={styles.headerMainText}>Your Companions</Text>
            <Text style={styles.headerSubText}>
              Discover who you enjoy watching movies with and your social viewing patterns
            </Text>
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{allCompanions.length}</Text>
                <Text style={styles.statLabel}>Companions</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{watchedMovies.length}</Text>
                <Text style={styles.statLabel}>Movies</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{allCompanions[0]?.[1] || 0}</Text>
                <Text style={styles.statLabel}>Top Companion</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Companions List */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>All Companions</Text>
          <View style={styles.topList}>
            {allCompanions.map(([companion, count], index) => (
              <View key={companion} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{getCompanionDisplayName(companion)}</Text>
                <Text style={styles.topListCount}>{count} movies</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    paddingBottom: 80, // Leave space for bottom navigation
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
    paddingBottom: 100, // Add padding to avoid bottom navigation
  },
  // Header Section Styles
  headerSection: {
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 20,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerContent: {
    alignItems: 'center',
  },
  headerIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerMainText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubText: {
    color: '#ccc',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 16,
  },
  analyticsSection: {
    marginBottom: 24,
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  topList: {
    gap: 8,
  },
  topListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#1A1A1A',
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  topListRank: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    width: 30,
  },
  topListName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  topListCount: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500',
  },
});

export default CompanionsScreen; 