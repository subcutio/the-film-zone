import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { FirebaseCleanupService } from '../services/firebaseCleanup';

interface FirebaseCleanupScreenProps {
  onBack?: () => void;
}

export default function FirebaseCleanupScreen({ onBack }: FirebaseCleanupScreenProps) {
  const navigation = useNavigation();
  const [isCleaning, setIsCleaning] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigation.goBack();
    }
  };

  const runCleanup = async () => {
    Alert.alert(
      'Firebase Cleanup',
      'This will remove all followers/following data from existing user documents. This action cannot be undone. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clean Database',
          style: 'destructive',
          onPress: async () => {
            setIsCleaning(true);
            try {
              const result = await FirebaseCleanupService.cleanupUserDocuments();
              Alert.alert(
                'Cleanup Complete',
                `Successfully cleaned ${result.cleanedCount} user documents.\n${result.errorCount > 0 ? `${result.errorCount} documents had errors.` : ''}`,
                [{ text: 'OK' }]
              );
              // Refresh stats after cleanup
              loadStats();
            } catch (error) {
              Alert.alert('Error', 'Failed to clean database. Please try again.');
              console.error('Cleanup error:', error);
            } finally {
              setIsCleaning(false);
            }
          }
        }
      ]
    );
  };

  const loadStats = async () => {
    setIsLoadingStats(true);
    try {
      const databaseStats = await FirebaseCleanupService.getDatabaseStats();
      setStats(databaseStats);
    } catch (error) {
      Alert.alert('Error', 'Failed to load database statistics.');
      console.error('Stats error:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Firebase Cleanup</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Info Section */}
        <View style={styles.infoSection}>
          <Ionicons name="warning" size={48} color="#FFA500" />
          <Text style={styles.infoTitle}>Database Cleanup</Text>
          <Text style={styles.infoText}>
            This tool will remove all followers/following data from existing user documents in Firebase.
            This includes:
          </Text>
          <View style={styles.fieldList}>
            <Text style={styles.fieldItem}>• followedUsers</Text>
            <Text style={styles.fieldItem}>• followers</Text>
            <Text style={styles.fieldItem}>• followersCount</Text>
            <Text style={styles.fieldItem}>• followingCount</Text>
          </View>
          <Text style={styles.warningText}>
            ⚠️ This action cannot be undone. Make sure you want to remove this data.
          </Text>
        </View>

        {/* Stats Section */}
        <View style={styles.statsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Database Statistics</Text>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={loadStats}
              disabled={isLoadingStats}
            >
              <Ionicons 
                name="refresh" 
                size={20} 
                color={isLoadingStats ? "#666" : "#fff"} 
              />
            </TouchableOpacity>
          </View>

          {isLoadingStats ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.loadingText}>Loading stats...</Text>
            </View>
          ) : stats ? (
            <View style={styles.statsContainer}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Total Users:</Text>
                <Text style={styles.statValue}>{stats.totalUsers}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Users with followers data:</Text>
                <Text style={styles.statValue}>{stats.usersWithFollowersData}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Users with following data:</Text>
                <Text style={styles.statValue}>{stats.usersWithFollowingData}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Users with followers count:</Text>
                <Text style={styles.statValue}>{stats.usersWithFollowersCount}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Users with following count:</Text>
                <Text style={styles.statValue}>{stats.usersWithFollowingCount}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Valid users:</Text>
                <Text style={styles.statValue}>{stats.validUsers}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Invalid users:</Text>
                <Text style={styles.statValue}>{stats.invalidUsers}</Text>
              </View>
            </View>
          ) : (
            <TouchableOpacity 
              style={styles.loadStatsButton}
              onPress={loadStats}
            >
              <Text style={styles.loadStatsButtonText}>Load Database Statistics</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Cleanup Button */}
        <View style={styles.cleanupSection}>
          <TouchableOpacity 
            style={[styles.cleanupButton, isCleaning && styles.cleanupButtonDisabled]}
            onPress={runCleanup}
            disabled={isCleaning}
          >
            {isCleaning ? (
              <>
                <ActivityIndicator size="small" color="#fff" style={styles.buttonLoader} />
                <Text style={styles.cleanupButtonText}>Cleaning Database...</Text>
              </>
            ) : (
              <>
                <Ionicons name="trash" size={20} color="#fff" style={styles.buttonIcon} />
                <Text style={styles.cleanupButtonText}>Clean Database</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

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
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  infoSection: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  infoTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginTop: 16,
    marginBottom: 16,
  },
  infoText: {
    color: '#ccc',
    fontSize: 16,
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 16,
  },
  fieldList: {
    alignSelf: 'stretch',
    marginBottom: 16,
  },
  fieldItem: {
    color: '#FF6B6B',
    fontSize: 16,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  warningText: {
    color: '#FFA500',
    fontSize: 14,
    fontFamily: 'monospace',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  statsSection: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  refreshButton: {
    padding: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    color: '#ccc',
    fontSize: 14,
    fontFamily: 'monospace',
    marginLeft: 8,
  },
  loadStatsButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  loadStatsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
  },
  statsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    padding: 16,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  statLabel: {
    color: '#ccc',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  statValue: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  cleanupSection: {
    marginBottom: 32,
  },
  cleanupButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cleanupButtonDisabled: {
    backgroundColor: '#666',
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonLoader: {
    marginRight: 8,
  },
  cleanupButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
});
