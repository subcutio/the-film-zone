import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Movie, UserActivity } from '../types';

// User data structure
interface UserData {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  bio?: string;
  location?: string;
  website?: string;
  twitter?: string;
  instagram?: string;
  profilePicture?: string;
  joinDate: string;
  watchedMovies: Movie[];
  savedMovies: Movie[];

  activities: UserActivity[];
}

// Database service class
export class DatabaseService {
  // Save user profile data
  static async saveUserProfile(uid: string, userData: Partial<UserData>) {
    try {
      const userRef = doc(db, 'users', uid);
      await setDoc(userRef, userData, { merge: true });
      console.log('User profile saved successfully');
    } catch (error) {
      console.error('Error saving user profile:', error);
      throw error;
    }
  }

  // Get user profile data
  static async getUserProfile(uid: string): Promise<UserData | null> {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        return userSnap.data() as UserData;
      } else {
        console.log('No user document found');
        return null;
      }
    } catch (error) {
      console.error('Error getting user profile:', error);
      throw error;
    }
  }

  // Save movie library
  static async saveMovieLibrary(uid: string, libraryType: 'watched' | 'saved', movies: Movie[]) {
    try {
      const userRef = doc(db, 'users', uid);
      const field = libraryType === 'watched' ? 'watchedMovies' : 'savedMovies';
      await updateDoc(userRef, { [field]: movies });
      console.log(`${libraryType} movies saved successfully`);
    } catch (error) {
      console.error(`Error saving ${libraryType} movies:`, error);
      throw error;
    }
  }

  // Save user activity
  static async saveUserActivity(uid: string, activity: UserActivity) {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const userData = userSnap.data() as UserData;
        const activities = userData.activities || [];
        activities.unshift(activity); // Add to beginning
        activities.splice(50); // Keep only last 50 activities
        
        await updateDoc(userRef, { activities });
        console.log('User activity saved successfully');
      }
    } catch (error) {
      console.error('Error saving user activity:', error);
      throw error;
    }
  }



  // Listen to real-time updates for a user
  static subscribeToUserUpdates(uid: string, callback: (userData: UserData | null) => void) {
    const userRef = doc(db, 'users', uid);
    return onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        callback(doc.data() as UserData);
      } else {
        callback(null);
      }
    });
  }
} 