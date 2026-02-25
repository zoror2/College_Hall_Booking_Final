import { setupInitialPrincipals } from '../utils/setupPrincipals';

// Run the setup
setupInitialPrincipals()
  .then(() => {
    console.log('Successfully set up initial principals');
  })
  .catch((error) => {
    console.error('Error setting up principals:', error);
  });
