import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { auth, db } from '../config/firebase';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

interface ProfileContextType {
  profilePictureUri: string | undefined;
  setProfilePictureUri: (uri: string) => Promise<void>;
  clearProfilePicture: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

interface ProfileProviderProps {
  children: ReactNode;
}

export const ProfileProvider: React.FC<ProfileProviderProps> = ({ children }) => {
  const [profilePictureUri, setProfilePictureUriState] = useState<string | undefined>(undefined);

  // Load profile picture from Firestore on app start
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        const unsubscribeProfile = onSnapshot(userRef, (doc) => {
          if (doc.exists()) {
            const data = doc.data();
            const firestoreProfilePicture = data.profilePicture || '';
            console.log('ProfileContext Debug - Loading profile picture from Firestore:', firestoreProfilePicture);
            setProfilePictureUriState(firestoreProfilePicture);
          }
        }, (error) => {
          console.error('Error fetching profile picture:', error);
        });

        return () => unsubscribeProfile();
      } else {
        setProfilePictureUriState(undefined);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const setProfilePictureUri = async (uri: string) => {
    console.log('ProfileContext Debug - Setting profile picture URI:', uri);
    setProfilePictureUriState(uri);
    
    // Also save to Firestore immediately
    try {
      const user = auth.currentUser;
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, { profilePicture: uri });
        console.log('ProfileContext Debug - Saved profile picture to Firestore');
      }
    } catch (error) {
      console.error('Error saving profile picture to Firestore:', error);
    }
  };

  const clearProfilePicture = async () => {
    console.log('ProfileContext Debug - Clearing profile picture');
    setProfilePictureUriState(undefined);
    
    // Also clear from Firestore
    try {
      const user = auth.currentUser;
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, { profilePicture: '' });
        console.log('ProfileContext Debug - Cleared profile picture from Firestore');
      }
    } catch (error) {
      console.error('Error clearing profile picture from Firestore:', error);
    }
  };

  return (
    <ProfileContext.Provider value={{
      profilePictureUri,
      setProfilePictureUri,
      clearProfilePicture,
    }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = (): ProfileContextType => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
}; 