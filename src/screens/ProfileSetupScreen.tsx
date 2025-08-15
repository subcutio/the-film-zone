import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ProfileSetupScreenProps {
  onComplete: (profileData: {
    username: string;
    dateOfBirth: string;
    location: string;
  }) => void;
  onBack: () => void;
}

export default function ProfileSetupScreen({ onComplete, onBack }: ProfileSetupScreenProps) {
  const [username, setUsername] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [location, setLocation] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'unavailable' | 'invalid' | 'inappropriate'>('idle');

  const validateUsername = (input: string) => {
    // Remove @ if user types it
    const cleanUsername = input.replace('@', '');
    
    // Check for valid characters (letters, numbers, most symbols except dashes and weird chars)
    const validChars = /^[a-zA-Z0-9_!@#$%^&*()+=?<>{}[\]|~`]+$/;
    if (!validChars.test(cleanUsername)) {
      return 'invalid';
    }
    
    // Check length (2-15 characters)
    if (cleanUsername.length < 2 || cleanUsername.length > 15) {
      return 'invalid';
    }
    
    // Check for inappropriate words
    const inappropriateWords = [
      'fuck', 'shit', 'bitch', 'ass', 'dick', 'pussy', 'cock', 'cunt',
      'admin', 'moderator', 'support', 'help', 'system', 'root', 'user',
      'test', 'demo', 'example', 'temp', 'temporary'
    ];
    
    const lowerUsername = cleanUsername.toLowerCase();
    for (const word of inappropriateWords) {
      if (lowerUsername.includes(word)) {
        return 'inappropriate';
      }
    }
    
    // For now, simulate availability check
    // In a real app, you'd check against your database
    if (cleanUsername.length >= 2) {
      return 'available';
    }
    
    return 'idle';
  };

  const handleUsernameChange = (text: string) => {
    // Remove @ if user types it to avoid double @
    const cleanText = text.replace('@', '');
    setUsername(cleanText);
    
    if (cleanText.length > 0) {
      setUsernameStatus('checking');
      // Simulate API call delay
      setTimeout(() => {
        setUsernameStatus(validateUsername(cleanText));
      }, 500);
    } else {
      setUsernameStatus('idle');
    }
  };

  const handleContinue = () => {
    if (!username.trim()) {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    if (usernameStatus === 'invalid') {
      Alert.alert('Error', 'Username must be 2-15 characters and cannot contain dashes or spaces');
      return;
    }

    if (usernameStatus === 'inappropriate') {
      Alert.alert('Error', 'This username contains inappropriate content');
      return;
    }

    if (usernameStatus === 'unavailable') {
      Alert.alert('Error', 'This username is already taken');
      return;
    }

    onComplete({
      username: username.trim(),
      dateOfBirth: '',
      location: '',
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Claim your username</Text>
          <Text style={styles.subtitle}>Choose a unique username for your profile</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Username</Text>
            <View style={styles.usernameInputContainer}>
              <Text style={styles.atSymbol}>@</Text>
              <TextInput
                style={styles.usernameInput}
                placeholder="username"
                placeholderTextColor="#666"
                value={username}
                onChangeText={handleUsernameChange}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            {usernameStatus !== 'idle' && (
              <View style={styles.statusContainer}>
                {usernameStatus === 'checking' && (
                  <Text style={styles.statusText}>Checking availability...</Text>
                )}
                {usernameStatus === 'available' && (
                  <Text style={styles.statusTextAvailable}>✓ Available</Text>
                )}
                {usernameStatus === 'unavailable' && (
                  <Text style={styles.statusTextUnavailable}>✗ Username taken</Text>
                )}
                {usernameStatus === 'invalid' && (
                  <Text style={styles.statusTextUnavailable}>✗ Invalid username</Text>
                )}
                {usernameStatus === 'inappropriate' && (
                  <Text style={styles.statusTextUnavailable}>✗ Inappropriate username</Text>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Continue Button at Bottom */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
            <Text style={styles.continueButtonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 1,
    padding: 10,
  },
  header: {
    alignItems: 'flex-start',
    marginBottom: 48,
    marginTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#ccc',
    fontFamily: 'monospace',
    textAlign: 'left',
  },
  form: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 18,
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    borderWidth: 1,
    borderColor: '#333',
  },
  usernameInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  atSymbol: {
    color: '#666',
    fontSize: 16,
    fontFamily: 'monospace',
    paddingHorizontal: 8,
    paddingVertical: 18,
  },
  usernameInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    paddingVertical: 18,
    paddingLeft: 0,
    paddingRight: 20,
  },
  statusContainer: {
    marginTop: 8,
  },
  statusText: {
    color: '#ccc',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  statusTextAvailable: {
    color: '#4CAF50',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  statusTextUnavailable: {
    color: '#F44336',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
  },
  continueButton: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  continueButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
}); 