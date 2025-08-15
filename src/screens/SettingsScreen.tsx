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
import { useNavigation } from '@react-navigation/native';
import { useUserProfile } from '../context/UserProfileContext';
import { useProfile } from '../context/ProfileContext';
import { useAuth } from '../context/AuthContext';

interface SettingsScreenProps {
  onBack?: () => void;
  onOpenEditProfile?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack, onOpenEditProfile }) => {
  const navigation = useNavigation();
  const { userProfile } = useUserProfile();
  const { profilePictureUri } = useProfile();
  const { signOut } = useAuth();
  
  // Settings state
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(true);
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(false);
  const [dataSaverEnabled, setDataSaverEnabled] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
              console.log('User logged out successfully');
            } catch (error) {
              console.error('Error logging out:', error);
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    // Navigate to the UserDeletionScreen
    navigation.navigate('UserDeletion' as never);
  };

  const renderSettingItem = (
    icon: string,
    title: string,
    subtitle?: string,
    onPress?: () => void,
    showSwitch?: boolean,
    switchValue?: boolean,
    onSwitchChange?: (value: boolean) => void,
    showArrow: boolean = true
  ) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingItemLeft}>
        <View style={styles.settingIconContainer}>
          <Ionicons name={icon as any} size={20} color="#fff" />
        </View>
        <View style={styles.settingTextContainer}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.settingItemRight}>
        {showSwitch && (
          <Switch
            value={switchValue}
            onValueChange={onSwitchChange}
            trackColor={{ false: '#333', true: '#4ECDC4' }}
            thumbColor={switchValue ? '#fff' : '#666'}
          />
        )}
        {showArrow && !showSwitch && (
          <Ionicons name="chevron-forward" size={20} color="#666" />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PROFILE</Text>
          {renderSettingItem(
            'person-outline',
            'Edit Profile',
            'Change your profile information',
            onOpenEditProfile
          )}
          {renderSettingItem(
            'lock-closed-outline',
            'Privacy',
            'Manage your privacy settings',
            () => console.log('Privacy pressed')
          )}
          {renderSettingItem(
            'shield-checkmark-outline',
            'Security',
            'Password and security settings',
            () => console.log('Security pressed')
          )}
        </View>

        {/* App Settings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>APP SETTINGS</Text>
          {renderSettingItem(
            'notifications-outline',
            'Notifications',
            'Manage notification preferences',
            undefined,
            true,
            notificationsEnabled,
            setNotificationsEnabled,
            false
          )}
          {renderSettingItem(
            'moon-outline',
            'Dark Mode',
            'Use dark theme',
            undefined,
            true,
            darkModeEnabled,
            setDarkModeEnabled,
            false
          )}
          {renderSettingItem(
            'play-outline',
            'Auto-play Videos',
            'Automatically play videos in feed',
            undefined,
            true,
            autoPlayEnabled,
            setAutoPlayEnabled,
            false
          )}
          {renderSettingItem(
            'cellular-outline',
            'Data Saver',
            'Reduce data usage',
            undefined,
            true,
            dataSaverEnabled,
            setDataSaverEnabled,
            false
          )}
        </View>

        {/* Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SUPPORT</Text>
          {renderSettingItem(
            'help-circle-outline',
            'Help Center',
            'Get help and support',
            () => console.log('Help Center pressed')
          )}
          {renderSettingItem(
            'document-text-outline',
            'Terms of Service',
            'Read our terms of service',
            () => console.log('Terms of Service pressed')
          )}
          {renderSettingItem(
            'shield-outline',
            'Privacy Policy',
            'Read our privacy policy',
            () => console.log('Privacy Policy pressed')
          )}
          {renderSettingItem(
            'mail-outline',
            'Contact Us',
            'Get in touch with our team',
            () => console.log('Contact Us pressed')
          )}
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ACCOUNT</Text>
          {renderSettingItem(
            'log-out-outline',
            'Logout',
            'Sign out of your account',
            handleLogout,
            false,
            undefined,
            undefined,
            false
          )}
          {renderSettingItem(
            'trash-outline',
            'Delete Account',
            'Permanently delete your account',
            handleDeleteAccount,
            false,
            undefined,
            undefined,
            false
          )}
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ABOUT</Text>
          {renderSettingItem(
            'information-circle-outline',
            'App Version',
            'The Film Zone v1.0.0',
            undefined,
            false,
            undefined,
            undefined,
            false
          )}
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
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  settingSubtitle: {
    color: '#666',
    fontSize: 14,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  settingItemRight: {
    alignItems: 'center',
  },
}); 