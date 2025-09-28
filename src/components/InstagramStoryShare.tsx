import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';

interface Movie {
  id: string;
  title: string;
  year: number;
  rating: number;
  poster: string;
  director: string;
}

interface InstagramStoryShareProps {
  movie: Movie;
  userRating?: 'loved' | 'liked' | 'disliked' | null;
  username?: string;
  watchDate?: string;
  totalMoviesWatched?: number;
  onClose: () => void;
}

const InstagramStoryShare: React.FC<InstagramStoryShareProps> = ({
  movie,
  userRating,
  username,
  watchDate,
  totalMoviesWatched,
  onClose
}) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const generateStoryImage = async () => {
    setIsGenerating(true);
    try {
      // Create a story image using canvas-like approach
      // For now, we'll create a simple story layout
      const storyData = {
        movie,
        userRating,
        timestamp: new Date().toISOString()
      };

      // Save story data to a temporary file
      const storyPath = `${FileSystem.documentDirectory}movie_story_${movie.id}.json`;
      await FileSystem.writeAsStringAsync(storyPath, JSON.stringify(storyData));

      // For now, we'll use the movie poster as the base image
      // In a full implementation, you'd use a canvas library to create the story image
      const storyImagePath = `${FileSystem.documentDirectory}story_${movie.id}.jpg`;
      
      // Download the movie poster
      const downloadResult = await FileSystem.downloadAsync(
        movie.poster,
        storyImagePath
      );

      if (downloadResult.status === 200) {
        // Save to media library
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status === 'granted') {
          await MediaLibrary.saveToLibraryAsync(downloadResult.uri);
          
          // Share to Instagram Stories
          await shareToInstagramStories(downloadResult.uri);
        } else {
          Alert.alert('Permission Required', 'Please allow access to your photo library to share stories.');
        }
      }
    } catch (error) {
      console.error('Error generating story:', error);
      Alert.alert('Error', 'Failed to generate Instagram story. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const shareToInstagramStories = async (imageUri: string) => {
    try {
      // Instagram Stories sharing URL scheme
      const instagramUrl = `instagram-stories://share?source_application=the-film-zone`;
      
      // For now, we'll use the general sharing API
      // Instagram Stories integration requires additional setup
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(imageUri, {
          mimeType: 'image/jpeg',
          dialogTitle: 'Share to Instagram Stories'
        });
      } else {
        Alert.alert(
          'Sharing Not Available',
          'Sharing is not available on this device. The story image has been saved to your photo library.'
        );
      }
    } catch (error) {
      console.error('Error sharing to Instagram:', error);
      Alert.alert('Error', 'Failed to share to Instagram Stories.');
    }
  };

  const formatRating = (rating: number) => {
    return rating.toFixed(1);
  };

  const formatUserRating = (rating: 'loved' | 'liked' | 'disliked' | null) => {
    switch (rating) {
      case 'loved':
        return '❤️ Loved';
      case 'liked':
        return '👍 Liked';
      case 'disliked':
        return '👎 Disliked';
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Share to Instagram Stories</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.previewContainer}>
        <Text style={styles.previewTitle}>Story Preview</Text>
        
        {/* Story Preview */}
        <View style={styles.storyPreview}>
          <LinearGradient
            colors={['#000', '#1a1a1a', '#000']}
            style={styles.storyBackground}
          >
            {/* Movie Poster */}
            <View style={styles.posterContainer}>
              {movie.poster ? (
                <Image
                  source={{ uri: movie.poster }}
                  style={styles.moviePoster}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.posterPlaceholder}>
                  <Ionicons name="film" size={40} color="#fff" />
                </View>
              )}
            </View>

            {/* Movie Title */}
            <View style={styles.movieTitleContainer}>
              <Text style={styles.movieTitle} numberOfLines={2}>
                {movie.title}
              </Text>
              <Text style={styles.movieYear}>{movie.year}</Text>
            </View>

            {/* Username and Logo together */}
            <View style={styles.usernameLogoContainer}>
              <Text style={styles.brandingText}>thefilmzone</Text>
              {username && (
                <Text style={styles.usernameText}>
                  {username.startsWith('@') ? username : `@${username}`}
                </Text>
              )}
            </View>

            {/* Movie Info */}
            <View style={styles.movieInfo}>
              
              {/* User Experience Section - Show if user has watched */}
              {userRating ? (
                <View style={styles.userExperienceContainer}>
                  <View style={styles.userInfo}>
                    {watchDate && <Text style={styles.watchDate}>{watchDate}</Text>}
                  </View>
                  <View style={styles.userRatingContainer}>
                    <Text style={styles.userRatingLabel}>My Rating</Text>
                    <Text style={styles.userRatingValue}>{formatUserRating(userRating)}</Text>
                  </View>
                  {totalMoviesWatched && (
                    <View style={styles.moviesWatchedContainer}>
                      <Text style={styles.moviesWatchedNumber}>{totalMoviesWatched}</Text>
                      <Text style={styles.moviesWatchedLabel}>MOVIES WATCHED</Text>
                    </View>
                  )}
                </View>
              ) : (
                /* No ratings shown if user hasn't watched */
                <View style={styles.ratingsContainer}>
                </View>
              )}
            </View>


          </LinearGradient>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.shareButton, isGenerating && styles.shareButtonDisabled]}
        onPress={generateStoryImage}
        disabled={isGenerating}
      >
        {isGenerating ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Ionicons name="logo-instagram" size={20} color="#fff" />
            <Text style={styles.shareButtonText}>Share to Instagram Stories</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'monospace',
  },
  closeButton: {
    padding: 8,
  },
  previewContainer: {
    flex: 1,
    marginBottom: 24,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  storyPreview: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  storyBackground: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  posterContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  posterPlaceholder: {
    width: 160,
    height: 240,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  moviePoster: {
    width: 160,
    height: 240,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  movieInfo: {
    alignItems: 'center',
    marginTop: 2,
  },
  movieTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  movieYear: {
    fontSize: 16,
    color: '#888',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  ratingsContainer: {
    flexDirection: 'row',
    gap: 24,
  },
  ratingItem: {
    alignItems: 'center',
  },
  ratingLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  ratingValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4ECDC4',
    fontFamily: 'monospace',
  },
  userExperienceContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  userInfo: {
    alignItems: 'center',
    marginBottom: 12,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  watchDate: {
    fontSize: 14,
    color: '#888',
    fontFamily: 'monospace',
  },
  moviesWatchedCount: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
    marginTop: 2,
  },
  userRatingContainer: {
    alignItems: 'center',
  },
  userRatingLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  userRatingValue: {
    fontSize: 20,
    fontWeight: '600',
    color: '#4ECDC4',
    fontFamily: 'monospace',
  },
  branding: {
    alignItems: 'center',
    marginBottom: 20,
  },
  movieTitleContainer: {
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 4,
  },
  brandingContainer: {
    alignItems: 'center',
    marginTop: 0,
    marginBottom: 4,
  },
  usernameLogoContainer: {
    alignItems: 'center',
    marginTop: 0,
    marginBottom: 4,
  },
  usernameText: {
    fontSize: 16,
    fontWeight: '400',
    color: '#888',
    fontFamily: 'monospace',
    marginBottom: 0,
    paddingBottom: 0,
  },
  moviesWatchedContainer: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
  },
  moviesWatchedLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#888',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  moviesWatchedNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'monospace',
    marginVertical: 2,
  },
  brandingText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'monospace',
    marginTop: 0,
    paddingTop: 0,
  },
  textWithLines: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginHorizontal: 8,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4ECDC4',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  shareButtonDisabled: {
    backgroundColor: '#666',
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'monospace',
  },
});

export default InstagramStoryShare;
