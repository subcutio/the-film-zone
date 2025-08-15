import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  Alert,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useProfile } from '../context/ProfileContext';
import { useUserProfile } from '../context/UserProfileContext';
import { ProfilePictureEditor } from '../components/ProfilePictureEditor';

interface EditProfileScreenProps {
  onBack?: () => void;
}

export const EditProfileScreen: React.FC<EditProfileScreenProps> = ({ onBack }) => {
  const navigation = useNavigation();
  const { profilePictureUri, setProfilePictureUri } = useProfile();
  const { userProfile, updateUserProfile } = useUserProfile();
  
  // Form state
  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [username, setUsername] = useState(userProfile.username.replace('@', ''));
  const [bio, setBio] = useState(userProfile.bio);
  const [location, setLocation] = useState(userProfile.location);
  const [instagram, setInstagram] = useState(userProfile.instagram || '');
  const [twitter, setTwitter] = useState(userProfile.twitter || '');
  const [showProfilePictureEditor, setShowProfilePictureEditor] = useState(false);
  const [originalProfilePictureUri, setOriginalProfilePictureUri] = useState(profilePictureUri);
  
  // Validation state
  const [usernameError, setUsernameError] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Check if there are unsaved changes
  useEffect(() => {
    const originalData = {
      displayName: userProfile.displayName,
      username: userProfile.username.replace('@', ''),
      bio: userProfile.bio,
      location: userProfile.location,
      instagram: userProfile.instagram || '',
      twitter: userProfile.twitter || '',
      profilePicture: originalProfilePictureUri,
    };

    const currentData = {
      displayName,
      username,
      bio,
      location,
      instagram,
      twitter,
      profilePicture: profilePictureUri,
    };

    const hasUnsavedChanges = JSON.stringify(originalData) !== JSON.stringify(currentData);
    setHasChanges(hasUnsavedChanges);
  }, [displayName, username, bio, location, instagram, twitter, profilePictureUri, userProfile, originalProfilePictureUri]);

  // Validate username
  const validateUsername = (newUsername: string) => {
    if (newUsername.length < 3) {
      setUsernameError('Username must be at least 3 characters');
      return false;
    }
    if (newUsername.length > 15) {
      setUsernameError('Username must be 15 characters or less');
      return false;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(newUsername)) {
      setUsernameError('Username can only contain letters, numbers, and underscores');
      return false;
    }
    setUsernameError('');
    return true;
  };

  const handleUsernameChange = (text: string) => {
    setUsername(text);
    validateUsername(text);
  };

  const handleSave = () => {
    if (usernameError) {
      Alert.alert('Invalid Username', usernameError);
      return;
    }

    setIsSaving(true);

    // Update the global user profile
    updateUserProfile({
      displayName,
      username: `@${username}`,
      bio,
      location,
      instagram,
      twitter,
    });

    // Show "Done" state briefly before navigating back
    setHasChanges(false);
    
    // Brief delay to show the "Done" state
    setTimeout(() => {
      setIsSaving(false);
      if (onBack) {
        onBack();
      } else {
        navigation.goBack();
      }
    }, 500);
  };

  const handleProfilePictureSelected = async (uri: string) => {
    try {
      await setProfilePictureUri(uri);
    } catch (error) {
      console.error('Error setting profile picture:', error);
    }
  };

  const handleCancel = () => {
    if (isSaving) {
      return; // Don't allow canceling while saving
    }
    
    if (hasChanges) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: async () => {
              // Revert profile picture changes
              try {
                await setProfilePictureUri(originalProfilePictureUri);
              } catch (error) {
                console.error('Error reverting profile picture:', error);
              }
              if (onBack) {
                onBack();
              } else {
                navigation.goBack();
              }
            }
          }
        ]
      );
    } else {
      if (onBack) {
        onBack();
      } else {
        navigation.goBack();
      }
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={handleCancel} 
          style={styles.headerButton}
          disabled={isSaving}
        >
          <Text style={[styles.cancelButtonText, isSaving && styles.disabledText]}>
            Cancel
          </Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity 
          onPress={handleSave} 
          style={styles.headerButton}
          disabled={(!hasChanges && !isSaving) || !!usernameError}
        >
          <Text style={[styles.doneButtonText, (hasChanges || isSaving) && styles.doneButtonTextActive]}>
            Done
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Profile Picture Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile Picture</Text>
          <TouchableOpacity 
            style={styles.profilePictureContainer}
            onPress={() => setShowProfilePictureEditor(true)}
          >
            {profilePictureUri ? (
              <View style={styles.profilePictureWrapper}>
                <Image 
                  source={{ uri: profilePictureUri }} 
                  style={styles.profilePicture}
                  resizeMode="cover"
                />
                <View style={styles.editIconOverlay}>
                  <Ionicons name="add" size={16} color="#fff" />
                </View>
              </View>
            ) : (
              <View style={styles.profilePictureWrapper}>
                <View style={styles.profilePicture}>
                  <Ionicons name="person" size={40} color="#888" />
                </View>
                <View style={styles.editIconOverlay}>
                  <Ionicons name="add" size={16} color="#fff" />
                </View>
              </View>
            )}
            <Text style={styles.profilePictureLabel}>Tap to change photo</Text>
          </TouchableOpacity>
        </View>

        {/* Form Fields */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          
          {/* Display Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Display Name</Text>
            <TextInput
              style={styles.textInput}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Enter your display name"
              placeholderTextColor="#666"
              maxLength={50}
            />
            <Text style={styles.characterCount}>{displayName.length}/50</Text>
          </View>

          {/* Username */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Username</Text>
            <View style={styles.usernameContainer}>
              <Text style={styles.usernamePrefix}>@</Text>
              <TextInput
                style={[styles.textInput, styles.usernameInput]}
                value={username}
                onChangeText={handleUsernameChange}
                placeholder="username"
                placeholderTextColor="#666"
                maxLength={15}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            {usernameError ? (
              <Text style={styles.errorText}>{usernameError}</Text>
            ) : (
              <Text style={styles.characterCount}>{username.length}/15</Text>
            )}
          </View>

          {/* Bio */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Bio</Text>
            <TextInput
              style={[styles.textInput, styles.bioInput]}
              value={bio}
              onChangeText={setBio}
              placeholder="Tell us about yourself..."
              placeholderTextColor="#666"
              multiline
              numberOfLines={4}
              maxLength={160}
            />
            <Text style={styles.characterCount}>{bio.length}/160</Text>
          </View>

          {/* Location */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Location</Text>
            <TextInput
              style={styles.textInput}
              value={location}
              onChangeText={setLocation}
              placeholder="Where are you located?"
              placeholderTextColor="#666"
              maxLength={100}
            />
            <Text style={styles.characterCount}>{location.length}/100</Text>
          </View>

          {/* Instagram */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Instagram</Text>
            <View style={styles.socialInputContainer}>
              <Ionicons name="logo-instagram" size={20} color="#E4405F" style={styles.socialIcon} />
              <TextInput
                style={[styles.textInput, styles.socialInput]}
                value={instagram}
                onChangeText={setInstagram}
                placeholder="your_username"
                placeholderTextColor="#666"
                maxLength={30}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <Text style={styles.characterCount}>{instagram.length}/30</Text>
          </View>

          {/* Twitter */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Twitter</Text>
            <View style={styles.socialInputContainer}>
              <Ionicons name="logo-twitter" size={20} color="#1DA1F2" style={styles.socialIcon} />
              <TextInput
                style={[styles.textInput, styles.socialInput]}
                value={twitter}
                onChangeText={setTwitter}
                placeholder="your_username"
                placeholderTextColor="#666"
                maxLength={30}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <Text style={styles.characterCount}>{twitter.length}/30</Text>
          </View>
        </View>
      </ScrollView>

      {/* Profile Picture Editor */}
      <ProfilePictureEditor
        currentImageUri={profilePictureUri}
        onImageSelected={handleProfilePictureSelected}
        onClose={() => setShowProfilePictureEditor(false)}
        visible={showProfilePictureEditor}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  doneButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  doneButtonTextActive: {
    color: '#1DA1F2',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100, // Extra padding for keyboard
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginBottom: 16,
  },
  profilePictureContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profilePictureWrapper: {
    position: 'relative',
    marginBottom: 12,
  },
  profilePicture: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#333',
  },
  editIconOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#000',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profilePictureLabel: {
    color: '#666',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
  },
  usernameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  usernamePrefix: {
    color: '#666',
    fontSize: 16,
    fontFamily: 'monospace',
    marginRight: 4,
  },
  usernameInput: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
  },
  bioInput: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  characterCount: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  socialInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  socialIcon: {
    marginRight: 12,
  },
  socialInput: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  disabledText: {
    color: '#444',
  },
}); 