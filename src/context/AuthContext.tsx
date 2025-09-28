import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  hasCompletedOnboarding: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);



  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      
      if (user) {
        // Check if user has completed onboarding by looking for required fields
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            console.log('AuthContext Debug - User data found, username:', userData.username);
            // Check if user has completed onboarding
            // Onboarding is complete when user has username, birthdate, and location
            const hasUsername = userData.username && userData.username.length > 0;
            const hasBirthdate = userData.dateOfBirth && userData.dateOfBirth.length > 0;
            const hasLocation = userData.location && userData.location.length > 0;
            const isComplete = hasUsername && hasBirthdate && hasLocation;
            console.log('AuthContext Debug - Has completed onboarding:', isComplete);
            
            setHasCompletedOnboarding(isComplete);
          } else {
            // New user, hasn't completed onboarding
            console.log('AuthContext Debug - New user, no Firestore data yet');
            setHasCompletedOnboarding(false);
          }
        } catch (error) {
          console.error('AuthContext Debug - Error checking onboarding status:', error.message);
          // Set to false on error to allow user to complete onboarding
          setHasCompletedOnboarding(false);
        }
      } else {
        console.log('No user - setting hasCompletedOnboarding to false');
        setHasCompletedOnboarding(false);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Listen for changes to the user's onboarding status
  useEffect(() => {
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        const userData = doc.data();
        console.log('AuthContext Debug - User data from snapshot, username:', userData.username);
        // Check if user has completed onboarding
        // Onboarding is complete when user has username, birthdate, and location
        const hasUsername = userData.username && userData.username.length > 0;
        const hasBirthdate = userData.dateOfBirth && userData.dateOfBirth.length > 0;
        const hasLocation = userData.location && userData.location.length > 0;
        const isComplete = hasUsername && hasBirthdate && hasLocation;
        
        setHasCompletedOnboarding(isComplete);
        

      } else {
        console.log('AuthContext Debug - User document does not exist');
        setHasCompletedOnboarding(false);
      }
    }, (error) => {
      console.error('AuthContext Debug - Error listening to user document:', error.message);
      // Don't set hasCompletedOnboarding to false on error, keep current state
    });

    return unsubscribe;
  }, [user]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      console.log('User signed out successfully');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const value = {
    user,
    loading,
    hasCompletedOnboarding,
    signOut: handleSignOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 