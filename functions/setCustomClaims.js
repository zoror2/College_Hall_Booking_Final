import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { readFileSync } from 'fs';

const serviceAccount = JSON.parse(
  readFileSync('./serviceAccountKey.json', 'utf-8')
);

initializeApp({
  credential: cert(serviceAccount)
});

async function setPrincipalRole(email) {
  try {
    const auth = getAuth();
    const user = await auth.getUserByEmail(email);
    await auth.setCustomUserClaims(user.uid, {
      role: 'principal'
    });
    console.log('Successfully set principal role for:', email);
  } catch (error) {
    console.error('Error setting principal role:', error);
  }
}

// Set the principal role for your principal account
setPrincipalRole('principal@test.com')
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
