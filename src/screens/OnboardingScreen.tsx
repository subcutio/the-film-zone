import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ENV } from '../config/env';

const { width, height } = Dimensions.get('window');

// TMDB API configuration
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

interface OnboardingScreenProps {
  onCreateAccount: () => void;
  onLogIn: () => void;
}

export default function OnboardingScreen({
  onCreateAccount,
  onLogIn
}: OnboardingScreenProps) {
  const [backdropUrl, setBackdropUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [trendingMovies, setTrendingMovies] = useState<any[]>([]);
  const [currentMovieIndex, setCurrentMovieIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  
  // Animation values for text elements
  const headerAnim = useRef(new Animated.Value(0)).current;
  const subheaderAnim = useRef(new Animated.Value(0)).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;
  const signInAnim = useRef(new Animated.Value(0)).current;
  const dotsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchTrendingBackdrop();
    
    // Start text animations after backdrop loads
    const timer = setTimeout(() => {
      Animated.sequence([
        Animated.timing(dotsAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(headerAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(subheaderAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(buttonAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(signInAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, 1000);
    
    return () => clearTimeout(timer);
  }, []);



  // Timer to switch backdrops every 4 seconds
  useEffect(() => {
    if (trendingMovies.length > 0) {
      const interval = setInterval(() => {
        switchToNextBackdrop();
      }, 5000); // Switch every 5 seconds (increased to account for fade duration)

      return () => clearInterval(interval);
    }
  }, [trendingMovies, currentMovieIndex]);

  const fetchTrendingBackdrop = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${TMDB_BASE_URL}/trending/movie/week?api_key=${ENV.TMDB_API_KEY}&language=en-US&page=1`,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch trending movies');
      }

      const data = await response.json();
      
      // Filter movies with backdrop images
      const moviesWithBackdrops = data.results.filter(
        (movie: any) => movie.backdrop_path
      );

      if (moviesWithBackdrops.length > 0) {
        setTrendingMovies(moviesWithBackdrops);
        // Set initial backdrop
        const initialMovie = moviesWithBackdrops[0];
        const initialBackdropUrl = `https://image.tmdb.org/t/p/original${initialMovie.backdrop_path}`;
        setBackdropUrl(initialBackdropUrl);
        setCurrentMovieIndex(0);
      } else {
        // Fallback to a default backdrop
        setBackdropUrl('https://image.tmdb.org/t/p/original/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg');
      }
    } catch (error) {
      // Fallback to default backdrop
      setBackdropUrl('https://image.tmdb.org/t/p/original/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg');
    } finally {
      setLoading(false);
    }
  };

  const switchToNextBackdrop = useCallback(() => {
    if (trendingMovies.length > 0) {
      const nextIndex = (currentMovieIndex + 1) % trendingMovies.length;
      const nextMovie = trendingMovies[nextIndex];
      const newBackdropUrl = `https://image.tmdb.org/t/p/original${nextMovie.backdrop_path}`;
      
      // Fade out current image
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }).start(() => {
        // Use requestAnimationFrame to ensure state updates happen in the next frame
        requestAnimationFrame(() => {
          setBackdropUrl(newBackdropUrl);
          setCurrentMovieIndex(nextIndex);
          
          // Fade in new image
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }).start();
        });
      });
    }
  }, [currentMovieIndex, trendingMovies, backdropUrl, fadeAnim]);

  return (
    <View style={styles.container}>
      {/* Full Screen Backdrop */}
      {loading ? (
        <View style={[styles.backdropImage, styles.loadingContainer]}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      ) : (
        <Animated.Image
          source={{ uri: backdropUrl }}
          style={[styles.backdropImage, { opacity: fadeAnim }]}
          resizeMode="cover"
        />
      )}
      
      {/* Dark overlay for better text readability */}
      <View style={styles.overlay} />
      
      {/* Gradient overlay for better text readability */}
      <LinearGradient
        colors={['transparent', 'rgba(0, 0, 0, 0.8)', 'rgba(0, 0, 0, 0.95)']}
        locations={[0, 0.5, 1]}
        style={styles.gradientOverlay}
      />
      

      


      {/* Content */}
      <View style={styles.content}>
        {/* Skip Button */}
        <TouchableOpacity style={styles.skipButton} onPress={onCreateAccount}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        {/* Bottom Content */}
        <View style={styles.bottomContent}>
          {/* Progress Lines */}
          <Animated.View 
            style={[
              styles.linesContainer,
              {
                opacity: dotsAnim,
                transform: [{ translateY: dotsAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0]
                })}]
              }
            ]}
          >
            <View style={[styles.line, styles.lineActive]} />
            <View style={styles.line} />
            <View style={styles.line} />
          </Animated.View>
          
          {/* Header Text */}
          <Animated.Text 
            style={[
              styles.welcomeText,
              {
                opacity: headerAnim,
                transform: [{ translateY: headerAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0]
                })}]
              }
            ]}
          >
            Discover. Track. Share.
          </Animated.Text>
          
          {/* Subheader */}
          <Animated.Text 
            style={[
              styles.subheaderText,
              {
                opacity: subheaderAnim,
                transform: [{ translateY: subheaderAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0]
                })}]
              }
            ]}
          >
            Build your watchlist, log what you've seen, and discover your next favorite film.
          </Animated.Text>
          
          {/* Get Started Button */}
          <Animated.View style={{ opacity: buttonAnim }}>
            <TouchableOpacity 
              style={styles.getStartedButton} 
              onPress={onCreateAccount}
              activeOpacity={0.8}
            >
              <Text style={styles.getStartedButtonText}>Get Started</Text>
            </TouchableOpacity>
          </Animated.View>
          
          {/* Sign In Text */}
          <Animated.View style={{ opacity: signInAnim }}>
            <TouchableOpacity style={styles.signInContainer} onPress={onLogIn}>
              <Text style={styles.signInText}>
                Already have an account? <Text style={styles.signInLink}>Sign in</Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  backdropImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)', // Dark overlay for text readability
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },


  content: {
    flex: 1,
    paddingTop: 60, // Account for status bar
    paddingHorizontal: 24,
  },
  skipButton: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skipText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
  },
  bottomContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  headerText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'monospace',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subheaderText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    fontFamily: 'monospace',
    opacity: 0.9,
    lineHeight: 22,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  getStartedButton: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  getStartedButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  signInContainer: {
    alignItems: 'center',
  },
  signInText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
    opacity: 0.8,
  },
  signInLink: {
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  linesContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    gap: 6,
  },
  line: {
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  lineActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    width: 32,
  },
  welcomeText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  mainContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'monospace',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    fontFamily: 'monospace',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    opacity: 0.9,
    lineHeight: 24,
  },
           bottomSection: {
           position: 'absolute',
           bottom: 0,
           left: 0,
           right: 0,
           paddingBottom: 40,
           paddingHorizontal: 24,
         },
           createAccountButton: {
           backgroundColor: '#fff',
           borderRadius: 12,
           paddingVertical: 16,
           alignItems: 'center',
           marginBottom: 12,
           shadowColor: '#000',
           shadowOffset: { width: 0, height: 4 },
           shadowOpacity: 0.3,
           shadowRadius: 8,
           elevation: 8,
         },
         createAccountText: {
           color: '#000',
           fontSize: 18,
           fontWeight: '600',
           fontFamily: 'monospace',
         },
           logInButton: {
           backgroundColor: '#e0e0e0',
           borderRadius: 12,
           paddingVertical: 16,
           alignItems: 'center',
           borderWidth: 1,
           borderColor: '#ccc',
         },
           logInText: {
           color: '#333',
           fontSize: 18,
           fontWeight: '600',
           fontFamily: 'monospace',
         },
}); 