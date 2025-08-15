import { auth, db } from '../config/firebase';
import { doc, deleteDoc, collection, query, where, getDocs, writeBatch } from 'firebase/firestore';
import { deleteUser } from 'firebase/auth';

export interface UserDeletionResult {
  success: boolean;
  deletedItems: {
    comments: number;
    reviews: number;
    libraryItems: number;
    playlists: number;
  };
  errors: string[];
}

export const deleteUserCompletely = async (userId: string): Promise<UserDeletionResult> => {
  const result: UserDeletionResult = {
    success: false,
    deletedItems: {
      comments: 0,
      reviews: 0,
      libraryItems: 0,
      playlists: 0,
    },
    errors: [],
  };

  try {
    console.log('UserDeletionService - Starting complete user deletion for:', userId);
    
    // Get user's data to find all their activity
    const userRef = doc(db, 'users', userId);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists()) {
      result.errors.push('User document not found');
      return result;
    }

    const userData = userDoc.data();
    const batch = writeBatch(db);

    // 1. Delete all comments by this user
    try {
      const commentsQuery = query(
        collection(db, 'comments'),
        where('userId', '==', userId)
      );
      const commentsSnapshot = await getDocs(commentsQuery);
      
      commentsSnapshot.forEach((doc) => {
        batch.delete(doc.ref);
        result.deletedItems.comments++;
      });
      
      console.log(`UserDeletionService - Found ${result.deletedItems.comments} comments to delete`);
    } catch (error) {
      result.errors.push(`Error deleting comments: ${error}`);
    }

    // 2. Delete all reviews by this user
    try {
      const reviewsQuery = query(
        collection(db, 'reviews'),
        where('userId', '==', userId)
      );
      const reviewsSnapshot = await getDocs(reviewsQuery);
      
      reviewsSnapshot.forEach((doc) => {
        batch.delete(doc.ref);
        result.deletedItems.reviews++;
      });
      
      console.log(`UserDeletionService - Found ${result.deletedItems.reviews} reviews to delete`);
    } catch (error) {
      result.errors.push(`Error deleting reviews: ${error}`);
    }

    // 3. Delete user's library (watched and saved movies)
    try {
      if (userData?.watchedMovies) {
        result.deletedItems.libraryItems += userData.watchedMovies.length;
      }
      if (userData?.savedMovies) {
        result.deletedItems.libraryItems += userData.savedMovies.length;
      }
      
      // Delete the entire user document (which contains their library)
      batch.delete(userRef);
      
      console.log(`UserDeletionService - Deleting user library with ${result.deletedItems.libraryItems} items`);
    } catch (error) {
      result.errors.push(`Error deleting library: ${error}`);
    }

    // 4. Delete user's playlists
    try {
      if (userData?.playlists) {
        result.deletedItems.playlists = userData.playlists.length;
      }
      
      console.log(`UserDeletionService - Deleting ${result.deletedItems.playlists} playlists`);
    } catch (error) {
      result.errors.push(`Error deleting playlists: ${error}`);
    }

    // 5. Execute all deletions
    await batch.commit();
    
    // 6. Delete the user's authentication account
    try {
      const currentUser = auth.currentUser;
      if (currentUser && currentUser.uid === userId) {
        await deleteUser(currentUser);
        console.log('UserDeletionService - Deleted user authentication account');
      }
    } catch (error) {
      result.errors.push(`Error deleting authentication account: ${error}`);
    }

    result.success = true;
    console.log('UserDeletionService - Successfully completed user deletion:', result);
    
  } catch (error) {
    console.error('UserDeletionService - Error during user deletion:', error);
    result.errors.push(`General error: ${error}`);
  }

  return result;
};

// Function to clean up orphaned data (comments/reviews that reference deleted users)
export const cleanupOrphanedData = async (): Promise<void> => {
  try {
    console.log('UserDeletionService - Starting orphaned data cleanup');
    
    // Find comments with non-existent users
    const commentsQuery = query(collection(db, 'comments'));
    const commentsSnapshot = await getDocs(commentsQuery);
    
    const batch = writeBatch(db);
    let orphanedCount = 0;
    
    for (const commentDoc of commentsSnapshot.docs) {
      const commentData = commentDoc.data();
      const userRef = doc(db, 'users', commentData.userId);
      const userDoc = await userRef.get();
      
      if (!userDoc.exists()) {
        batch.delete(commentDoc.ref);
        orphanedCount++;
      }
    }
    
    if (orphanedCount > 0) {
      await batch.commit();
      console.log(`UserDeletionService - Cleaned up ${orphanedCount} orphaned comments`);
    }
    
  } catch (error) {
    console.error('UserDeletionService - Error during orphaned data cleanup:', error);
  }
};

// Function to anonymize user data instead of deleting (for GDPR compliance)
export const anonymizeUserData = async (userId: string): Promise<void> => {
  try {
    console.log('UserDeletionService - Anonymizing user data for:', userId);
    
    const batch = writeBatch(db);
    
    // Anonymize comments
    const commentsQuery = query(
      collection(db, 'comments'),
      where('userId', '==', userId)
    );
    const commentsSnapshot = await getDocs(commentsQuery);
    
    commentsSnapshot.forEach((doc) => {
      batch.update(doc.ref, {
        username: '[Deleted User]',
        displayName: '[Deleted User]',
        userAvatar: null,
        userId: null, // Remove user reference
      });
    });
    
    // Anonymize reviews
    const reviewsQuery = query(
      collection(db, 'reviews'),
      where('userId', '==', userId)
    );
    const reviewsSnapshot = await getDocs(reviewsQuery);
    
    reviewsSnapshot.forEach((doc) => {
      batch.update(doc.ref, {
        username: '[Deleted User]',
        displayName: '[Deleted User]',
        userAvatar: null,
        userId: null, // Remove user reference
      });
    });
    
    await batch.commit();
    console.log('UserDeletionService - Successfully anonymized user data');
    
  } catch (error) {
    console.error('UserDeletionService - Error anonymizing user data:', error);
    throw error;
  }
}; 