import { db } from '../config/firebase';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';

// Fields to remove from user documents
const FIELDS_TO_REMOVE = [
  'followedUsers',
  'followers', 
  'followersCount',
  'followingCount'
];

// Required fields for user documents
const REQUIRED_FIELDS = [
  'uid',
  'email', 
  'username',
  'displayName',
  'joinDate',
  'watchedMovies',
  'savedMovies',
  'reviews',
  'activities'
];

// Optional fields that are allowed
const OPTIONAL_FIELDS = [
  'bio',
  'location',
  'website',
  'twitter',
  'instagram', 
  'profilePicture',
  'dateOfBirth',
  'genres',
  'totalHoursWatched',
  'verified'
];

export class FirebaseCleanupService {
  /**
   * Clean up all user documents by removing followers/following fields
   */
  static async cleanupUserDocuments() {
    try {
      console.log('🧹 Starting Firebase cleanup...');
      
      const usersRef = collection(db, 'users');
      const querySnapshot = await getDocs(usersRef);
      
      let cleanedCount = 0;
      let errorCount = 0;
      
      for (const userDoc of querySnapshot.docs) {
        try {
          const userData = userDoc.data();
          const fieldsToRemove: { [key: string]: any } = {};
          
          // Check which fields need to be removed
          FIELDS_TO_REMOVE.forEach(field => {
            if (field in userData) {
              fieldsToRemove[field] = null; // Set to null to remove the field
              console.log(`🗑️ Removing field '${field}' from user ${userData.username || userData.email}`);
            }
          });
          
          // Only update if there are fields to remove
          if (Object.keys(fieldsToRemove).length > 0) {
            await updateDoc(doc(db, 'users', userDoc.id), fieldsToRemove);
            cleanedCount++;
            console.log(`✅ Cleaned user document: ${userData.username || userData.email}`);
          }
          
        } catch (error) {
          console.error(`❌ Error cleaning user document ${userDoc.id}:`, error);
          errorCount++;
        }
      }
      
      console.log(`🎉 Firebase cleanup completed!`);
      console.log(`✅ Cleaned ${cleanedCount} user documents`);
      if (errorCount > 0) {
        console.log(`❌ ${errorCount} documents had errors`);
      }
      
      return { cleanedCount, errorCount };
      
    } catch (error) {
      console.error('❌ Firebase cleanup failed:', error);
      throw error;
    }
  }
  
  /**
   * Validate user document structure
   */
  static validateUserDocument(userData: any): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];
    
    // Check for required fields
    REQUIRED_FIELDS.forEach(field => {
      if (!(field in userData)) {
        issues.push(`Missing required field: ${field}`);
      }
    });
    
    // Check for unwanted fields
    FIELDS_TO_REMOVE.forEach(field => {
      if (field in userData) {
        issues.push(`Contains unwanted field: ${field}`);
      }
    });
    
    // Check for unknown fields
    const allAllowedFields = [...REQUIRED_FIELDS, ...OPTIONAL_FIELDS];
    Object.keys(userData).forEach(field => {
      if (!allAllowedFields.includes(field)) {
        issues.push(`Unknown field: ${field}`);
      }
    });
    
    return {
      isValid: issues.length === 0,
      issues
    };
  }
  
  /**
   * Get database statistics
   */
  static async getDatabaseStats() {
    try {
      const usersRef = collection(db, 'users');
      const querySnapshot = await getDocs(usersRef);
      
      const stats = {
        totalUsers: querySnapshot.size,
        usersWithFollowersData: 0,
        usersWithFollowingData: 0,
        usersWithFollowersCount: 0,
        usersWithFollowingCount: 0,
        validUsers: 0,
        invalidUsers: 0
      };
      
      querySnapshot.docs.forEach(doc => {
        const userData = doc.data();
        
        if ('followers' in userData) stats.usersWithFollowersData++;
        if ('followedUsers' in userData) stats.usersWithFollowingData++;
        if ('followersCount' in userData) stats.usersWithFollowersCount++;
        if ('followingCount' in userData) stats.usersWithFollowingCount++;
        
        const validation = this.validateUserDocument(userData);
        if (validation.isValid) {
          stats.validUsers++;
        } else {
          stats.invalidUsers++;
        }
      });
      
      return stats;
      
    } catch (error) {
      console.error('Error getting database stats:', error);
      throw error;
    }
  }
}
