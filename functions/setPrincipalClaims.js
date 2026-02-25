const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

exports.setPrincipalRole = functions.firestore
    .document('adminRequests/{requestId}')
    .onWrite(async (change, context) => {
        const after = change.after.data();
        const before = change.before.data();

        // Only proceed if this is an approval
        if (!after || after.status !== 'approved' || (before && before.status === 'approved')) {
            return null;
        }

        const { email, type } = after;

        if (type !== 'principal') {
            return null;
        }

        try {
            const user = await admin.auth().getUserByEmail(email);
            await admin.auth().setCustomUserClaims(user.uid, {
                role: 'principal'
            });

            // Update the request with a confirmation
            await change.after.ref.update({
                claimsSet: true,
                claimsSetAt: admin.firestore.FieldValue.serverTimestamp()
            });

            return null;
        } catch (error) {
            console.error('Error setting custom claims:', error);
            throw error;
        }
    });
