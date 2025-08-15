import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDPsNZg4hpnWt3nwQQtzdmsZ2wD-ZSBass",
  authDomain: "the-film-zone-b757e.firebaseapp.com",
  projectId: "the-film-zone-b757e",
  storageBucket: "the-film-zone-b757e.firebasestorage.app",
  messagingSenderId: "480762638772",
  appId: "1:480762638772:web:63315aefddee8b234782e1",
  measurementId: "G-ZE2CG3L6RX"
};

// Initialize Firebase with error handling
let app;
try {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }
} catch (error) {
  // If initialization fails, try to get existing app
  app = getApps()[0];
}

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app; 