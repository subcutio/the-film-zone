import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary } from '../context/LibraryContext';

interface DirectorsScreenProps {
  navigation: any;
}

const DirectorsScreen: React.FC<DirectorsScreenProps> = ({ navigation }) => {
  const { library } = useLibrary();
  
  // Get watched movies for analysis
  const watchedMovies = library.filter(m => m.isWatched);
  
  // Director analysis - get all directors
  const directorCounts: { [key: string]: number } = {};
  watchedMovies.forEach(movie => {
    if (movie.director) {
      const directors = movie.director.split(', ');
      directors.forEach(director => {
        const trimmedDirector = director.trim();
        if (trimmedDirector) {
          directorCounts[trimmedDirector] = (directorCounts[trimmedDirector] || 0) + 1;
        }
      });
    }
  });
  
  const allDirectors = Object.entries(directorCounts)
    .sort(([,a], [,b]) => b - a);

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
        <Text style={styles.headerTitle}>Top Directors</Text>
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
              <Ionicons name="person-outline" size={32} color="#fff" />
            </View>
            <Text style={styles.headerMainText}>Your Directors</Text>
            <Text style={styles.headerSubText}>
              Discover your favorite filmmakers and the directors behind your most-watched movies
            </Text>
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{allDirectors.length}</Text>
                <Text style={styles.statLabel}>Directors</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{watchedMovies.length}</Text>
                <Text style={styles.statLabel}>Movies</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{allDirectors[0]?.[1] || 0}</Text>
                <Text style={styles.statLabel}>Top Director</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Directors List */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>All Directors</Text>
          <View style={styles.topList}>
            {allDirectors.map(([director, count], index) => (
              <View key={director} style={styles.topListItem}>
                <Text style={styles.topListRank}>#{index + 1}</Text>
                <Text style={styles.topListName}>{director}</Text>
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

export default DirectorsScreen; 