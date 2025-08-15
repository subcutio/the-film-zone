// Use any type for UserProfile since the interface isn't exported
type UserProfile = any;
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export interface UserIdentifier {
  uid: string;
  username: string;
  displayName: string;
}

/**
 * Utility functions to help distinguish between current user and other users
 */

/**
 * Normalizes user data to ensure consistent ID field usage
 * Always uses 'uid' as the primary identifier
 */
export const normalizeUser = (user: any): UserIdentifier | null => {
  if (!user) return null;
  
  return {
    uid: user.uid || user.id || '',
    username: user.username || '',
    displayName: user.displayName || user.firstName + ' ' + user.lastName || ''
  };
};

/**
 * Checks if two users are the same person
 * Compares by uid first, then username as fallback
 */
export const isSameUser = (user1: any, user2: any): boolean => {
  if (!user1 || !user2) return false;
  
  const normalized1 = normalizeUser(user1);
  const normalized2 = normalizeUser(user2);
  
  if (!normalized1 || !normalized2) return false;
  
  // Primary comparison by uid
  if (normalized1.uid && normalized2.uid && normalized1.uid === normalized2.uid) {
    return true;
  }
  
  // Fallback comparison by username
  if (normalized1.username && normalized2.username && normalized1.username === normalized2.username) {
    return true;
  }
  
  return false;
};

/**
 * Determines if we're viewing the current user's profile
 */
export const isViewingOwnProfile = (selectedUser: any, currentUser: UserProfile | null): boolean => {
  // If no selectedUser is provided, we're viewing our own profile
  if (!selectedUser) return true;
  
  // If no currentUser, we can't determine if it's our own profile
  if (!currentUser) return false;
  
  return isSameUser(selectedUser, currentUser);
};

/**
 * Gets the appropriate user data to display
 * Returns selectedUser if viewing another user, otherwise currentUser
 */
export const getDisplayUser = (selectedUser: any, currentUser: UserProfile | null): UserProfile | null => {
  if (!selectedUser) return currentUser;
  
  if (isViewingOwnProfile(selectedUser, currentUser)) {
    return currentUser;
  }
  
  return selectedUser;
};

/**
 * Gets the user ID for database operations
 * Always returns the uid field, with fallback to id
 */
export const getUserDatabaseId = (user: any): string | null => {
  if (!user) return null;
  return user.uid || user.id || null;
};

/**
 * Fetches complete user data from Firestore
 * Use this when you need full user profile data (including social links, bio, etc.)
 */
export const fetchCompleteUserData = async (userId: string): Promise<any | null> => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      return {
        uid: userId,
        ...userData
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching complete user data:', error);
    return null;
  }
};

/**
 * Creates a debug log for user identification issues
 */
export const logUserIdentification = (context: string, selectedUser: any, currentUser: UserProfile | null) => {
  console.log(`🔍 ${context} - User Identification Debug:`);
  console.log('  Selected User:', {
    uid: selectedUser?.uid,
    id: selectedUser?.id,
    username: selectedUser?.username,
    displayName: selectedUser?.displayName
  });
  console.log('  Current User:', {
    uid: currentUser?.uid,
    username: currentUser?.username,
    displayName: currentUser?.displayName
  });
  console.log('  Is Viewing Own Profile:', isViewingOwnProfile(selectedUser, currentUser));
  console.log('  Display User:', getDisplayUser(selectedUser, currentUser)?.username);
};
