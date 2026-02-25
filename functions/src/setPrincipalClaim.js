const admin = require('firebase-admin');

exports.setPrincipalClaim = async (data, context) => {
  // Verify user is calling from a secure admin context
  if (!context.auth.token.admin === true) {
    throw new Error('Unauthorized');
  }

  const { uid } = data;

  try {
    await admin.auth().setCustomUserClaims(uid, {
      role: 'principal'
    });
    return { message: 'Successfully set principal claim' };
  } catch (error) {
    throw new Error(`Error setting principal claim: ${error.message}`);
  }
};

exports.removePrincipalClaim = async (data, context) => {
  // Verify user is calling from a secure admin context
  if (!context.auth.token.admin === true) {
    throw new Error('Unauthorized');
  }

  const { uid } = data;

  try {
    await admin.auth().setCustomUserClaims(uid, {
      role: null
    });
    return { message: 'Successfully removed principal claim' };
  } catch (error) {
    throw new Error(`Error removing principal claim: ${error.message}`);
  }
};
