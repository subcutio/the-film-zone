import { 
  collection, 
  doc, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  deleteDoc, 
  updateDoc,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export interface FirebaseComment {
  id?: string;
  userId: string;
  userUsername: string;
  userDisplayName: string;
  userAvatar: string;
  movieId: string;
  movieTitle: string;
  moviePoster: string;
  commentText: string;
  rating?: 'loved' | 'liked' | 'disliked' | null;
  likes: number;
  likedBy: string[]; // Array of user IDs who liked this comment
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CreateCommentData {
  userId: string;
  userUsername: string;
  userDisplayName: string;
  userAvatar: string;
  movieId: string;
  movieTitle: string;
  moviePoster: string;
  commentText: string;
  rating?: 'loved' | 'liked' | 'disliked' | null;
}

// Add a new comment
export const addComment = async (commentData: CreateCommentData): Promise<string> => {
  try {
    console.log('CommentService - Attempting to add comment with data:', commentData);
    console.log('CommentService - Using Firestore db instance:', !!db);
    
    // Test if we can access the collection
    const commentsCollection = collection(db, 'comments');
    console.log('CommentService - Comments collection reference created');
    
    const commentRef = await addDoc(commentsCollection, {
      ...commentData,
      likes: 0,
      likedBy: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    
    console.log('CommentService - Comment added successfully with ID:', commentRef.id);
    console.log('CommentService - Comment path:', commentRef.path);
    return commentRef.id;
  } catch (error) {
    console.error('CommentService - Error adding comment:', error);
    console.error('CommentService - Error details:', {
      message: error.message,
      code: error.code,
      stack: error.stack
    });
    
    // Check if it's a permissions error
    if (error.code === 'permission-denied') {
      console.error('CommentService - PERMISSION DENIED: Check Firestore security rules');
    }
    
    throw error;
  }
};

// Get comments for a specific movie
export const getCommentsForMovie = async (movieId: string): Promise<FirebaseComment[]> => {
  try {
    const commentsQuery = query(
      collection(db, 'comments'),
      where('movieId', '==', movieId),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(commentsQuery);
    const comments: FirebaseComment[] = [];
    
    querySnapshot.forEach((doc) => {
      comments.push({
        id: doc.id,
        ...doc.data()
      } as FirebaseComment);
    });
    
    console.log('CommentService - Retrieved comments for movie:', movieId, 'Count:', comments.length);
    return comments;
  } catch (error) {
    console.error('CommentService - Error getting comments for movie:', error);
    throw error;
  }
};

// Get comments by a specific user
export const getCommentsByUser = async (userId: string): Promise<FirebaseComment[]> => {
  try {
    const commentsQuery = query(
      collection(db, 'comments'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(commentsQuery);
    const comments: FirebaseComment[] = [];
    
    querySnapshot.forEach((doc) => {
      comments.push({
        id: doc.id,
        ...doc.data()
      } as FirebaseComment);
    });
    
    console.log('CommentService - Retrieved comments by user:', userId, 'Count:', comments.length);
    return comments;
  } catch (error) {
    console.error('CommentService - Error getting comments by user:', error);
    throw error;
  }
};

// Delete a comment
export const deleteComment = async (commentId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'comments', commentId));
    console.log('CommentService - Comment deleted successfully:', commentId);
  } catch (error) {
    console.error('CommentService - Error deleting comment:', error);
    throw error;
  }
};

// Like/unlike a comment
export const toggleCommentLike = async (commentId: string, userId: string): Promise<void> => {
  try {
    const commentRef = doc(db, 'comments', commentId);
    const commentDoc = await getDocs(query(collection(db, 'comments'), where('__name__', '==', commentId)));
    
    if (!commentDoc.empty) {
      const commentData = commentDoc.docs[0].data() as FirebaseComment;
      const likedBy = commentData.likedBy || [];
      const isLiked = likedBy.includes(userId);
      
      if (isLiked) {
        // Unlike
        const newLikedBy = likedBy.filter(id => id !== userId);
        await updateDoc(commentRef, {
          likes: commentData.likes - 1,
          likedBy: newLikedBy,
          updatedAt: serverTimestamp(),
        });
        console.log('CommentService - Comment unliked:', commentId);
      } else {
        // Like
        const newLikedBy = [...likedBy, userId];
        await updateDoc(commentRef, {
          likes: commentData.likes + 1,
          likedBy: newLikedBy,
          updatedAt: serverTimestamp(),
        });
        console.log('CommentService - Comment liked:', commentId);
      }
    }
  } catch (error) {
    console.error('CommentService - Error toggling comment like:', error);
    throw error;
  }
};

// Update a comment
export const updateComment = async (commentId: string, updates: Partial<FirebaseComment>): Promise<void> => {
  try {
    const commentRef = doc(db, 'comments', commentId);
    await updateDoc(commentRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    console.log('CommentService - Comment updated successfully:', commentId);
  } catch (error) {
    console.error('CommentService - Error updating comment:', error);
    throw error;
  }
};

// Subscribe to comments for a movie (real-time updates)
export const subscribeToMovieComments = (
  movieId: string, 
  callback: (comments: FirebaseComment[]) => void
) => {
  console.log('CommentService - Setting up subscription for movie:', movieId);
  
  const commentsQuery = query(
    collection(db, 'comments'),
    where('movieId', '==', movieId)
    // Temporarily removed orderBy to avoid index requirement
    // orderBy('createdAt', 'desc')
  );
  
  return onSnapshot(commentsQuery, (querySnapshot) => {
    const comments: FirebaseComment[] = [];
    console.log('CommentService - Snapshot received with', querySnapshot.size, 'documents');
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      console.log('CommentService - Document data:', { id: doc.id, ...data });
      comments.push({
        id: doc.id,
        ...data
      } as FirebaseComment);
    });
    
    // Sort comments by createdAt in descending order (most recent first)
    comments.sort((a, b) => {
      const dateA = a.createdAt?.toDate?.() ? a.createdAt.toDate().getTime() : 0;
      const dateB = b.createdAt?.toDate?.() ? b.createdAt.toDate().getTime() : 0;
      return dateB - dateA;
    });
    
    console.log('CommentService - Real-time comments update for movie:', movieId, 'Count:', comments.length);
    callback(comments);
  }, (error) => {
    console.error('CommentService - Subscription error:', error);
  });
};
