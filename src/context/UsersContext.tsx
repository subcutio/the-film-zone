import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { auth, db } from '../config/firebase';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

interface User {
  uid: string;
  username: string;
  displayName: string;
  firstName: string;
  lastName: string;
  bio: string;
  location: string;
  dateOfBirth: string;
  followersCount: number;
  followingCount: number;
  joinDate: string;
  verified: boolean;
  instagram?: string;
  twitter?: string;
  email: string;
  profilePicture?: string;
  watchedMovies: any[];
  savedMovies: any[];
  movieCount: number;

  activities: any[];
  followedUsers: string[];
  followers: string[];
}

interface UsersContextType {
  allUsers: User[];
  loading: boolean;
  searchUsers: (query: string) => User[];
  getUserById: (uid: string) => User | undefined;
  getUserByUsername: (username: string) => User | undefined;
}

const UsersContext = createContext<UsersContextType | undefined>(undefined);

interface UsersProviderProps {
  children: ReactNode;
}

export const UsersProvider: React.FC<UsersProviderProps> = ({ children }) => {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Listen to all users in the database
        const usersRef = collection(db, 'users');
        const usersQuery = query(usersRef, orderBy('joinDate', 'desc'));
        
        const unsubscribeUsers = onSnapshot(usersQuery, (snapshot) => {
          const users: User[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            console.log('UsersContext - Loading user data for:', data.username, {
              movieCount: data.movieCount,
              watchedMoviesLength: data.watchedMovies ? data.watchedMovies.length : 0,
              finalCount: data.movieCount || (data.watchedMovies ? data.watchedMovies.length : 0)
            });
            users.push({
              uid: doc.id,
              username: data.username || '',
              displayName: data.displayName || `${data.firstName || ''} ${data.lastName || ''}`.trim(),
              firstName: data.firstName || '',
              lastName: data.lastName || '',
              bio: data.bio || '',
              location: data.location || '',
              dateOfBirth: data.dateOfBirth || '',
              followersCount: data.followersCount || 0,
              followingCount: data.followingCount || 0,
              joinDate: data.joinDate ? new Date(data.joinDate).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long' 
              }) : 'January 2024',
              verified: data.verified || false,
              instagram: data.instagram || '',
              twitter: data.twitter || '',
              email: data.email || '',
              profilePicture: data.profilePicture || '',
              watchedMovies: data.watchedMovies || [],
              savedMovies: data.savedMovies || [],
              movieCount: data.movieCount || (data.watchedMovies ? data.watchedMovies.length : 0),
          
              activities: data.activities || [],
              followedUsers: data.followedUsers || [],
              followers: data.followers || [],
            });
          });
          setAllUsers(users);
          setLoading(false);
        }, (error) => {
          console.error('Error fetching users:', error);
          setLoading(false);
        });

        return () => unsubscribeUsers();
      } else {
        setAllUsers([]);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const searchUsers = (query: string): User[] => {
    if (!query.trim()) return [];
    
    const lowercaseQuery = query.toLowerCase();
    const cleanQuery = lowercaseQuery.replace(/^@/, ''); // Remove @ symbol if present
    
    // First, try exact username match (highest priority)
    const exactUsernameMatch = allUsers.find(user => 
      user.username.toLowerCase() === cleanQuery
    );
    
    if (exactUsernameMatch) {
      return [exactUsernameMatch];
    }
    
    // Then, try partial username matches
    const usernameMatches = allUsers.filter(user => 
      user.username.toLowerCase().includes(cleanQuery)
    );
    
    // Then, try display name matches
    const displayNameMatches = allUsers.filter(user => 
      user.displayName.toLowerCase().includes(cleanQuery) &&
      !usernameMatches.some(u => u.uid === user.uid) // Avoid duplicates
    );
    
    // Finally, try bio matches
    const bioMatches = allUsers.filter(user => 
      user.bio && user.bio.toLowerCase().includes(cleanQuery) &&
      !usernameMatches.some(u => u.uid === user.uid) &&
      !displayNameMatches.some(u => u.uid === user.uid) // Avoid duplicates
    );
    
    // Combine results with username matches first, then display name, then bio
    return [...usernameMatches, ...displayNameMatches, ...bioMatches];
  };

  const getUserById = (uid: string): User | undefined => {
    return allUsers.find(user => user.uid === uid);
  };

  const getUserByUsername = (username: string): User | undefined => {
    return allUsers.find(user => user.username.toLowerCase() === username.toLowerCase());
  };

  return (
    <UsersContext.Provider value={{
      allUsers,
      loading,
      searchUsers,
      getUserById,
      getUserByUsername,
    }}>
      {children}
    </UsersContext.Provider>
  );
};

export const useUsers = (): UsersContextType => {
  const context = useContext(UsersContext);
  if (context === undefined) {
    throw new Error('useUsers must be used within a UsersProvider');
  }
  return context;
}; 