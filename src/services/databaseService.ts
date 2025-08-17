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
  followersCount: number;
  followingCount: number;
  watchedMovies: Movie[];
  savedMovies: Movie[];
  reviews: any[];
  activities: UserActivity[];
  followedUsers: string[];
  followers: string[];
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

  // Save follow relationship
  static async saveFollowRelationship(followerUid: string, followedUid: string, isFollowing: boolean) {
    try {
      const followerRef = doc(db, 'users', followerUid);
      const followedRef = doc(db, 'users', followedUid);
      
      // Update follower's following list
      const followerSnap = await getDoc(followerRef);
      if (followerSnap.exists()) {
        const followerData = followerSnap.data() as UserData;
        let followedUsers = followerData.followedUsers || [];
        
        if (isFollowing) {
          if (!followedUsers.includes(followedUid)) {
            followedUsers.push(followedUid);
          }
        } else {
          followedUsers = followedUsers.filter(uid => uid !== followedUid);
        }
        
        await updateDoc(followerRef, { 
          followedUsers,
          followingCount: followedUsers.length
        });
      }
      
      // Update followed user's followers list
      const followedSnap = await getDoc(followedRef);
      if (followedSnap.exists()) {
        const followedData = followedSnap.data() as UserData;
        let followers = followedData.followers || [];
        
        if (isFollowing) {
          if (!followers.includes(followerUid)) {
            followers.push(followerUid);
          }
        } else {
          followers = followers.filter(uid => uid !== followerUid);
        }
        
        await updateDoc(followedRef, { 
          followers,
          followersCount: followers.length
        });
      }
      
      console.log('Follow relationship updated successfully');
    } catch (error) {
      console.error('Error updating follow relationship:', error);
      throw error;
    }
  }

  // Get user's social feed (activities from followed users)
  static async getSocialFeed(uid: string): Promise<UserActivity[]> {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      
      if (!userSnap.exists()) {
        return [];
      }
      
      const userData = userSnap.data() as UserData;
      const followedUsers = userData.followedUsers || [];
      
      // Get activities from followed users
      const activities: UserActivity[] = [];
      
      // Add current user's activities
      if (userData.activities) {
        activities.push(...userData.activities);
      }
      
      // Add followed users' activities
      for (const followedUid of followedUsers) {
        const followedRef = doc(db, 'users', followedUid);
        const followedSnap = await getDoc(followedRef);
        
        if (followedSnap.exists()) {
          const followedData = followedSnap.data() as UserData;
          if (followedData.activities) {
            activities.push(...followedData.activities);
          }
        }
      }
      
      // Sort by timestamp (newest first)
      activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      return activities;
    } catch (error) {
      console.error('Error getting social feed:', error);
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