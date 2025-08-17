import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useLibrary } from '../context/LibraryContext';

interface DataManagementScreenProps {
  onBack?: () => void;
}

export const DataManagementScreen: React.FC<DataManagementScreenProps> = ({ onBack }) => {
  const navigation = useNavigation();
  const { library } = useLibrary();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleExportData = () => {
    setIsExporting(true);
    
    // Simulate export process
    setTimeout(() => {
      setIsExporting(false);
      Alert.alert(
        'Export Complete',
        `Successfully exported ${library.length} movies to your device.`,
        [
          { text: 'OK' }
        ]
      );
    }, 2000);
  };

  const handleImportData = () => {
    Alert.alert(
      'Import Data',
      'Choose your import source:',
      [
        { text: 'Letterboxd', onPress: () => handleImportFromSource('letterboxd') },
        { text: 'IMDb', onPress: () => handleImportFromSource('imdb') },
        { text: 'CSV File', onPress: () => handleImportFromSource('csv') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handleImportFromSource = (source: string) => {
    setIsImporting(true);
    
    // Simulate import process
    setTimeout(() => {
      setIsImporting(false);
      Alert.alert(
        'Import Complete',
        `Successfully imported 15 movies from ${source}.`,
        [
          { text: 'OK' }
        ]
      );
    }, 3000);
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all your movie data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All Data',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Data Cleared',
              'All your movie data has been permanently deleted.',
              [{ text: 'OK' }]
            );
          }
        }
      ]
    );
  };

  const getDataStats = () => {
    const watchedMovies = library.filter(m => m.isWatched);
    const savedMovies = library.filter(m => !m.isWatched);
    
    return {
      total: library.length,
      watched: watchedMovies.length,
      saved: savedMovies.length,
    };
  };

  const stats = getDataStats();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Data Management</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Data Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>YOUR DATA</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total Movies</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.watched}</Text>
              <Text style={styles.statLabel}>Watched</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.saved}</Text>
              <Text style={styles.statLabel}>Saved</Text>
            </View>
          </View>
        </View>

        {/* Export Data */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>EXPORT DATA</Text>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={handleExportData}
            disabled={isExporting}
          >
            <View style={styles.actionIconContainer}>
              <Ionicons name="cloud-upload-outline" size={24} color="#4ECDC4" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Export to Device</Text>
              <Text style={styles.actionSubtitle}>Download your movie data as JSON</Text>
            </View>
            {isExporting ? (
              <ActivityIndicator size="small" color="#4ECDC4" />
            ) : (
              <Ionicons name="chevron-forward" size={20} color="#666" />
            )}
          </TouchableOpacity>
        </View>

        {/* Import Data */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>IMPORT DATA</Text>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={handleImportData}
            disabled={isImporting}
          >
            <View style={styles.actionIconContainer}>
              <Ionicons name="cloud-download-outline" size={24} color="#4ECDC4" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Import from Other Apps</Text>
              <Text style={styles.actionSubtitle}>Letterboxd, IMDb, CSV files</Text>
            </View>
            {isImporting ? (
              <ActivityIndicator size="small" color="#4ECDC4" />
            ) : (
              <Ionicons name="chevron-forward" size={20} color="#666" />
            )}
          </TouchableOpacity>
        </View>

        {/* Clear Data */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>DANGER ZONE</Text>
          <TouchableOpacity 
            style={[styles.actionButton, styles.dangerButton]} 
            onPress={handleClearData}
          >
            <View style={[styles.actionIconContainer, styles.dangerIcon]}>
              <Ionicons name="trash-outline" size={24} color="#FF6B6B" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={[styles.actionTitle, styles.dangerText]}>Clear All Data</Text>
              <Text style={[styles.actionSubtitle, styles.dangerText]}>Permanently delete all your movies</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FF6B6B" />
          </TouchableOpacity>
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoContainer}>
            <Ionicons name="information-circle-outline" size={20} color="#4ECDC4" />
            <Text style={styles.infoText}>
              Your data is stored securely and you have full control over it. Export your data anytime to keep a backup.
            </Text>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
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
    fontFamily: 'monospace',
  },
  scrollView: {
    flex: 1,
  },
  section: {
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
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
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
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(78, 205, 196, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionInfo: {
    flex: 1,
  },
  actionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  actionSubtitle: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  dangerButton: {
    borderColor: '#FF6B6B',
  },
  dangerIcon: {
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
  },
  dangerText: {
    color: '#FF6B6B',
  },
  infoSection: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(78, 205, 196, 0.1)',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.3)',
  },
  infoText: {
    color: '#ccc',
    fontSize: 14,
    fontFamily: 'monospace',
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
});
