import React, { useState, useEffect } from 'react';
import { auth, db, bookingsCollection, serverTimestamp } from '../firebase';
import { onSnapshot, doc, updateDoc, query, where, getDocs, orderBy } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { checkIsPrincipal } from '../utils/adminUtils';
import BookingCalendar from '../components/BookingCalendar';


export default function PrincipalDashboard() {
  const [requests, setRequests] = useState([]);
  const [approvedBookings, setApprovedBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const navigate = useNavigate();

  const formatLocalDate = (dateObj = new Date()) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const fetchApprovedBookings = async () => {
    try {
      const today = formatLocalDate();
      const approvedQuery = query(
        bookingsCollection,
        where('status', '==', 'approved'),
        where('date', '>=', today),
        orderBy('date', 'asc'),
        orderBy('startTime', 'asc')
      );
      
      const snapshot = await getDocs(approvedQuery);
      const bookingsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApprovedBookings(bookingsData);
    } catch (error) {
      console.error("Error fetching approved bookings:", error);
      if (error.message.includes('requires an index')) {
        console.log('Index creation URL:', error.message.match(/https:\/\/console\.firebase\.google\.com[^\s]*/)?.[0]);
        alert('The system is setting up required indexes. Please wait a few minutes and refresh the page.');
      } else if (error.code === 'permission-denied') {
        alert('You do not have permission to view approved bookings.');
      } else {
        alert('Failed to fetch approved bookings.');
      }
    }
  };

  useEffect(() => {
    let unsubscribe = () => {};

    const setupListener = async () => {
      try {
        const currentUser = auth.currentUser;
        console.log('Current user in Principal Dashboard:', currentUser?.email);

        if (!currentUser) {
          console.error('No user logged in');
          setLoading(false);
          navigate('/login');
          return;
        }

        // Check if user is principal using adminUtils
        const isPrincipal = await checkIsPrincipal(currentUser);
        if (!isPrincipal) {
          console.error('User is not authorized as principal');
          setLoading(false);
          alert('Access denied. Only principals can view this page.');
          navigate('/teacher');
          return;
        }

        // Set up real-time listener for pending bookings
        const today = formatLocalDate();
        const pendingBookingsQuery = query(
          bookingsCollection,
          where('status', '==', 'pending'),
          where('date', '>=', today),
          orderBy('date', 'asc'),
          orderBy('startTime', 'asc')
        );

        unsubscribe = onSnapshot(pendingBookingsQuery, (snapshot) => {
          const requestsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          console.log('Received pending bookings:', requestsData);
          setRequests(requestsData);
          fetchApprovedBookings();
          setLoading(false);
        }, (error) => {
          console.error("Error fetching requests:", error);
          
          // Handle different error types
          if (error.code === 'permission-denied') {
            alert('You do not have permission to view booking requests. Please make sure you are logged in as the principal.');
          } else if (error.message && error.message.includes('requires an index')) {
            alert('The system is setting up required indexes. Please wait a few minutes and refresh the page.');
            console.log('Index creation URL:', error.message.match(/https:\/\/console\.firebase\.google\.com[^\s]*/)?.[0]);
          } else {
            alert('Error loading booking requests. Please try refreshing the page.');
          }
          setLoading(false);
        });
      } catch (error) {
        console.error("Error setting up listener:", error);
        setLoading(false);
      }
    };

    // Set up auth state listener
    const unsubscribeAuth = auth.onAuthStateChanged(user => {
      if (user) {
        setupListener();
      } else {
        setLoading(false);
        navigate('/login');
      }
    });

    return () => {
      unsubscribe();
      unsubscribeAuth();
    };
  }, [navigate]);

  const handleApprove = async (bookingId, bookingToApprove) => {
    try {
      // Update the approved booking
      const bookingRef = doc(db, 'bookings', bookingId);
      await updateDoc(bookingRef, { 
        status: 'approved',
        updatedAt: serverTimestamp()
      });
      
      // Find conflicting bookings
      const conflictingQuery = query(
        bookingsCollection,
        where('status', '==', 'pending'),
        where('hallId', '==', bookingToApprove.hallId),
        where('date', '==', bookingToApprove.date)
      );

      const conflictingSnapshot = await getDocs(conflictingQuery);
      
      // Update conflicting bookings
      const updatePromises = conflictingSnapshot.docs.map(async (docSnapshot) => {
        if (docSnapshot.id === bookingId) return; // Skip the approved booking
        
        const existingBooking = docSnapshot.data();
        const existingStart = new Date(`1970-01-01T${existingBooking.startTime}`);
        const existingEnd = new Date(`1970-01-01T${existingBooking.endTime}`);
        const newStart = new Date(`1970-01-01T${bookingToApprove.startTime}`);
        const newEnd = new Date(`1970-01-01T${bookingToApprove.endTime}`);

        if ((newStart >= existingStart && newStart < existingEnd) || 
            (newEnd > existingStart && newEnd <= existingEnd) || 
            (newStart <= existingStart && newEnd >= existingEnd)) {
          const conflictingRef = doc(db, 'bookings', docSnapshot.id);
          return updateDoc(conflictingRef, { 
            status: 'rejected',
            updatedAt: serverTimestamp(),
            rejectionReason: 'Time slot conflict with an approved booking'
          });
        }
      });

      await Promise.all(updatePromises.filter(Boolean));
      alert('Booking approved! Conflicting requests have been automatically rejected.');
      await fetchApprovedBookings();
    } catch (error) {
      console.error("Error approving booking:", error);
      alert("Failed to approve booking.");
    }
  };

  const handleReject = async (bookingId) => {
    setSelectedBooking(bookingId);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const confirmReject = async () => {
    try {
      const bookingRef = doc(db, 'bookings', selectedBooking);
      await updateDoc(bookingRef, { 
        status: 'rejected',
        updatedAt: serverTimestamp(),
        rejectionReason: rejectionReason.trim() || 'No reason provided'
      });
      setShowRejectModal(false);
      setSelectedBooking(null);
      setRejectionReason('');
      alert('Booking rejected!');
    } catch(error) {
      console.error("Error rejecting booking:", error);
      alert("Failed to reject booking.");
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error("Error signing out:", error);
      alert("Failed to sign out");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-foreground/80">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background text-foreground min-h-screen">
      <div className="container mx-auto p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-primary">Principal Dashboard</h1>
          <button onClick={handleSignOut} className="bg-destructive text-white py-2 px-4 rounded-md hover:bg-destructive/90 transition-colors">Sign Out</button>
        </div>
        
        {/* Pending Requests Section */}
        <div className="mb-12">
          <h2 className="text-2xl font-semibold mb-4 text-foreground/80">Pending Booking Requests</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {requests.length > 0 ? requests.map(req => (
              <div key={req.id} className="bg-card p-6 rounded-lg shadow-card border border-border transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-primary">{req.hallName}</h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    Pending
                  </span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center text-foreground/90">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <p>{req.requesterName}</p>
                  </div>
                  <div className="flex items-center text-foreground/90">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <p className="text-sm">{req.userEmail}</p>
                  </div>
                  <div className="flex items-center text-foreground/90">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p>{req.date}</p>
                  </div>
                  <div className="flex items-center text-foreground/90">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p>{req.startTime} - {req.endTime}</p>
                  </div>
                  <div className="flex items-start text-foreground/90">
                    <svg className="w-5 h-5 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="text-sm">{req.purpose}</p>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => handleApprove(req.id, req)}
                    className="flex justify-center items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Approve
                  </button>
                  <button 
                    onClick={() => handleReject(req.id)}
                    className="flex justify-center items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Reject
                  </button>
                </div>
              </div>
            )) : (
              <div className="col-span-full flex flex-col items-center justify-center py-12 bg-card rounded-lg border border-border">
                <svg className="w-16 h-16 text-foreground/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="mt-4 text-lg text-foreground/60">No pending requests</p>
              </div>
            )}
          </div>
        </div>

        {/* Approved Bookings Section */}
        <div>
          <h2 className="text-2xl font-semibold mb-4 text-foreground/80">Approved Bookings</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {approvedBookings.length > 0 ? approvedBookings.map(booking => (
              <div key={booking.id} className="bg-card p-6 rounded-lg shadow-card border border-border">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-primary">{booking.hallName}</h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Approved
                  </span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center text-foreground/90">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <p>{booking.requesterName}</p>
                  </div>
                  <div className="flex items-center text-foreground/90">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p>{booking.date}</p>
                  </div>
                  <div className="flex items-center text-foreground/90">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p>{booking.startTime} - {booking.endTime}</p>
                  </div>
                  <div className="flex items-start text-foreground/90">
                    <svg className="w-5 h-5 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="text-sm">{booking.purpose}</p>
                  </div>
                </div>
              </div>
            )) : (
              <div className="col-span-full flex flex-col items-center justify-center py-12 bg-card rounded-lg border border-border">
                <svg className="w-16 h-16 text-foreground/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="mt-4 text-lg text-foreground/60">No approved bookings</p>
              </div>
            )}
          </div>
        </div>

        {/* Unified Calendar View */}
        <div className="mt-12">
          <h2 className="text-2xl font-semibold mb-4 text-foreground/80">Calendar (Approved + Pending)</h2>
          {(() => {
            // Combine approved + pending requests; avoid duplicates
            const map = new Map();
            [...approvedBookings, ...requests].forEach(b => { if (!map.has(b.id)) map.set(b.id, b); });
            const combined = Array.from(map.values());
            return <BookingCalendar bookings={combined} />;
          })()}
        </div>
      </div>

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card p-6 rounded-lg shadow-lg max-w-md w-full">
            <h3 className="text-xl font-semibold mb-4">Reject Booking Request</h3>
            <div className="mb-4">
              <label htmlFor="rejectionReason" className="block text-sm font-medium mb-2">
                Reason for Rejection
              </label>
              <textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please provide a reason for rejecting this booking request..."
                className="w-full p-2 border border-border rounded-md bg-background min-h-[100px]"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmReject}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
