import { doc, setDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

// Analytics Service for tracking user behavior using Firebase Firestore
export class AnalyticsService {
  
  // Track screen views
  static async trackScreen(screenName: string, screenClass?: string) {
    try {
      await addDoc(collection(db, 'analytics_screens'), {
        screen_name: screenName,
        screen_class: screenClass || screenName,
        timestamp: serverTimestamp(),
        event_type: 'screen_view'
      });
      console.log(`Analytics: Screen view tracked - ${screenName}`);
    } catch (error) {
      console.error('Analytics: Error tracking screen view:', error);
    }
  }

  // Track movie interactions
  static async trackMovieView(movieId: string, movieTitle: string, genre: string) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'movie_view',
        movie_id: movieId,
        movie_title: movieTitle,
        genre: genre,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Movie view tracked - ${movieTitle}`);
    } catch (error) {
      console.error('Analytics: Error tracking movie view:', error);
    }
  }

  // Track movie save action
  static async trackMovieSave(movieId: string, movieTitle: string, priority: string) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'movie_save',
        movie_id: movieId,
        movie_title: movieTitle,
        priority: priority,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Movie save tracked - ${movieTitle}`);
    } catch (error) {
      console.error('Analytics: Error tracking movie save:', error);
    }
  }

  // Track movie watch action
  static async trackMovieWatch(movieId: string, movieTitle: string, rating: string) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'movie_watch',
        movie_id: movieId,
        movie_title: movieTitle,
        rating: rating,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Movie watch tracked - ${movieTitle}`);
    } catch (error) {
      console.error('Analytics: Error tracking movie watch:', error);
    }
  }

  // Track trailer views
  static async trackTrailerView(movieId: string, movieTitle: string) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'trailer_view',
        movie_id: movieId,
        movie_title: movieTitle,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Trailer view tracked - ${movieTitle}`);
    } catch (error) {
      console.error('Analytics: Error tracking trailer view:', error);
    }
  }

  // Track genre browsing
  static async trackGenreBrowse(genreName: string) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'genre_browse',
        genre_name: genreName,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Genre browse tracked - ${genreName}`);
    } catch (error) {
      console.error('Analytics: Error tracking genre browse:', error);
    }
  }

  // Track streaming service browsing
  static async trackStreamingBrowse(serviceName: string) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'streaming_browse',
        service_name: serviceName,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Streaming browse tracked - ${serviceName}`);
    } catch (error) {
      console.error('Analytics: Error tracking streaming browse:', error);
    }
  }

  // Track recommendation usage
  static async trackRecommendationUse(mood: string, runtime: string, streaming: string) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'recommendation_use',
        mood: mood,
        runtime: runtime,
        streaming: streaming,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Recommendation use tracked - ${mood}, ${runtime}, ${streaming}`);
    } catch (error) {
      console.error('Analytics: Error tracking recommendation use:', error);
    }
  }

  // Track user engagement (time spent)
  static async trackUserEngagement(screenName: string, timeSpent: number) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'user_engagement',
        screen_name: screenName,
        time_spent_seconds: timeSpent,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: User engagement tracked - ${screenName}, ${timeSpent}s`);
    } catch (error) {
      console.error('Analytics: Error tracking user engagement:', error);
    }
  }

  // Track search usage
  static async trackSearch(query: string, resultsCount: number) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'search_use',
        search_query: query,
        results_count: resultsCount,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Search tracked - "${query}", ${resultsCount} results`);
    } catch (error) {
      console.error('Analytics: Error tracking search:', error);
    }
  }

  // Track sharing actions
  static async trackShare(movieId: string, movieTitle: string, shareMethod: string) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'movie_share',
        movie_id: movieId,
        movie_title: movieTitle,
        share_method: shareMethod,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Share tracked - ${movieTitle} via ${shareMethod}`);
    } catch (error) {
      console.error('Analytics: Error tracking share:', error);
    }
  }

  // Track app performance
  static async trackPerformance(action: string, duration: number) {
    try {
      await addDoc(collection(db, 'analytics_events'), {
        event_type: 'performance',
        action: action,
        duration_ms: duration,
        timestamp: serverTimestamp()
      });
      console.log(`Analytics: Performance tracked - ${action}, ${duration}ms`);
    } catch (error) {
      console.error('Analytics: Error tracking performance:', error);
    }
  }

  // Get analytics summary for dashboard
  static async getAnalyticsSummary() {
    try {
      // This would require more complex queries, but for now we'll just return success
      console.log('Analytics: Summary requested');
      return { success: true, message: 'Analytics data available in Firebase' };
    } catch (error) {
      console.error('Analytics: Error getting summary:', error);
      return { success: false, error: error.message };
    }
  }
}

export default AnalyticsService;
