import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { useLibrary } from '../context/LibraryContext';

import ProfileSetupScreen from './ProfileSetupScreen';
import BirthdateSetupScreen from './BirthdateSetupScreen';
import LocationSetupScreen from './LocationSetupScreen';
import WatchedMoviesScreen from './WatchedMoviesScreen';
import WatchlistScreen from './WatchlistScreen';

import GenresScreen from './GenresScreen';

interface AuthScreenProps {
  onAuthSuccess: () => void;
  onBackToOnboarding?: () => void;
  initialMode?: 'signin' | 'signup';
}

type OnboardingStep = 'auth' | 'profile' | 'birthdate' | 'location' | 'watched' | 'watchlist';

interface OnboardingData {
  username: string;
  dateOfBirth: string;
  location: string;
  watchedMovies: any[];
  watchlistMovies: any[];
  genres: string[];
  totalHoursWatched: number;
}

export default function AuthScreen({ onAuthSuccess, onBackToOnboarding, initialMode }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(initialMode === 'signup' ? false : true);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Onboarding state
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>('auth');
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({
    username: '',
    dateOfBirth: '',
    location: '',
    watchedMovies: [],
    watchlistMovies: [],
    genres: [],
    totalHoursWatched: 0,
  });

  const { loadOnboardingMovies } = useLibrary();

  const findUserByUsername = async (usernameInput: string): Promise<string | null> => {
    try {
      // Remove @ if user included it
      const cleanUsername = usernameInput.replace('@', '');
      const usernameQuery = query(
        collection(db, 'users'),
        where('username', '==', `@${cleanUsername}`)
      );
      
      const querySnapshot = await getDocs(usernameQuery);
      if (!querySnapshot.empty) {
        const userDoc = querySnapshot.docs[0];
        return userDoc.data().email;
      }
      return null;
    } catch (error) {
      console.error('Error finding user by username:', error);
      return null;
    }
  };

  const saveUserProfile = async (uid: string, userEmail: string, currentOnboardingData?: OnboardingData) => {
    const dataToSave = currentOnboardingData || onboardingData;
    
    try {
      const userRef = doc(db, 'users', uid);
      await setDoc(userRef, {
        uid: uid,
        email: userEmail,
        firstName: firstName,
        lastName: lastName,
        username: dataToSave.username ? `@${dataToSave.username}` : `@${email.split('@')[0]}`,
        displayName: `${firstName} ${lastName}`,
        dateOfBirth: dataToSave.dateOfBirth,
        location: dataToSave.location,
        joinDate: new Date().toISOString(),
        watchedMovies: dataToSave.watchedMovies,
        savedMovies: dataToSave.watchlistMovies,
        genres: dataToSave.genres,
        totalHoursWatched: dataToSave.totalHoursWatched,

        activities: [],
        bio: '',
        verified: false,
        instagram: '',
        twitter: '',
      });
      console.log('User profile saved to Firestore with genres:', dataToSave.genres);
      console.log('Username saved to Firebase:', dataToSave.username ? `@${dataToSave.username}` : `@${email.split('@')[0]}`);
    } catch (error) {
      console.error('Error saving user profile:', error);
    }
  };

  const handleAuth = async () => {
    if (isLogin) {
      // Login logic
      if ((!email && !username) || !password) {
        Alert.alert('Error', 'Please enter your email/username and password');
        return;
      }

      if (password.length < 6) {
        Alert.alert('Error', 'Password must be at least 6 characters long');
        return;
      }

      setLoading(true);
      try {
        let userEmail = email;
        
        // If username is provided, find the corresponding email
        if (username && !email) {
          const foundEmail = await findUserByUsername(username);
          if (!foundEmail) {
            Alert.alert('Error', 'No account found with this username. Please check your username or try signing in with your email.');
            setLoading(false);
            return;
          }
          userEmail = foundEmail;
        }

        await signInWithEmailAndPassword(auth, userEmail, password);
        console.log('Sign in successful');
        onAuthSuccess();
      } catch (error: any) {
        console.error('Auth error:', error);
        let errorMessage = 'An error occurred. Please try again.';
        
        switch (error.code) {
          case 'auth/user-not-found':
            errorMessage = 'No account found with this email/username. Please sign up instead.';
            break;
          case 'auth/wrong-password':
            errorMessage = 'Incorrect password. Please try again.';
            break;
          case 'auth/invalid-email':
            errorMessage = 'Please enter a valid email address.';
            break;
          case 'auth/too-many-requests':
            errorMessage = 'Too many failed attempts. Please try again later.';
            break;
          default:
            errorMessage = error.message || 'An error occurred. Please try again.';
        }

        Alert.alert('Error', errorMessage);
      } finally {
        setLoading(false);
      }
    } else {
      // Signup logic
      if (!firstName || !lastName || !email || !password) {
        Alert.alert('Error', 'Please fill in all required fields');
        return;
      }

      if (password.length < 6) {
        Alert.alert('Error', 'Password must be at least 6 characters long');
        return;
      }

      setLoading(true);
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        console.log('Sign up successful, starting onboarding flow');
        
        // Start onboarding flow instead of immediately calling onAuthSuccess
        setOnboardingStep('profile');
        console.log('Onboarding step set to profile');
      } catch (error: any) {
        console.error('Auth error:', error);
        let errorMessage = 'An error occurred. Please try again.';
        
        switch (error.code) {
          case 'auth/invalid-email':
            errorMessage = 'Please enter a valid email address.';
            break;
          case 'auth/weak-password':
            errorMessage = 'Password should be at least 6 characters long.';
            break;
          case 'auth/email-already-in-use':
            errorMessage = 'An account with this email already exists. Please sign in instead.';
            break;
          case 'auth/too-many-requests':
            errorMessage = 'Too many failed attempts. Please try again later.';
            break;
          default:
            errorMessage = error.message || 'An error occurred. Please try again.';
        }

        Alert.alert('Error', errorMessage);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleProfileComplete = (profileData: { username: string }) => {
    setOnboardingData(prev => ({ ...prev, username: profileData.username }));
    setOnboardingStep('birthdate');
  };

  const handleBirthdateComplete = (birthdate: string) => {
    setOnboardingData(prev => ({ ...prev, dateOfBirth: birthdate }));
    setOnboardingStep('location');
  };

  const handleLocationComplete = (location: string) => {
    setOnboardingData(prev => ({ ...prev, location }));
    setOnboardingStep('watched');
  };

  const handleWatchedComplete = (watchedMovies: any[], totalMinutes: number) => {
    const totalHours = Math.floor(totalMinutes / 60);
    setOnboardingData(prev => ({ 
      ...prev, 
      watchedMovies,
      totalHoursWatched: totalHours
    }));
    setOnboardingStep('watchlist');
  };

  const handleWatchlistComplete = async (watchlistMovies: any[]) => {
    setOnboardingData(prev => ({ ...prev, watchlistMovies }));
    
    // Complete onboarding after watchlist (skip genres step)
    const updatedOnboardingData = {
      ...onboardingData,
      watchlistMovies,
      genres: [] // Empty genres array since we're skipping this step
    };
    
    console.log('Saving user profile (skipping genres step)');
    
    // Save complete user profile to Firestore
    try {
      const user = auth.currentUser;
      if (user) {
        // Save with updated data
        await saveUserProfile(user.uid, email, updatedOnboardingData);
        // Load onboarding movies into the library
        await loadOnboardingMovies(updatedOnboardingData.watchedMovies, updatedOnboardingData.watchlistMovies);
        
        // Track onboarding movies for recommendations

        
        console.log('Onboarding completed (without genres), calling onAuthSuccess');
      }
    } catch (error) {
      console.error('Error saving user profile:', error);
    }
    
    // Complete onboarding and go to main app
    onAuthSuccess();
  };



  const handleOnboardingBack = () => {
    switch (onboardingStep) {
      case 'profile':
        setOnboardingStep('auth');
        break;
      case 'birthdate':
        setOnboardingStep('profile');
        break;
      case 'location':
        setOnboardingStep('birthdate');
        break;
      case 'watched':
        setOnboardingStep('location');
        break;
      case 'watchlist':
        setOnboardingStep('watched');
        break;
    }
  };

  const clearFields = () => {
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
  };

  const handleSwitchMode = () => {
    setIsLogin(!isLogin);
    clearFields();
  };

  // Render onboarding screens
  console.log('Current onboarding step:', onboardingStep);
  
  if (onboardingStep === 'profile') {
    console.log('Rendering ProfileSetupScreen');
    return (
      <ProfileSetupScreen
        onComplete={handleProfileComplete}
        onBack={handleOnboardingBack}
      />
    );
  }

  if (onboardingStep === 'birthdate') {
    return (
      <BirthdateSetupScreen
        onComplete={handleBirthdateComplete}
        onBack={handleOnboardingBack}
      />
    );
  }

  if (onboardingStep === 'location') {
    return (
      <LocationSetupScreen
        onComplete={handleLocationComplete}
        onBack={handleOnboardingBack}
      />
    );
  }

  if (onboardingStep === 'watched') {
    return (
      <WatchedMoviesScreen
        onComplete={handleWatchedComplete}
        onBack={handleOnboardingBack}
      />
    );
  }

  if (onboardingStep === 'watchlist') {
    return (
      <WatchlistScreen
        onComplete={handleWatchlistComplete}
        onBack={handleOnboardingBack}
      />
    );
  }







  // Render auth screen
  return (
    <View style={styles.container}>
      {/* Back Arrow */}
      {onBackToOnboarding && (
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={onBackToOnboarding}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
      )}
      
      <View style={styles.mainContainer}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>
            {isLogin ? 'Login' : 'Sign Up'}
          </Text>
          <Text style={styles.subtitle}>
            {isLogin ? 'Welcome back, we missed you.' : 'Your personal movie library — one tap away.'}
          </Text>
        </View>

        <View style={styles.form}>
          {!isLogin && (
            <View style={styles.section}>
              <View style={styles.nameRow}>
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  placeholder="First Name"
                  placeholderTextColor="#666"
                  value={firstName}
                  onChangeText={setFirstName}
                  autoCapitalize="words"
                  autoCorrect={false}
                />
                
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  placeholder="Last Name"
                  placeholderTextColor="#666"
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                  autoCorrect={false}
                />
              </View>
            </View>
          )}

          {/* Email/Username and Password Section */}
          <View style={styles.section}>
            {isLogin ? (
              // For login, show either email or username field
              <TextInput
                style={styles.input}
                placeholder="Email or Username"
                placeholderTextColor="#666"
                value={email || username}
                onChangeText={(text) => {
                  // Clear both fields and set the appropriate one
                  setEmail('');
                  setUsername('');
                  if (text.includes('@')) {
                    setEmail(text);
                  } else {
                    setUsername(text);
                  }
                }}
                autoCapitalize="none"
                autoCorrect={false}
              />
            ) : (
              // For signup, show email field
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#666"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            )}
            
            <View style={styles.passwordContainer}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                placeholder="Password"
                placeholderTextColor="#666"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity 
                style={styles.eyeIcon}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons 
                  name={showPassword ? "eye-off-outline" : "eye-outline"} 
                  size={20} 
                  color="#666" 
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Remember Me and Forgot Password (Sign In only) */}
          {isLogin && (
            <View style={styles.optionsRow}>
              <View style={styles.rememberMeContainer}>
                <TouchableOpacity 
                  style={styles.checkbox}
                  onPress={() => setRememberMe(!rememberMe)}
                >
                  {rememberMe && <Ionicons name="checkmark" size={16} color="#fff" />}
                </TouchableOpacity>
                <Text style={styles.rememberMeText}>Remember me</Text>
              </View>
              <TouchableOpacity>
                <Text style={styles.forgotPasswordText}>Forgot password?</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Main Action Button */}
          <TouchableOpacity
            style={styles.authButton}
            onPress={handleAuth}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.authButtonText}>
                {isLogin ? 'Login' : 'Sign Up'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Social Login Section */}
          <View style={styles.socialSection}>
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Or {isLogin ? 'Login' : 'Sign Up'} with</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.socialButtonsContainer}>
              <TouchableOpacity style={styles.socialButton}>
                <Ionicons name="logo-facebook" size={20} color="#fff" />
                <Text style={styles.socialButtonText}>Facebook</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton}>
                <Ionicons name="logo-google" size={20} color="#fff" />
                <Text style={styles.socialButtonText}>Google</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton}>
                <Ionicons name="logo-apple" size={20} color="#fff" />
                <Text style={styles.socialButtonText}>Apple</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Switch Mode Button */}
          <TouchableOpacity
            style={styles.switchButton}
            onPress={handleSwitchMode}
          >
            <Text style={styles.switchButtonText}>
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <Text style={styles.switchButtonLink}>
                {isLogin ? "Sign Up" : "Login"}
              </Text>
            </Text>
          </TouchableOpacity>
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
  mainContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'flex-start',
    marginBottom: 32,
    marginTop: 0,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'monospace',
    marginBottom: 16,
    textAlign: 'left',
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    fontFamily: 'monospace',
    lineHeight: 24,
    textAlign: 'left',
  },
  form: {
    width: '100%',
  },
  section: {
    marginBottom: 24,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 12,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 18,
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    borderWidth: 1,
    borderColor: '#333',
  },
  passwordInput: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  nameInput: {
    marginTop: 12,
  },
  halfInput: {
    flex: 1,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: '#333',
    marginTop: 12,
  },
  eyeIcon: {
    padding: 4,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#666',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  rememberMeText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  forgotPasswordText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  authButton: {
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    backgroundColor: '#fff',
  },
  authButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  socialSection: {
    marginTop: 40,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 32,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#333',
  },
  dividerText: {
    color: '#666',
    fontSize: 14,
    fontFamily: 'monospace',
    marginHorizontal: 20,
  },
  socialButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  socialButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  socialButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  switchButton: {
    alignItems: 'center',
    marginTop: 40,
    paddingVertical: 8,
  },
  switchButtonText: {
    color: '#999',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  switchButtonLink: {
    color: '#fff',
    fontWeight: 'bold',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 1,
    padding: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#ccc',
    fontFamily: 'monospace',
  },
  helperText: {
    marginTop: 8,
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
}); 