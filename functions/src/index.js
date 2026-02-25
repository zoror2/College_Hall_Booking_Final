const admin = require('firebase-admin');
const functions = require('firebase-functions');

admin.initializeApp();

// Function to set a user as principal
exports.setPrincipalRole = functions.https.onCall(async (data, context) => {
  // Check if the caller is an admin
  if (!context.auth.token.admin === true) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only admins can assign roles.'
    );
  }

  const { email } = data;
  try {
    // Get user by email
    const user = await admin.auth().getUserByEmail(email);
    
    // Set custom claim
    await admin.auth().setCustomUserClaims(user.uid, {
      role: 'principal'
    });

    return {
      message: `Successfully set principal role for ${email}`
    };
  } catch (error) {
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Function to remove principal role
exports.removePrincipalRole = functions.https.onCall(async (data, context) => {
  // Check if the caller is an admin
  if (!context.auth.token.admin === true) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only admins can remove roles.'
    );
  }

  const { email } = data;
  try {
    // Get user by email
    const user = await admin.auth().getUserByEmail(email);
    
    // Remove role by setting it to null
    await admin.auth().setCustomUserClaims(user.uid, {
      role: null
    });

    return {
      message: `Successfully removed principal role from ${email}`
    };
  } catch (error) {
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Function to get user role
exports.getUserRole = functions.https.onCall(async (data, context) => {
  // Ensure user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be logged in.'
    );
  }

  try {
    const { uid } = context.auth;
    const user = await admin.auth().getUser(uid);
    return {
      role: user.customClaims?.role || 'teacher' // default to teacher if no role set
    };
  } catch (error) {
    throw new functions.https.HttpsError('internal', error.message);
  }
});
