import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  onSnapshot
} from 'firebase/firestore';
import { db } from '../config/firebase';

export interface SimpleMovieList {
  id: string;
  title: string;
  movieIds: string[];
  lastUpdated: string;
  updatedBy: string;
}

export class SimpleAdminService {
  private static COLLECTION_NAME = 'movieLists';

  // Get movie lists with real-time updates
  static subscribeToMovieLists(callback: (lists: SimpleMovieList[]) => void) {
    const listsRef = collection(db, this.COLLECTION_NAME);
    
    return onSnapshot(listsRef, (snapshot) => {
      const lists: SimpleMovieList[] = [];
      snapshot.forEach((doc) => {
        lists.push({
          id: doc.id,
          ...doc.data()
        } as SimpleMovieList);
      });
      
      console.log('SimpleAdminService - Real-time lists update:', lists.length, 'lists');
      callback(lists);
    }, (error) => {
      console.error('SimpleAdminService - Subscription error:', error);
    });
  }

  // Save a movie list
  static async saveMovieList(list: SimpleMovieList, updatedBy: string): Promise<void> {
    try {
      const listRef = doc(db, this.COLLECTION_NAME, list.id);
      
      const listData = {
        ...list,
        lastUpdated: new Date().toISOString(),
        updatedBy: updatedBy
      };
      
      await setDoc(listRef, listData, { merge: true });
      console.log('SimpleAdminService - Movie list saved:', list.id);
    } catch (error) {
      console.error('SimpleAdminService - Error saving list:', error);
      throw error;
    }
  }

  // Initialize default movie lists
  static async initializeDefaultLists(updatedBy: string): Promise<void> {
    try {
      const defaultLists: SimpleMovieList[] = [
        {
          id: 'staff-picks',
          title: 'Staff Picks',
          movieIds: [
            '254320', // The Lobster
            '38810',  // Dogtooth
            '273481', // Sicario
            '915935', // Anatomy of a Fall
            '395993', // Stronger
            '321697'  // Steve Jobs
          ],
          lastUpdated: new Date().toISOString(),
          updatedBy: updatedBy
        },
        {
          id: 'horror-masterpieces',
          title: 'Horror Masterpieces',
          movieIds: [
            '1232827', // The Girl with the Needle
            '503919',  // The Lighthouse
            '310131',  // The VVitch
            '9552',    // The Exorcist
            '1008042', // Talk to Me
            '426063'   // Nosferatu
          ],
          lastUpdated: new Date().toISOString(),
          updatedBy: updatedBy
        }
      ];

      for (const list of defaultLists) {
        await this.saveMovieList(list, updatedBy);
      }
      
      console.log('SimpleAdminService - Default lists initialized');
    } catch (error) {
      console.error('SimpleAdminService - Error initializing lists:', error);
      throw error;
    }
  }
}
