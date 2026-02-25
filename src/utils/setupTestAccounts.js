import { auth, db } from '../firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, collection } from 'firebase/firestore';

const createTestAccounts = async () => {
  try {
    // Create teacher account
    const teacherCredential = await createUserWithEmailAndPassword(auth, 'teacher@test.com', 'Test@123');
    await setDoc(doc(db, 'users', teacherCredential.user.uid), {
      role: 'teacher',
      name: 'Test Teacher',
      email: 'teacher@test.com'
    });

    // Create principal account
    const principalCredential = await createUserWithEmailAndPassword(auth, 'principal@test.com', 'Test@123');
    await setDoc(doc(db, 'users', principalCredential.user.uid), {
      role: 'principal',
      name: 'Test Principal',
      email: 'principal@test.com'
    });

    console.log('Test accounts created successfully');

    // Create initial halls if they don't exist
    const halls = [
      {
        name: 'Main Auditorium',
        capacity: 500,
        facilities: ['Stage', 'Audio System', 'Projector'],
        location: 'Main Building'
      },
      {
        name: 'Conference Hall',
        capacity: 100,
        facilities: ['Projector', 'Video Conferencing'],
        location: 'Administrative Block'
      },
      {
        name: 'Seminar Room',
        capacity: 50,
        facilities: ['Whiteboard', 'Projector'],
        location: 'Academic Block'
      }
    ];

    const hallsCollection = collection(db, 'halls');
    for (const hall of halls) {
      await setDoc(doc(hallsCollection), hall);
    }

    console.log('Initial halls created successfully');
  } catch (error) {
    console.error('Error creating test accounts:', error);
  }
};

export default createTestAccounts;
