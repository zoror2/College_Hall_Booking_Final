import { getDocs, addDoc } from 'firebase/firestore';
import { hallsCollection } from '../firebase';

const defaultHalls = [
  {
    name: "AV Hall",
    capacity: 100,
    facilities: ["Audio System", "Video System", "Projector"],
    location: "Main Building"
  },
  {
    name: "Seminar Hall",
    capacity: 150,
    facilities: ["Projector", "Audio System", "Air Conditioning"],
    location: "Academic Block"
  },
  {
    name: "Placement Board Room",
    capacity: 50,
    facilities: ["Conference Table", "Projector", "Air Conditioning"],
    location: "Placement Block"
  }
];

export const initializeHalls = async () => {
  try {
    // Check if halls already exist
    const snapshot = await getDocs(hallsCollection);
    if (snapshot.empty) {
      console.log('Initializing default halls...');
      const promises = defaultHalls.map(hall => addDoc(hallsCollection, hall));
      await Promise.all(promises);
      console.log('Default halls created successfully');
    }
  } catch (error) {
    console.error('Error initializing halls:', error);
  }
};
