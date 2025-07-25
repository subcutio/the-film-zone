import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainScreen } from './src/screens/MainScreen';
import { TrendingMoviesScreen } from './src/screens/TrendingMoviesScreen';
import ReviewsScreen from './src/screens/ReviewsScreen';
import { ShareRecommendationScreen } from './src/screens/ShareRecommendationScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { LibraryProvider } from './src/context/LibraryContext';

type RootStackParamList = {
  Main: undefined;
  TrendingMovies: undefined;
  Reviews: {
    movieId: string;
    movieTitle: string;
    totalReviews: number;
  };
  ShareRecommendation: {
    movieTitle: string;
    moviePoster?: string;
    recommendationCount?: number;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList & { Settings: undefined }>();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <LibraryProvider>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Main" component={MainScreen} />
            <Stack.Screen name="TrendingMovies" component={TrendingMoviesScreen} />
            <Stack.Screen name="Reviews" component={ReviewsScreen} />
            <Stack.Screen name="ShareRecommendation" component={ShareRecommendationScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </LibraryProvider>
    </GestureHandlerRootView>
  );
}
