import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, query, where, orderBy, serverTimestamp as firestoreTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyABYMl4dC7FWQ-IXQshnTmDY93LjEbe2gw",
  authDomain: "college-hall-booking-sys-20dbd.firebaseapp.com",
  projectId: "college-hall-booking-sys-20dbd",
  storageBucket: "college-hall-booking-sys-20dbd.firebasestorage.app",
  messagingSenderId: "1085866146953",
  appId: "1:1085866146953:web:50cc9563aeb600ff97da58"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const serverTimestamp = firestoreTimestamp;

// Collections
export const bookingsCollection = collection(db, 'bookings');
export const hallsCollection = collection(db, 'halls');

// Queries
export const getPendingBookingsQuery = () => 
  query(bookingsCollection, 
    where('status', '==', 'pending'),
    orderBy('requestedAt', 'asc')
  );