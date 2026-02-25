import { db } from '../firebase.js';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';

const cleanupHalls = async () => {
  try {
    // Get all halls
    const hallsSnapshot = await getDocs(collection(db, 'halls'));
    
    // Log current halls
    console.log('Current halls:');
    hallsSnapshot.forEach(doc => {
      console.log(`ID: ${doc.id}, Name: ${doc.data().name}`);
    });

    // Keep only AV Hall, Seminar Hall, and Placement Board Room
    const hallsToKeep = ['AV Hall', 'Seminar Hall', 'Placement Board Room'];
    
    // Delete halls that are not in our keep list
    const deletePromises = hallsSnapshot.docs
      .filter(doc => !hallsToKeep.includes(doc.data().name))
      .map(doc => {
        console.log(`Deleting hall: ${doc.data().name}`);
        return deleteDoc(doc.ref);
      });

    await Promise.all(deletePromises);
    console.log('Cleanup complete!');
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
};

// Run the cleanup
cleanupHalls();
