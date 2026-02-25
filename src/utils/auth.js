import { auth } from '../firebase';
import { signInWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth';

// Helper function to determine user role
export const determineUserRole = (email) => {
  return email?.toLowerCase() === 'principal@test.com' ? 'principal' : 'teacher';
};

// Helper function to get target path based on role
export const getTargetPath = (role) => {
  return role === 'principal' ? '/principal' : '/teacher';
};

// Login function that handles both authentication and navigation
export const loginUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const role = determineUserRole(email);
    return { success: true, role, user: userCredential.user };
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// Sign out function
export const signOutUser = async () => {
  try {
    await firebaseSignOut(auth);
    return { success: true };
  } catch (error) {
    console.error('Sign out error:', error);
    throw error;
  }
};
