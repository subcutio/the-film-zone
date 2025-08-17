import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainScreen } from './src/screens/MainScreen';
import { TrendingMoviesScreen } from './src/screens/TrendingMoviesScreen';
import CommentsScreen from './src/screens/CommentsScreen';
import { ShareRecommendationScreen } from './src/screens/ShareRecommendationScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ContactUsScreen } from './src/screens/ContactUsScreen';
import { TermsScreen } from './src/screens/TermsScreen';
import { DataManagementScreen } from './src/screens/DataManagementScreen';

import ProfileLibraryScreen from './src/screens/ProfileLibraryScreen';
import { EditProfileScreen } from './src/screens/EditProfileScreen';
import UserDeletionScreen from './src/screens/UserDeletionScreen';
import MyReviewsScreen from './src/screens/MyReviewsScreen';
import AuthScreen from './src/screens/AuthScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';

import { LibraryProvider } from './src/context/LibraryContext';
import { ProfileProvider } from './src/context/ProfileContext';
import { UserProfileProvider } from './src/context/UserProfileContext';
import { FollowProvider } from './src/context/FollowContext';
import { UsersProvider } from './src/context/UsersContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ReviewsProvider } from './src/context/ReviewsContext';

import { ActivityIndicator, View, StyleSheet } from 'react-native';

type RootStackParamList = {
  Onboarding: undefined;
  Auth: { mode?: 'signin' | 'signup' };
  Main: undefined;
  TrendingMovies: undefined;
  Comments: {
    movieId: string;
    movieTitle: string;
    totalReviews: number;
  };
  ShareRecommendation: {
    movieTitle: string;
    moviePoster?: string;
    recommendationCount?: number;
  };
  ProfileLibrary: {
    initialTab: string;
  };
  EditProfile: undefined;
  ContactUs: undefined;
  Terms: undefined;
  DataManagement: undefined;
  UserDeletion: undefined;
  MyReviews: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList & { Settings: undefined }>();

// Wrapper component for OnboardingScreen
function OnboardingScreenWrapper({ navigation }: any) {
  const handleCreateAccount = () => {
    navigation.navigate('Auth', { mode: 'signup' });
  };

  const handleLogIn = () => {
    navigation.navigate('Auth', { mode: 'signin' });
  };

  const handleSkip = () => {
    navigation.navigate('Auth', { mode: 'signup' });
  };

  return (
    <OnboardingScreen
      onCreateAccount={handleCreateAccount}
      onLogIn={handleLogIn}
    />
  );
}

// Wrapper component for AuthScreen
function AuthScreenWrapper({ navigation, route }: any) {
  const handleAuthSuccess = () => {
    // This will be called when authentication succeeds
    // The AuthContext will automatically update the user state
    console.log('Authentication successful');
  };

  const handleBackToOnboarding = () => {
    navigation.navigate('Onboarding');
  };

  return (
    <AuthScreen 
      onAuthSuccess={handleAuthSuccess} 
      onBackToOnboarding={handleBackToOnboarding}
      initialMode={route.params?.mode}
    />
  );
}

function AppContent() {
  const { user, loading, hasCompletedOnboarding } = useAuth();

  console.log('App.tsx Debug - App state:', { 
    user: !!user, 
    userId: user?.uid,
    loading, 
    hasCompletedOnboarding 
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user && hasCompletedOnboarding ? (
          // User is authenticated and has completed onboarding - show main app
          <>
            <Stack.Screen name="Main" component={MainScreen} />
            <Stack.Screen name="TrendingMovies" component={TrendingMoviesScreen} />
            <Stack.Screen name="Comments" component={CommentsScreen} />
            <Stack.Screen name="ShareRecommendation" component={ShareRecommendationScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="ContactUs" component={ContactUsScreen} />
            <Stack.Screen name="Terms" component={TermsScreen} />
            <Stack.Screen name="DataManagement" component={DataManagementScreen} />

            <Stack.Screen name="ProfileLibrary" component={ProfileLibraryScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="UserDeletion" component={UserDeletionScreen} />
            <Stack.Screen name="MyReviews" component={MyReviewsScreen} />
          </>
        ) : (
          // User is not authenticated OR hasn't completed onboarding - show onboarding/auth
          <>
            <Stack.Screen name="Onboarding" component={OnboardingScreenWrapper} />
            <Stack.Screen name="Auth" component={AuthScreenWrapper} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <AuthProvider>
        <UserProfileProvider>
          <ProfileProvider>
            <LibraryProvider>
              <ReviewsProvider>
                <FollowProvider>
                  <UsersProvider>
                    <AppContent />
                  </UsersProvider>
                </FollowProvider>
              </ReviewsProvider>
            </LibraryProvider>
          </ProfileProvider>
        </UserProfileProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
});
