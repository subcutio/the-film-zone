import React, { createContext, useContext, useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { auth, db } from '../config/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, setDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

export type Review = {
  id: string;
  movieId: string;
  movieTitle: string;
  moviePoster: string;
  text: string; // Keep as 'text' for compatibility with LibraryScreen
  userId: string;
  createdAt: string;
  rating?: 'loved' | 'liked' | 'disliked';
  movieYear?: string;
  movieDirector?: string;
  movieRuntime?: string;
  movieGenre?: string;
  watchDate?: string;
  watchedWith?: string;
  taggedFriend?: string;
};

type ReviewsContextType = {
  reviews: Review[];
  loading: boolean;
  addReview: (review: Omit<Review, 'id' | 'createdAt'>) => Promise<void>;
  removeReview: (reviewId: string) => Promise<void>;
  updateReview: (reviewId: string, updates: Partial<Review>) => Promise<void>;
};

const ReviewsContext = createContext<ReviewsContextType | undefined>(undefined);

export const ReviewsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

    // Load user's reviews from Firebase (same document as watched/saved movies)
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        const unsubscribeReviews = onSnapshot(userRef, (doc) => {
          if (doc.exists()) {
            const data = doc.data();
            console.log('ReviewsContext - Loading reviews from user document:', data.reviews);
            console.log('ReviewsContext - Reviews length from user document:', data.reviews?.length || 0);
            
            // Ensure we always set an array, even if Firebase returns null
            const reviewsArray = Array.isArray(data.reviews) ? data.reviews : [];
            console.log('ReviewsContext - Setting reviews array:', reviewsArray);
            
            // Normalize reviews to ensure they have 'text' field (for ReviewsContext compatibility)
            const normalizedReviews = reviewsArray.map(review => ({
              ...review,
              text: review.text || review.reviewText || '', // Use text if available, fallback to reviewText
            }));
            
            console.log('ReviewsContext - Normalized reviews:', normalizedReviews);
            setReviews(normalizedReviews);
            
            // Debug alert to confirm reviews are loaded
            if (reviewsArray.length > 0) {
              console.log('ReviewsContext - Loaded reviews:', reviewsArray.map(r => ({ title: r.movieTitle, text: r.text })));
              // Remove this debug alert that was causing the popup
              // Alert.alert('Success', 'Review loaded');
            }
          } else {
            setReviews([]);
          }
          setLoading(false);
        }, (error) => {
          console.error('Error fetching reviews from user document:', error);
          setLoading(false);
        });

        return () => unsubscribeReviews();
      } else {
        setReviews([]);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Helper function to sanitize review data for Firebase
  const sanitizeReviewData = (data: any) => {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, value === undefined ? null : value])
    );
  };

  const addReview = async (reviewData: Omit<Review, 'id' | 'createdAt'>) => {
    const user = auth.currentUser;
    if (!user) {
      console.error('No user logged in');
      return;
    }

    try {
      const newReview: Review = {
        ...reviewData,
        id: `${reviewData.movieId}-review-${Date.now()}`,
        createdAt: new Date().toISOString(),
        userId: user.uid,
      };

      console.log('ReviewsContext - Adding review:', newReview);

      // Add to local state immediately
      setReviews(prevReviews => [newReview, ...prevReviews]);

      // Sanitize and save to Firebase (same document as watched/saved movies)
      // Convert 'text' field to 'reviewText' for compatibility with LibraryContext
      const sanitizedData = sanitizeReviewData({
        ...reviewData,
        reviewText: reviewData.text, // Add reviewText field for LibraryContext compatibility
        createdAt: new Date().toISOString(),
        userId: user.uid,
      });

      console.log('ReviewsContext - Sanitized data for Firebase:', sanitizedData);

      // Save to the same user document as watched/saved movies
      const userRef = doc(db, 'users', user.uid);
      
      // Get current reviews and add the new one
      const currentReviews = reviews || [];
      const updatedReviews = [sanitizedData, ...currentReviews];
      
      await setDoc(userRef, {
        reviews: updatedReviews
      }, { merge: true });

      console.log('ReviewsContext - Review saved to user document successfully');


    } catch (error) {
      console.error('Error adding review:', error);
      // Remove from local state if Firebase save failed
      setReviews(prevReviews => prevReviews.filter(r => r.id !== `${reviewData.movieId}-review-${Date.now()}`));
      throw error;
    }
  };

  const removeReview = async (reviewId: string) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      // Remove from local state immediately
      const reviewToRemove = reviews.find(r => r.id === reviewId);
      if (!reviewToRemove) return;

      setReviews(prevReviews => prevReviews.filter(r => r.id !== reviewId));

      // Remove from Firebase (same document as watched/saved movies)
      const userRef = doc(db, 'users', user.uid);
      
      // Get current reviews and remove the specified one
      const currentReviews = reviews || [];
      const updatedReviews = currentReviews.filter(r => r.id !== reviewId);
      
      await setDoc(userRef, {
        reviews: updatedReviews
      }, { merge: true });

      console.log('ReviewsContext - Review removed from user document successfully');
    } catch (error) {
      console.error('Error removing review:', error);
      // Add back to local state if Firebase remove failed
      if (reviewToRemove) {
        setReviews(prevReviews => [...prevReviews, reviewToRemove]);
      }
      throw error;
    }
  };

  const updateReview = async (reviewId: string, updates: Partial<Review>) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      // Update local state immediately
      setReviews(prevReviews => 
        prevReviews.map(review => 
          review.id === reviewId 
            ? { ...review, ...updates }
            : review
        )
      );

      // Sanitize and update in Firebase (same document as watched/saved movies)
      const sanitizedUpdates = sanitizeReviewData(updates);
      
      // Update the specific review in the array
      const updatedReviews = reviews.map(review => 
        review.id === reviewId 
          ? { ...review, ...sanitizedUpdates }
          : review
      );
      
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        reviews: updatedReviews
      }, { merge: true });

      console.log('ReviewsContext - Review updated in user document successfully');
    } catch (error) {
      console.error('Error updating review:', error);
      throw error;
    }
  };

  return (
    <ReviewsContext.Provider value={{
      reviews,
      loading,
      addReview,
      removeReview,
      updateReview,
    }}>
      {children}
    </ReviewsContext.Provider>
  );
};

export const useReviews = () => {
  const context = useContext(ReviewsContext);
  if (context === undefined) {
    throw new Error('useReviews must be used within a ReviewsProvider');
  }
  return context;
};
