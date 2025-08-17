import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PrivacyScreenProps {
  onBack?: () => void;
}

export const PrivacyScreen: React.FC<PrivacyScreenProps> = ({ onBack }) => {
  // Privacy state
  const [profileVisibility, setProfileVisibility] = useState<'public' | 'private'>('public');
  const [activityVisibility, setActivityVisibility] = useState<'public' | 'followers'>('public');
  const [allowComments, setAllowComments] = useState(true);
  const [showWatchHistory, setShowWatchHistory] = useState(true);
  const [showRatings, setShowRatings] = useState(true);

  const renderPrivacyItem = (
    icon: string,
    title: string,
    subtitle: string,
    showSwitch?: boolean,
    switchValue?: boolean,
    onSwitchChange?: (value: boolean) => void,
    showSelector?: boolean,
    selectorValue?: string,
    onSelectorPress?: () => void
  ) => (
    <View style={styles.privacyItem}>
      <View style={styles.privacyItemLeft}>
        <View style={styles.privacyIconContainer}>
          <Ionicons name={icon as any} size={20} color="#fff" />
        </View>
        <View style={styles.privacyTextContainer}>
          <Text style={styles.privacyTitle}>{title}</Text>
          <Text style={styles.privacySubtitle}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.privacyItemRight}>
        {showSwitch && (
          <Switch
            value={switchValue}
            onValueChange={onSwitchChange}
            trackColor={{ false: '#333', true: '#4ECDC4' }}
            thumbColor={switchValue ? '#fff' : '#666'}
          />
        )}
        {showSelector && (
          <TouchableOpacity
            style={styles.selectorButton}
            onPress={onSelectorPress}
          >
            <Text style={styles.selectorText}>{selectorValue}</Text>
            <Ionicons name="chevron-forward" size={16} color="#666" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const handleProfileVisibilityChange = () => {
    const newValue = profileVisibility === 'public' ? 'private' : 'public';
    setProfileVisibility(newValue);
    Alert.alert(
      'Profile Visibility Changed',
      `Your profile is now ${newValue}. ${newValue === 'private' ? 'Only your followers can see your profile.' : 'Anyone can see your profile.'}`
    );
  };

  const handleActivityVisibilityChange = () => {
    const newValue = activityVisibility === 'public' ? 'followers' : 'public';
    setActivityVisibility(newValue);
    Alert.alert(
      'Activity Visibility Changed',
      `Your activity is now visible to ${newValue}. ${newValue === 'followers' ? 'Only your followers can see your movie activity.' : 'Anyone can see your movie activity.'}`
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Privacy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PROFILE PRIVACY</Text>
          {renderPrivacyItem(
            'person-outline',
            'Profile Visibility',
            'Control who can see your profile',
            false,
            undefined,
            undefined,
            true,
            profileVisibility === 'public' ? 'Public' : 'Private',
            handleProfileVisibilityChange
          )}
        </View>

        {/* Activity Privacy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ACTIVITY PRIVACY</Text>
          {renderPrivacyItem(
            'eye-outline',
            'Activity Visibility',
            'Control who can see your movie activity',
            false,
            undefined,
            undefined,
            true,
            activityVisibility === 'public' ? 'Public' : 'Followers Only',
            handleActivityVisibilityChange
          )}
          {renderPrivacyItem(
            'chatbubble-outline',
            'Allow Comments',
            'Let others comment on your posts',
            true,
            allowComments,
            setAllowComments
          )}
        </View>

        {/* Content Privacy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CONTENT PRIVACY</Text>
          {renderPrivacyItem(
            'time-outline',
            'Show Watch History',
            'Display your recent movie activity',
            true,
            showWatchHistory,
            setShowWatchHistory
          )}
          {renderPrivacyItem(
            'star-outline',
            'Show Ratings',
            'Display your movie ratings publicly',
            true,
            showRatings,
            setShowRatings
          )}
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoContainer}>
            <Ionicons name="information-circle-outline" size={20} color="#4ECDC4" />
            <Text style={styles.infoText}>
              Privacy settings help you control who can see your movie activity and profile information.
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
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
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
  privacyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  privacyItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  privacyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  privacyTextContainer: {
    flex: 1,
  },
  privacyTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  privacySubtitle: {
    color: '#666',
    fontSize: 14,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  privacyItemRight: {
    alignItems: 'center',
  },
  selectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  selectorText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginRight: 8,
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
