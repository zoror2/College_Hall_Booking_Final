import { collection, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

// --- MANAGE YOUR PRINCIPALS HERE ---
// Add the email addresses of users who should have principal access to this list.
const principalEmails = [
  'principal@test.com',
  'principal@test.edu.in',
  'teacher@test.edu.in'
];
// ------------------------------------

export const setupInitialPrincipals = async () => {
  console.log('Running principal setup...');
  const principalsCollection = collection(db, 'principals');

  for (const email of principalEmails) {
    try {
      const principalDoc = doc(principalsCollection, email.toLowerCase());
      await setDoc(principalDoc, { email: email.toLowerCase() });
      console.log(`Ensured principal access for ${email}`);
    } catch (error) {
      console.error(`Error setting up principal ${email}:`, error);
    }
  }
  console.log('Principal setup finished.');
};