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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  backButton: {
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
    flex: 1,
    fontFamily: 'monospace',
    marginLeft: 16,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  headerSection: {
    backgroundColor: '#111',
    paddingHorizontal: 16,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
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
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  headerSubText: {
    color: '#888',
    fontSize: 16,
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  statLabel: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#333',
    marginHorizontal: 16,
  },
  analyticsSection: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    fontFamily: 'monospace',
    marginBottom: 16,
  },
  topList: {
    gap: 12,
  },
  topListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  topListRank: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    width: 40,
  },
  topListName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'monospace',
    flex: 1,
  },
  topListCount: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
  },
});

export default DirectorsScreen; 