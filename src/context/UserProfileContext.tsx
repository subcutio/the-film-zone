import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { auth, db } from '../config/firebase';
import { doc, getDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

interface UserProfile {
  uid?: string;
  username: string;
  displayName: string;
  firstName: string;
  lastName: string;
  bio: string;
  location: string;
  dateOfBirth: string;
  followers: number;
  following: number;
  joinDate: string;
  verified: boolean;
  instagram?: string;
  twitter?: string;
  email: string;
  profilePicture?: string;
  watchedMovies: any[];
  savedMovies: any[];
  reviews: any[];
  activities: any[];
  followedUsers: string[];
  followers: string[];
}

interface UserProfileContextType {
  userProfile: UserProfile | null;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  loading: boolean;
}

const UserProfileContext = createContext<UserProfileContextType | undefined>(undefined);

interface UserProfileProviderProps {
  children: ReactNode;
}

export const UserProfileProvider: React.FC<UserProfileProviderProps> = ({ children }) => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is signed in, fetch their profile from Firestore
        const userRef = doc(db, 'users', user.uid);
        const unsubscribeProfile = onSnapshot(userRef, (doc) => {
          if (doc.exists()) {
            const data = doc.data();
            console.log('UserProfileContext - Raw Firebase data:', data);
            console.log('UserProfileContext - watchedMovies from Firebase:', data.watchedMovies);
            console.log('UserProfileContext - watchedMovies length:', data.watchedMovies?.length || 0);
            setUserProfile({
              uid: user.uid,
              username: data.username || '',
              displayName: data.displayName || `${data.firstName || ''} ${data.lastName || ''}`.trim(),
              firstName: data.firstName || '',
              lastName: data.lastName || '',
              bio: data.bio || '',
              location: data.location || '',
              dateOfBirth: data.dateOfBirth || '',
              followers: data.followersCount || 0,
              following: data.followingCount || 0,
              joinDate: data.joinDate ? new Date(data.joinDate).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long' 
              }) : 'January 2024',
              verified: data.verified || false,
              instagram: data.instagram || '',
              twitter: data.twitter || '',
              email: data.email || user.email || '',
              profilePicture: data.profilePicture || '',
              watchedMovies: data.watchedMovies || [],
              savedMovies: data.savedMovies || [],
              reviews: data.reviews || [],
              activities: data.activities || [],
              followedUsers: data.followedUsers || [],
              followers: data.followers || [],
            });
            
            console.log('UserProfileContext - Set userProfile with watchedMovies:', data.watchedMovies || []);
            console.log('UserProfileContext - watchedMovies count in profile:', (data.watchedMovies || []).length);
          } else {
            // No profile found, create default
            setUserProfile({
              uid: user.uid,
              username: user.email?.split('@')[0] || '',
              displayName: user.displayName || '',
              firstName: '',
              lastName: '',
              bio: '',
              location: '',
              dateOfBirth: '',
              followers: 0,
              following: 0,
              joinDate: new Date().toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long' 
              }),
              verified: false,
              instagram: '',
              twitter: '',
              email: user.email || '',
              profilePicture: '',
              watchedMovies: [],
              savedMovies: [],
              reviews: [],
              activities: [],
              followedUsers: [],
              followers: [],
            });
          }
          setLoading(false);
        }, (error) => {
          console.error('Error fetching user profile:', error);
          setLoading(false);
        });

        return () => unsubscribeProfile();
      } else {
        // User is signed out
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!userProfile?.uid) return;

    try {
      const userRef = doc(db, 'users', userProfile.uid);
      await updateDoc(userRef, updates);
      
      // Update local state
      setUserProfile(prev => prev ? { ...prev, ...updates } : null);
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  };

  return (
    <UserProfileContext.Provider value={{
      userProfile,
      updateUserProfile,
      loading,
    }}>
      {children}
    </UserProfileContext.Provider>
  );
};

export const useUserProfile = (): UserProfileContextType => {
  const context = useContext(UserProfileContext);
  if (context === undefined) {
    throw new Error('useUserProfile must be used within a UserProfileProvider');
  }
  return context;
}; 