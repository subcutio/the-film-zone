import React, { useState } from 'react';
import { View, Text, Switch, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const SettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {/* Minimal Centered Header */}
      <View style={styles.miniHeader}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.miniHeaderTitle}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {/* Account Section */}
        <Text style={styles.sectionTitle}>Account</Text>
        <TouchableOpacity style={styles.row}>
          <Ionicons name="person-outline" size={22} color="#888" style={styles.rowIcon} />
          <Text style={styles.rowText}>Edit Profile</Text>
          <Ionicons name="chevron-forward" size={18} color="#888" style={styles.chevron} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.row}>
          <Ionicons name="lock-closed-outline" size={22} color="#888" style={styles.rowIcon} />
          <Text style={styles.rowText}>Change Password</Text>
          <Ionicons name="chevron-forward" size={18} color="#888" style={styles.chevron} />
        </TouchableOpacity>

        {/* Notifications Section */}
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.row}>
          <Ionicons name="notifications-outline" size={22} color="#888" style={styles.rowIcon} />
          <Text style={styles.rowText}>Enable Notifications</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            thumbColor={notificationsEnabled ? '#4ECDC4' : '#888'}
            trackColor={{ true: '#4ECDC4', false: '#ccc' }}
          />
        </View>

        {/* Appearance Section */}
        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.row}>
          <Ionicons name="moon-outline" size={22} color="#888" style={styles.rowIcon} />
          <Text style={styles.rowText}>Dark Mode</Text>
          <Switch
            value={darkMode}
            onValueChange={setDarkMode}
            thumbColor={darkMode ? '#4ECDC4' : '#888'}
            trackColor={{ true: '#4ECDC4', false: '#ccc' }}
          />
        </View>

        {/* About Section */}
        <Text style={styles.sectionTitle}>About</Text>
        <TouchableOpacity style={styles.row}>
          <Ionicons name="information-circle-outline" size={22} color="#888" style={styles.rowIcon} />
          <Text style={styles.rowText}>App Version</Text>
          <Text style={styles.rowValue}>1.0.0</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.row}>
          <Ionicons name="help-circle-outline" size={22} color="#888" style={styles.rowIcon} />
          <Text style={styles.rowText}>Help & Support</Text>
          <Ionicons name="chevron-forward" size={18} color="#888" style={styles.chevron} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.row}>
          <Ionicons name="document-text-outline" size={22} color="#888" style={styles.rowIcon} />
          <Text style={styles.rowText}>Terms of Service</Text>
          <Ionicons name="chevron-forward" size={18} color="#888" style={styles.chevron} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.row}>
          <Ionicons name="shield-checkmark-outline" size={22} color="#888" style={styles.rowIcon} />
          <Text style={styles.rowText}>Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={18} color="#888" style={styles.chevron} />
        </TouchableOpacity>
      </ScrollView>
      {/* Log Out Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={() => alert('Logged out!')}>
        <Text style={styles.logoutButtonText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  miniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#000',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    padding: 8,
  },
  miniHeaderTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  headerSpacer: {
    width: 32,
  },
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 40,
    backgroundColor: '#000',
  },
  sectionTitle: {
    color: '#4ECDC4',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 12,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#181818',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  rowIcon: {
    marginRight: 16,
  },
  rowText: {
    color: '#fff',
    fontSize: 15,
    flex: 1,
    fontFamily: 'monospace',
  },
  rowValue: {
    color: '#888',
    fontSize: 15,
    marginLeft: 8,
    fontFamily: 'monospace',
  },
  chevron: {
    marginLeft: 8,
  },
  logoutButton: {
    marginTop: 24,
    marginBottom: 32,
    alignSelf: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  logoutButtonText: {
    color: '#FF6B6B',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
});

export default SettingsScreen; 