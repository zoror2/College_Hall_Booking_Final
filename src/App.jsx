import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { auth } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

import { initializeHalls } from './utils/initializeData';

// Import your page components
import LoginPage from './pages/LoginPage';
import TeacherDashboard from './pages/TeacherDashboard';
import PrincipalDashboard from './pages/PrincipalDashboard';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);



  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('Auth state changed. User:', user?.email);
      
      if (user) {
        // Check role from Firestore
        const principalRef = doc(db, 'principals', user.email.toLowerCase());
        const principalSnap = await getDoc(principalRef);
        const role = principalSnap.exists() ? 'principal' : 'teacher';
        
        console.log('Role determined:', role);
        setUser(user);
        setUserRole(role);
        await initializeHalls();
      } else {
        setUser(null);
        setUserRole(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-foreground/80">Loading Application...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={!user ? <LoginPage /> : <Navigate to={userRole === 'principal' ? '/principal' : '/teacher'} />} 
        />
        
        <Route 
          path="/teacher" 
          element={user ? (userRole === 'teacher' ? <TeacherDashboard /> : <Navigate to="/principal" />) : <Navigate to="/login" />} 
        />
        
        <Route 
          path="/principal" 
          element={user ? (userRole === 'principal' ? <PrincipalDashboard /> : <Navigate to="/teacher" />) : <Navigate to="/login" />} 
        />
        
        <Route 
          path="*" 
          element={<Navigate to={user ? (userRole === 'principal' ? '/principal' : '/teacher') : '/login'} />} 
        />
      </Routes>
    </Router>
  );
}

export default App;