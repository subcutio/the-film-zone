import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import OnboardingNotification from './OnboardingNotification';

const OnboardingNotificationDemo: React.FC = () => {
  const [showNotification, setShowNotification] = useState(false);
  const [watchedCount, setWatchedCount] = useState(5);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Onboarding Notification Demo</Text>
      
      <View style={styles.controls}>
        <TouchableOpacity 
          style={styles.button}
          onPress={() => setShowNotification(true)}
        >
          <Text style={styles.buttonText}>Show Onboarding Notification</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.button}
          onPress={() => setWatchedCount(prev => prev + 1)}
        >
          <Text style={styles.buttonText}>Increase Watched Count ({watchedCount})</Text>
        </TouchableOpacity>
      </View>

      <OnboardingNotification
        isVisible={showNotification}
        onClose={() => setShowNotification(false)}
        watchedCount={watchedCount}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 40,
    fontFamily: 'monospace',
  },
  controls: {
    gap: 20,
  },
  button: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
});

export default OnboardingNotificationDemo;
