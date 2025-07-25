import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Share, Alert, Linking, Image, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';

interface ShareRecommendationScreenProps {
  route: {
    params: {
      movieTitle: string;
      moviePoster?: string;
      recommendationCount?: number;
    };
  };
}

export const ShareRecommendationScreen: React.FC<ShareRecommendationScreenProps> = ({ route }) => {
  const navigation = useNavigation();
  const { movieTitle, moviePoster, recommendationCount = 0 } = route.params;
  const shareMessage = `Just watched "${movieTitle}" and loved it! 🎬✨`;

  const handleShare = async (platform: string) => {
    try {
      switch (platform) {
        case 'sms':
          await Linking.openURL(`sms:?body=${encodeURIComponent(shareMessage)}`);
          break;
        case 'copy':
          await Clipboard.setStringAsync(shareMessage);
          Alert.alert('Copied!', 'Recommendation copied to clipboard');
          break;
        default:
          await Share.share({ message: shareMessage });
      }
    } catch (e) {
      console.log('Share error:', e);
    }
  };

  const shareOptions = [
    { id: 'sms', label: 'SMS', icon: 'chatbubble', color: '#4ECDC4', bgColor: '#4ECDC420' },
    { id: 'copy', label: 'Copy', icon: 'copy', color: '#FF6B6B', bgColor: '#FF6B6B20' },
    { id: 'twitter', label: 'Twitter', icon: 'logo-twitter', color: '#1DA1F2', bgColor: '#1DA1F220' },
    { id: 'instagram', label: 'Instagram', icon: 'logo-instagram', color: '#C13584', bgColor: '#C1358420' },
    { id: 'facebook', label: 'Facebook', icon: 'logo-facebook', color: '#4267B2', bgColor: '#4267B220' },
    { id: 'social', label: 'More', icon: 'share-social', color: '#FFD93D', bgColor: '#FFD93D20' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Share Recommendation</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Movie Info Section */}
        <View style={styles.movieSection}>
          <View style={styles.posterContainer}>
            <Image 
              source={{ 
                uri: moviePoster || 'https://via.placeholder.com/200x300/333/666?text=No+Poster'
              }} 
              style={styles.moviePoster}
            />
            <View style={styles.posterStroke} />
          </View>
          <Text style={styles.movieTitle}>{movieTitle}</Text>
        </View>

        {/* Share Message Section */}
        <View style={styles.messageSection}>
          <View style={styles.messageCard}>
            <Ionicons name="chatbubble-ellipses" size={24} color="#4ECDC4" style={styles.messageIcon} />
            <Text style={styles.message}>{shareMessage}</Text>
          </View>
          
          {recommendationCount > 0 && (
            <View style={styles.rewardCard}>
              <Ionicons name="trophy" size={20} color="#FFD93D" />
              <Text style={styles.rewardText}>
                Thanks for recommending! You've now recommended {recommendationCount} movie{recommendationCount !== 1 ? 's' : ''}.
              </Text>
            </View>
          )}
        </View>

        {/* Share Options Section */}
        <View style={styles.shareSection}>
          <Text style={styles.sectionTitle}>Share to:</Text>
          <View style={styles.optionsGrid}>
            {shareOptions.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={styles.optionCard}
                onPress={() => handleShare(option.id)}
              >
                <View style={[styles.iconContainer, { backgroundColor: option.bgColor }]}>
                  <Ionicons name={option.icon as any} size={28} color={option.color} />
                </View>
                <Text style={styles.optionLabel}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#000',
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
    marginLeft: 16,
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  movieSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  posterContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  moviePoster: {
    width: 200,
    height: 300,
    borderRadius: 16,
  },
  posterStroke: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 19,
    borderWidth: 3,
    borderColor: '#333',
    zIndex: -1,
  },
  movieTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    lineHeight: 30,
  },
  messageSection: {
    marginBottom: 32,
  },
  messageCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  messageIcon: {
    marginBottom: 12,
  },
  message: {
    color: '#ccc',
    fontSize: 18,
    textAlign: 'center',
    lineHeight: 26,
  },
  rewardCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  rewardText: {
    color: '#4ECDC4',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 12,
    flex: 1,
  },
  shareSection: {
    flex: 1,
  },
  sectionTitle: {
    color: '#888',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  optionCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: '48%',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  optionLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
}); 