import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Run principal setup on app initialization
import { setupInitialPrincipals } from './utils/setupPrincipals';

// Run the setup when the app starts
setupInitialPrincipals()
  .then(() => console.log('Principal setup completed'))
  .catch(error => console.error('Error in principal setup:', error));

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);