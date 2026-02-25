// This file contains utilities for managing admin/principal roles
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Checks if a user is a principal by looking for their email in the 'principals' collection.
 * @param {object} user The Firebase user object.
 * @returns {boolean} True if the user is a principal, false otherwise.
 */
export const checkIsPrincipal = async (user) => {
  if (!user || !user.email) {
    return false;
  }
  try {
    const principalRef = doc(db, 'principals', user.email.toLowerCase());
    const principalSnap = await getDoc(principalRef);
    return principalSnap.exists();
  } catch (error) {
    console.error('Error checking principal status:', error);
    return false;
  }
};