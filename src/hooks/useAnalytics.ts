import React, { useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import AnalyticsService from '../services/analyticsService';

// Hook for tracking screen views automatically
export const useScreenTracking = (screenName: string) => {
  useFocusEffect(
    React.useCallback(() => {
      // Track when screen comes into focus
      AnalyticsService.trackScreen(screenName);
    }, [screenName])
  );
};

// Hook for tracking user engagement (time spent on screen)
export const useEngagementTracking = (screenName: string) => {
  useEffect(() => {
    const startTime = Date.now();
    
    return () => {
      const timeSpent = Math.round((Date.now() - startTime) / 1000);
      if (timeSpent > 0) {
        AnalyticsService.trackUserEngagement(screenName, timeSpent);
      }
    };
  }, [screenName]);
};

// Hook for tracking movie interactions
export const useMovieTracking = () => {
  const trackMovieView = (movieId: string, movieTitle: string, genre: string) => {
    AnalyticsService.trackMovieView(movieId, movieTitle, genre);
  };

  const trackMovieSave = (movieId: string, movieTitle: string, priority: string) => {
    AnalyticsService.trackMovieSave(movieId, movieTitle, priority);
  };

  const trackMovieWatch = (movieId: string, movieTitle: string, rating: string) => {
    AnalyticsService.trackMovieWatch(movieId, movieTitle, rating);
  };

  const trackTrailerView = (movieId: string, movieTitle: string) => {
    AnalyticsService.trackTrailerView(movieId, movieTitle);
  };

  return {
    trackMovieView,
    trackMovieSave,
    trackMovieWatch,
    trackTrailerView,
  };
};

// Hook for tracking genre and streaming browsing
export const useBrowseTracking = () => {
  const trackGenreBrowse = (genreName: string) => {
    AnalyticsService.trackGenreBrowse(genreName);
  };

  const trackStreamingBrowse = (serviceName: string) => {
    AnalyticsService.trackStreamingBrowse(serviceName);
  };

  return {
    trackGenreBrowse,
    trackStreamingBrowse,
  };
};

// Hook for tracking recommendations
export const useRecommendationTracking = () => {
  const trackRecommendationUse = (mood: string, runtime: string, streaming: string) => {
    AnalyticsService.trackRecommendationUse(mood, runtime, streaming);
  };

  return {
    trackRecommendationUse,
  };
};

// Hook for tracking sharing
export const useShareTracking = () => {
  const trackShare = (movieId: string, movieTitle: string, shareMethod: string) => {
    AnalyticsService.trackShare(movieId, movieTitle, shareMethod);
  };

  return {
    trackShare,
  };
};

export default {
  useScreenTracking,
  useEngagementTracking,
  useMovieTracking,
  useBrowseTracking,
  useRecommendationTracking,
  useShareTracking,
};
