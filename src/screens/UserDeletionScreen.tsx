import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { deleteUserCompletely, anonymizeUserData } from '../services/userDeletionService';
import { useUserProfile } from '../context/UserProfileContext';
import { useLibrary } from '../context/LibraryContext';

const UserDeletionScreen: React.FC = () => {
  const navigation = useNavigation();
  const { userProfile } = useUserProfile();
  const { deleteAllUserData } = useLibrary();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletionType, setDeletionType] = useState<'complete' | 'anonymize' | null>(null);

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleCompleteDeletion = () => {
    Alert.alert(
      '⚠️ Complete Account Deletion',
      'This action will PERMANENTLY delete your account and ALL your data including:\n\n' +
      '• All your comments and reviews\n' +
      '• Your movie library and ratings\n' +
      '• Your playlists and activity\n' +
      '• Your profile and account\n\n' +
      'This action CANNOT be undone. Are you absolutely sure?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: () => performCompleteDeletion(),
        },
      ]
    );
  };

  const handleAnonymizeData = () => {
    Alert.alert(
      '🔒 Anonymize Account',
      'This will anonymize your data instead of deleting it:\n\n' +
      '• Your comments will show as "[Deleted User]"\n' +
      '• Your reviews will show as "[Deleted User]"\n' +
      '• Your account will be deactivated\n' +
      '• Your data remains for app analytics\n\n' +
      'This is reversible by contacting support.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Anonymize',
          style: 'destructive',
          onPress: () => performAnonymization(),
        },
      ]
    );
  };

  const performCompleteDeletion = async () => {
    if (!userProfile?.uid) {
      Alert.alert('Error', 'User ID not found');
      return;
    }

    setIsDeleting(true);
    setDeletionType('complete');

    try {
      // First, delete from our app's context
      await deleteAllUserData(userProfile.uid);
      
      // Then, perform complete deletion from Firebase
      const result = await deleteUserCompletely(userProfile.uid);
      
      if (result.success) {
        Alert.alert(
          '✅ Account Deleted',
          `Your account has been completely deleted.\n\nDeleted items:\n` +
          `• ${result.deletedItems.comments} comments\n` +
          `• ${result.deletedItems.reviews} reviews\n` +
          `• ${result.deletedItems.libraryItems} library items\n` +
          `• ${result.deletedItems.playlists} playlists\n\n` +
          `Thank you for using our app.`,
          [
            {
              text: 'OK',
              onPress: () => {
                // Navigate to login screen
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Auth' as never }],
                });
              },
            },
          ]
        );
      } else {
        Alert.alert(
          '❌ Deletion Failed',
          `Some items could not be deleted:\n\n${result.errors.join('\n')}\n\nPlease contact support.`
        );
      }
    } catch (error) {
      console.error('UserDeletionScreen - Error during deletion:', error);
      Alert.alert(
        '❌ Error',
        'An error occurred during account deletion. Please try again or contact support.'
      );
    } finally {
      setIsDeleting(false);
      setDeletionType(null);
    }
  };

  const performAnonymization = async () => {
    if (!userProfile?.uid) {
      Alert.alert('Error', 'User ID not found');
      return;
    }

    setIsDeleting(true);
    setDeletionType('anonymize');

    try {
      await anonymizeUserData(userProfile.uid);
      
      Alert.alert(
        '✅ Account Anonymized',
        'Your account has been anonymized. Your comments and reviews now show as "[Deleted User]".\n\n' +
        'You can contact support to restore your account if needed.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to login screen
              navigation.reset({
                index: 0,
                routes: [{ name: 'Auth' as never }],
              });
            },
          },
        ]
      );
    } catch (error) {
      console.error('UserDeletionScreen - Error during anonymization:', error);
      Alert.alert(
        '❌ Error',
        'An error occurred during account anonymization. Please try again or contact support.'
      );
    } finally {
      setIsDeleting(false);
      setDeletionType(null);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Delete Account</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Warning Section */}
        <View style={styles.warningSection}>
          <Ionicons name="warning" size={48} color="#FF6B6B" />
          <Text style={styles.warningTitle}>Account Deletion</Text>
          <Text style={styles.warningText}>
            Choose how you want to handle your account deletion. This action will affect all your data in the app.
          </Text>
        </View>

        {/* Deletion Options */}
        <View style={styles.optionsContainer}>
          {/* Complete Deletion Option */}
          <TouchableOpacity
            style={[styles.optionCard, styles.dangerCard]}
            onPress={handleCompleteDeletion}
            disabled={isDeleting}
          >
            <View style={styles.optionHeader}>
              <Ionicons name="trash" size={24} color="#FF6B6B" />
              <Text style={styles.optionTitle}>Complete Deletion</Text>
            </View>
            <Text style={styles.optionDescription}>
              Permanently delete your account and ALL your data. This action cannot be undone.
            </Text>
            <View style={styles.optionFeatures}>
              <Text style={styles.featureText}>• All comments deleted</Text>
              <Text style={styles.featureText}>• All reviews deleted</Text>
              <Text style={styles.featureText}>• Library completely removed</Text>
              <Text style={styles.featureText}>• Account permanently deleted</Text>
            </View>
            {isDeleting && deletionType === 'complete' && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#FF6B6B" />
                <Text style={styles.loadingText}>Deleting account...</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Anonymization Option */}
          <TouchableOpacity
            style={[styles.optionCard, styles.warningCard]}
            onPress={handleAnonymizeData}
            disabled={isDeleting}
          >
            <View style={styles.optionHeader}>
              <Ionicons name="eye-off" size={24} color="#FFA500" />
              <Text style={styles.optionTitle}>Anonymize Data</Text>
            </View>
            <Text style={styles.optionDescription}>
              Anonymize your data instead of deleting it. Your comments will show as "[Deleted User]".
            </Text>
            <View style={styles.optionFeatures}>
              <Text style={styles.featureText}>• Comments anonymized</Text>
              <Text style={styles.featureText}>• Reviews anonymized</Text>
              <Text style={styles.featureText}>• Account deactivated</Text>
              <Text style={styles.featureText}>• Reversible by support</Text>
            </View>
            {isDeleting && deletionType === 'anonymize' && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#FFA500" />
                <Text style={styles.loadingText}>Anonymizing data...</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Privacy Notice */}
        <View style={styles.privacySection}>
          <Text style={styles.privacyTitle}>Privacy & GDPR Compliance</Text>
          <Text style={styles.privacyText}>
            We respect your right to be forgotten. Both options comply with GDPR requirements. 
            Complete deletion removes all traces of your existence from our systems.
          </Text>
        </View>

        {/* Contact Support */}
        <View style={styles.supportSection}>
          <Text style={styles.supportTitle}>Need Help?</Text>
          <Text style={styles.supportText}>
            If you have questions about account deletion or need to restore an anonymized account, 
            please contact our support team.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  warningSection: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 24,
  },
  warningTitle: {
    color: '#FF6B6B',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  warningText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  optionsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  optionCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
  },
  dangerCard: {
    backgroundColor: '#1A0F0F',
    borderColor: '#FF6B6B',
  },
  warningCard: {
    backgroundColor: '#1A1A0F',
    borderColor: '#FFA500',
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  optionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  optionDescription: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  optionFeatures: {
    gap: 4,
  },
  featureText: {
    color: '#888',
    fontSize: 13,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  loadingText: {
    color: '#ccc',
    fontSize: 14,
    marginLeft: 8,
  },
  privacySection: {
    backgroundColor: '#1A1A1A',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  privacyTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  privacyText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
  },
  supportSection: {
    backgroundColor: '#1A1A1A',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  supportTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  supportText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
  },
});

export default UserDeletionScreen; 