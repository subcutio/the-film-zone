import React from 'react';
import { View, Text, StyleSheet, Platform, StatusBar, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface HeaderProps {
  title?: string;
  onNotificationsPress?: () => void;
  hasNotifications?: boolean;
  showNotifications?: boolean;
  showSettings?: boolean;
  onSettingsPress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  title = 'Feed', 
  onNotificationsPress, 
  hasNotifications = false,
  showNotifications = true,
  showSettings = false,
  onSettingsPress
}) => {
  return (
    <View style={styles.header}>
      <Text style={styles.feedTitle}>{title}</Text>
      <View style={styles.headerButtons}>
        {showSettings && (
          <TouchableOpacity 
            style={styles.headerButton} 
            onPress={onSettingsPress}
            activeOpacity={0.7}
          >
            <Ionicons 
              name="settings-outline" 
              size={24} 
              color="#fff" 
            />
          </TouchableOpacity>
        )}
        {showNotifications && (
          <TouchableOpacity 
            style={styles.notificationsButton} 
            onPress={onNotificationsPress}
            activeOpacity={0.7}
          >
            <Ionicons 
              name="notifications-outline" 
              size={24} 
              color="#fff" 
            />
            {hasNotifications && (
              <View style={styles.notificationBadge} />
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
  },
  feedTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: -1,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginRight: 8,
  },
  notificationsButton: {
    padding: 8,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
}); 