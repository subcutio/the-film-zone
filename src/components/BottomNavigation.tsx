import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface BottomNavigationProps {
  activeTab: string;
  onTabPress: (tab: string) => void;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onTabPress,
}) => {
  const tabs = [
    { id: 'home', label: 'Home', icon: 'home' as const },
    { id: 'search', label: 'Search', icon: 'search' as const },
    { id: 'plus', label: 'Log', icon: 'add' as const, isPlus: true },
    { id: 'library', label: 'Library', icon: 'bookmark' as const },
    { id: 'profile', label: 'Profile', icon: 'person' as const },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        if (tab.isPlus) {
          return (
            <TouchableOpacity
              key={tab.id}
              style={styles.tab}
              onPress={() => onTabPress(tab.id)}
              activeOpacity={0.85}
            >
              <Ionicons
                name={activeTab === tab.id ? tab.icon : tab.icon}
                size={32}
                color={activeTab === tab.id ? '#1DA1F2' : '#666'}
                style={styles.icon}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === tab.id ? '#1DA1F2' : '#666' },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        }
        return (
          <TouchableOpacity
            key={tab.id}
            style={styles.tab}
            onPress={() => onTabPress(tab.id)}
          >
            <Ionicons
              name={activeTab === tab.id ? tab.icon : `${tab.icon}-outline`}
              size={24}
              color={activeTab === tab.id ? '#fff' : '#666'}
              style={styles.icon}
            />
            <Text
              style={[
                styles.tabLabel,
                { color: activeTab === tab.id ? '#fff' : '#666' },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#000',
    borderTopWidth: 0.5,
    borderTopColor: '#333',
    paddingBottom: 20,
    paddingTop: 8,
    zIndex: 1000,
    elevation: 1000,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    justifyContent: 'center',
  },
  icon: {
    marginBottom: 0,
  },
  tabLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  activeTabLabel: {
    color: '#1DA1F2',
  },
}); 