import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../config/firebase';
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useUserProfile } from './UserProfileContext';

interface FollowContextType {
  // Follow state
  followedUsers: Set<string>;
  followers: Set<string>;
  
  // Follow counts
  followingCount: number;
  followersCount: number;
  
  // Other users' follower counts (for display on their profiles)
  otherUsersFollowers: { [userId: string]: number };
  
  // Follow actions
  followUser: (userId: string, username: string) => Promise<void>;
  unfollowUser: (userId: string, username: string) => Promise<void>;
  isFollowing: (userId: string) => boolean;
  isFollowedBy: (userId: string) => boolean;
  
  // Update counts
  updateFollowingCount: (count: number) => void;
  updateFollowersCount: (count: number) => void;
  getOtherUserFollowersCount: (userId: string) => number;
}

const FollowContext = createContext<FollowContextType | undefined>(undefined);

export const useFollow = () => {
  const context = useContext(FollowContext);
  if (!context) {
    throw new Error('useFollow must be used within a FollowProvider');
  }
  return context;
};

interface FollowProviderProps {
  children: React.ReactNode;
}

export const FollowProvider: React.FC<FollowProviderProps> = ({ children }) => {
  const { userProfile } = useUserProfile();
  const [followedUsers, setFollowedUsers] = useState<Set<string>>(new Set());
  const [followers, setFollowers] = useState<Set<string>>(new Set());
  const [followingCount, setFollowingCount] = useState(0);
  const [followersCount, setFollowersCount] = useState(0);
  const [otherUsersFollowers, setOtherUsersFollowers] = useState<{ [userId: string]: number }>({});
  const [loading, setLoading] = useState(true);

  // Load user's follow data from Firebase
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user && userProfile) {
        const userRef = doc(db, 'users', user.uid);
        const unsubscribeFollow = onSnapshot(userRef, (doc) => {
          if (doc.exists()) {
            const data = doc.data();
            
            // Load followed users
            const followedUsersArray = data.followedUsers || [];
            setFollowedUsers(new Set(followedUsersArray));
            setFollowingCount(followedUsersArray.length);
            
            // Load followers
            const followersArray = data.followers || [];
            setFollowers(new Set(followersArray));
            setFollowersCount(followersArray.length);
            

            
            setLoading(false);
          } else {
            // New user - start with zero followers/following
            setFollowedUsers(new Set());
            setFollowers(new Set());
            setFollowingCount(0);
            setFollowersCount(0);
            setLoading(false);
          }
        }, (error) => {
          console.error('Error fetching follow data:', error);
          setLoading(false);
        });

        return () => unsubscribeFollow();
      } else {
        setFollowedUsers(new Set());
        setFollowers(new Set());
        setFollowingCount(0);
        setFollowersCount(0);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, [userProfile]);

  const followUser = async (userId: string, username: string) => {
    if (!auth.currentUser || !userProfile) return;

    console.log('FollowContext - followUser called with:', { userId, username });
    console.log('Current user ID:', auth.currentUser.uid);
    console.log('Current followedUsers:', Array.from(followedUsers));

    try {
      const currentUserId = auth.currentUser.uid;
      
      // Update current user's followed users
      const currentUserRef = doc(db, 'users', currentUserId);
      const newFollowedUsers = [...followedUsers, userId];
      console.log('New followedUsers array:', newFollowedUsers);
      await updateDoc(currentUserRef, {
        followedUsers: newFollowedUsers,
        followingCount: newFollowedUsers.length,
      });
      
      // Update the other user's followers
      const otherUserRef = doc(db, 'users', userId);
      const otherUserDoc = await getDoc(otherUserRef);
      if (otherUserDoc.exists()) {
        const otherUserData = otherUserDoc.data();
        const otherUserFollowers = otherUserData.followers || [];
        const newOtherUserFollowers = [...otherUserFollowers, currentUserId];
        await updateDoc(otherUserRef, {
          followers: newOtherUserFollowers,
          followersCount: newOtherUserFollowers.length,
        });
        
        // Update local state for other user's follower count
        setOtherUsersFollowers(prev => ({
          ...prev,
          [userId]: newOtherUserFollowers.length
        }));
      }
      
      // Update local state immediately for instant UI feedback
      setFollowedUsers(prev => new Set([...prev, userId]));
      setFollowingCount(newFollowedUsers.length);
      
      console.log(`✅ Followed ${username} - Following count updated to: ${newFollowedUsers.length}`);
    } catch (error) {
      console.error('Error following user:', error);
    }
  };

  const unfollowUser = async (userId: string, username: string) => {
    if (!auth.currentUser || !userProfile) return;

    try {
      const currentUserId = auth.currentUser.uid;
      
      // Update current user's followed users
      const currentUserRef = doc(db, 'users', currentUserId);
      const newFollowedUsers = Array.from(followedUsers).filter((id: string) => id !== userId);
      await updateDoc(currentUserRef, {
        followedUsers: newFollowedUsers,
        followingCount: newFollowedUsers.length,
      });
      
      // Update the other user's followers
      const otherUserRef = doc(db, 'users', userId);
      const otherUserDoc = await getDoc(otherUserRef);
      if (otherUserDoc.exists()) {
        const otherUserData = otherUserDoc.data();
        const otherUserFollowers = otherUserData.followers || [];
        const newOtherUserFollowers = otherUserFollowers.filter((id: string) => id !== currentUserId);
        await updateDoc(otherUserRef, {
          followers: newOtherUserFollowers,
          followersCount: newOtherUserFollowers.length,
        });
        
        // Update local state for other user's follower count
        setOtherUsersFollowers(prev => ({
          ...prev,
          [userId]: newOtherUserFollowers.length
        }));
      }
      
      // Update local state immediately for instant UI feedback
      setFollowedUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
      setFollowingCount(newFollowedUsers.length);
      
      console.log(`❌ Unfollowed ${username} - Following count updated to: ${newFollowedUsers.length}`);
    } catch (error) {
      console.error('Error unfollowing user:', error);
    }
  };

  const isFollowing = (userId: string): boolean => {
    return followedUsers.has(userId);
  };

  const isFollowedBy = (userId: string): boolean => {
    return followers.has(userId);
  };

  const updateFollowingCount = (count: number) => {
    setFollowingCount(Math.max(0, count));
  };

  const updateFollowersCount = (count: number) => {
    setFollowersCount(Math.max(0, count));
  };

  const getOtherUserFollowersCount = (userId: string): number => {
    // First check if we have the count cached
    if (otherUsersFollowers[userId] !== undefined) {
      return otherUsersFollowers[userId];
    }
    
    // For now, return 0 for unknown users (new users will have 0 followers)
    return 0;
  };

  return (
    <FollowContext.Provider value={{
      followedUsers,
      followers,
      followingCount,
      followersCount,
      otherUsersFollowers,
      followUser,
      unfollowUser,
      isFollowing,
      isFollowedBy,
      updateFollowingCount,
      updateFollowersCount,
      getOtherUserFollowersCount,
    }}>
      {children}
    </FollowContext.Provider>
  );
}; 