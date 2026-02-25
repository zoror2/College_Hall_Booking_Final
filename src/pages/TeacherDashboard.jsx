import React, { useState, useEffect } from 'react';
import { auth, db, serverTimestamp, bookingsCollection, hallsCollection } from '../firebase';
import { addDoc, onSnapshot, query, where, orderBy, collection, getDocs } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import BookingCalendar from '../components/BookingCalendar';

// A reusable component for the booking form modal
function BookingModal({ hall, user, onClose, onBookingSuccess }) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Function to check if two time ranges overlap
  const timesOverlap = (start1, end1, start2, end2) => {
    return start1 < end2 && start2 < end1;
  };

  // Function to check for booking conflicts
  const checkForConflicts = async (hallId, date, startTime, endTime) => {
    try {
      // Query for approved bookings on the same hall and date
      const conflictQuery = query(
        bookingsCollection,
        where("hallId", "==", hallId),
        where("date", "==", date),
        where("status", "==", "approved")
      );
      
      const snapshot = await getDocs(conflictQuery);
      const existingBookings = snapshot.docs.map(doc => doc.data());
      
      // Check for time overlaps
      for (const booking of existingBookings) {
        if (timesOverlap(startTime, endTime, booking.startTime, booking.endTime)) {
          return {
            hasConflict: true,
            conflictingBooking: booking
          };
        }
      }
      
      return { hasConflict: false };
    } catch (error) {
      console.error("Error checking for conflicts:", error);
      throw new Error("Failed to check for booking conflicts");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    const { requesterName, bookingDate, startTime, endTime, bookingPurpose } = event.target.elements;

    try {
      // Check for conflicts first
      const conflictCheck = await checkForConflicts(
        hall.id,
        bookingDate.value,
        startTime.value,
        endTime.value
      );

      if (conflictCheck.hasConflict) {
        const conflictingBooking = conflictCheck.conflictingBooking;
        setErrorMessage(
          `This hall is already booked on ${bookingDate.value} from ${conflictingBooking.startTime} to ${conflictingBooking.endTime} by ${conflictingBooking.requesterName}. Please choose a different time or date.`
        );
        setSubmitting(false);
        return;
      }

      const newBooking = {
        hallId: hall.id,
        hallName: hall.name,
        userId: user.uid,
        userEmail: user.email,
        requesterName: requesterName.value,
        date: bookingDate.value,
        startTime: startTime.value,
        endTime: endTime.value,
        purpose: bookingPurpose.value,
        status: "pending",
        requestedAt: serverTimestamp()
      };
      
      await addDoc(bookingsCollection, newBooking);
      console.log('Booking added successfully:', newBooking);
      alert('Booking request submitted successfully!');
      onBookingSuccess();
      onClose();
    } catch (e) {
      console.error("Error adding document: ", e);
      setErrorMessage('Failed to submit booking request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-card text-card-foreground p-8 rounded-lg shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4 text-primary">Request Booking for {hall.name}</h2>
        
        {errorMessage && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Booking Conflict</h3>
                <div className="mt-2 text-sm text-red-700">
                  {errorMessage}
                </div>
              </div>
            </div>
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="requesterName" className="block text-sm font-medium mb-1">Your Name</label>
            <input type="text" id="requesterName" required className="w-full p-2 bg-background border border-border rounded-md" />
          </div>
          <div className="mb-4">
            <label htmlFor="bookingDate" className="block text-sm font-medium mb-1">Date</label>
            <input type="date" id="bookingDate" required className="w-full p-2 bg-background border border-border rounded-md" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="startTime" className="block text-sm font-medium mb-1">Start Time</label>
              <input type="time" id="startTime" required className="w-full p-2 bg-background border border-border rounded-md" />
            </div>
            <div>
              <label htmlFor="endTime" className="block text-sm font-medium mb-1">End Time</label>
              <input type="time" id="endTime" required className="w-full p-2 bg-background border border-border rounded-md" />
            </div>
          </div>
          <div className="mb-6">
            <label htmlFor="bookingPurpose" className="block text-sm font-medium mb-1">Purpose of Booking</label>
            <textarea id="bookingPurpose" rows="3" required className="w-full p-2 bg-background border border-border rounded-md"></textarea>
          </div>
          <div className="flex justify-end gap-4">
            <button type="button" onClick={onClose} className="bg-secondary text-secondary-foreground py-2 px-4 rounded-md">Cancel</button>
            <button 
              type="submit" 
              disabled={submitting}
              className="bg-primary text-primary-foreground py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Checking...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [halls, setHalls] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [approvedBookings, setApprovedBookings] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedHall, setSelectedHall] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPrincipal, setIsPrincipal] = useState(false);

  const getTodayDate = () => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`; // Local YYYY-MM-DD (no UTC shift)
  };

  const fetchMyBookings = async (user, filterDate = null) => {
    if (!user) return;
    try {
      // Base query (all of the user's bookings, ordered by date)
      const baseQuery = query(
        bookingsCollection,
        where("userId", "==", user.uid),
        orderBy("date", "asc")
      );

      const finalQuery = filterDate
        ? query(
            bookingsCollection,
            where("userId", "==", user.uid),
            where("date", "==", filterDate),
            orderBy("requestedAt", "desc")
          )
        : baseQuery;

      const snapshot = await getDocs(finalQuery);
      const bookingsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMyBookings(bookingsData);
    } catch (error) {
      console.error("Error fetching my bookings:", error);
      alert('Failed to fetch your bookings. Please try again.');
    }
  };

  const setupMyBookingsListener = (user) => {
    if (!user) return () => {};

    const myBookingsQuery = query(
      bookingsCollection,
      where("userId", "==", user.uid),
      orderBy("date", "asc")
    );

    return onSnapshot(
      myBookingsQuery,
      (snapshot) => {
        const bookingsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setMyBookings(bookingsData);
        console.log('My bookings updated:', bookingsData);
      },
      (error) => {
        console.error("Error listening to my bookings:", error);
      }
    );
  };
  
  const fetchApprovedBookings = async (filterDate = null) => {
    try {
      // Base query for ALL approved bookings ordered by date then start time
      const baseQuery = query(
        bookingsCollection,
        where("status", "==", "approved"),
        orderBy("date", "asc"),
        orderBy("startTime", "asc")
      );

      const finalQuery = filterDate
        ? query(
            bookingsCollection,
            where("status", "==", "approved"),
            where("date", "==", filterDate),
            orderBy("startTime", "asc")
          )
        : baseQuery;

      const snapshot = await getDocs(finalQuery);
      const bookingsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApprovedBookings(bookingsData);
    } catch (error) {
      console.error("Error fetching approved bookings:", error);
      alert('Failed to fetch approved bookings. Please try again.');
    }
  };

  useEffect(() => {
    const fetchHalls = async () => {
      try {
        const snapshot = await getDocs(hallsCollection);
        setHalls(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error("Error fetching halls:", error);
        alert('Failed to fetch halls. Please try again.');
      }
    };

    let unsubscribeBookings = () => {};

    const unsubscribeAuth = auth.onAuthStateChanged(async (user) => {
      console.log('Auth state changed:', user?.email); // Debug log
      if (user) {
        const idTokenResult = await user.getIdTokenResult();
        const userRole = idTokenResult.claims.role;
        console.log('User role:', userRole); // Debug log
        
        // If user is a principal, redirect to principal dashboard
        if (userRole === 'principal') {
          console.log('Redirecting principal to principal dashboard');
          navigate('/principal');
          return;
        }
        
        setCurrentUser(user);
        setIsPrincipal(false);
        fetchHalls();
        
        // Set up real-time listener for user's bookings
        unsubscribeBookings = setupMyBookingsListener(user);
        
        fetchApprovedBookings();
      } else {
        navigate('/login');
      }
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeBookings();
    };
  }, [navigate]);

  const handleBookingSuccess = () => {
    fetchMyBookings(currentUser);
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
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
      {isModalOpen && <BookingModal hall={selectedHall} user={currentUser} onClose={() => setIsModalOpen(false)} onBookingSuccess={handleBookingSuccess} />}
      
      <div className="container mx-auto p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-primary">Teacher Dashboard</h1>
          <button 
            onClick={handleSignOut} 
            className="bg-destructive text-white py-2 px-4 rounded-md hover:bg-destructive/90 transition-colors"
          >
            Sign Out
          </button>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-semibold mb-4 text-foreground/80">Available Halls</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {halls.map(hall => (
                <div key={hall.id} className="bg-card text-card-foreground p-6 rounded-lg shadow-card flex flex-col justify-between">
                  <h3 className="text-xl font-bold text-primary">{hall.name}</h3>
                  <button onClick={() => { setSelectedHall(hall); setIsModalOpen(true); }} className="mt-4 bg-primary text-primary-foreground py-2 px-4 rounded-md hover:bg-primary/90">
                    Request Booking
                  </button>
                </div>
              ))}
            </div>
          </div>
          
          <div className="lg:col-span-1">
            <h2 className="text-2xl font-semibold mb-4 text-foreground/80">My Bookings</h2>
            <div className="mb-4">
              <label htmlFor="my-bookings-filter" className="block text-sm font-medium mb-1">View my bookings for date:</label>
              <div className="flex gap-2">
                <input 
                  type="date" 
                  onChange={(e) => fetchMyBookings(currentUser, e.target.value)} 
                  id="my-bookings-filter" 
                  min={getTodayDate()}
                  className="flex-1 p-2 bg-background border border-border rounded-md"
                />
                <button
                  onClick={() => fetchMyBookings(currentUser)}
                  className="px-3 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 transition-colors"
                >
                  Show All
                </button>
              </div>
              <p className="mt-1 text-xs text-foreground/60">Showing all your bookings (use date filter for a specific day)</p>
            </div>
            <div className="space-y-3">
              {myBookings.length > 0 ? myBookings.map(b => (
                  <div key={b.id} className="bg-card p-4 rounded-md shadow-sm">
                      <h4 className="font-bold">{b.hallName}</h4>
                      <p>Date: {b.date}</p>
                      <p>Time: {b.startTime} - {b.endTime}</p>
                      <p className={`capitalize font-semibold ${
                        b.status === 'approved' ? 'text-green-600' : 
                        b.status === 'rejected' ? 'text-red-600' : 
                        'text-yellow-600'
                      }`}>{b.status}</p>
                      {b.status === 'rejected' && b.rejectionReason && (
                        <p className="text-red-500 text-sm mt-2 italic">
                          Reason: {b.rejectionReason}
                        </p>
                      )}
                  </div>
              )) : (
                <div className="text-center py-6 bg-card rounded-lg border border-border">
                  <p className="text-foreground/60">No upcoming bookings found</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12">
            <h2 className="text-2xl font-semibold mb-4 text-foreground/80">All Approved Bookings</h2>
            <div className="mb-6 max-w-sm">
                <label htmlFor="approved-bookings-filter" className="block text-sm font-medium mb-1">View approved bookings for date:</label>
                <div className="flex gap-2">
                    <input 
                        type="date" 
                        onChange={(e) => fetchApprovedBookings(e.target.value)} 
                        id="approved-bookings-filter" 
                        min={getTodayDate()}
                        className="flex-1 p-2 bg-background border border-border rounded-md"
                    />
                    <button
                        onClick={() => fetchApprovedBookings()}
                        className="px-3 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 transition-colors"
                    >
                        Show All
                    </button>
                </div>
                <p className="mt-1 text-xs text-foreground/60">Showing all approved bookings (filter optional)</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {approvedBookings.length > 0 ? approvedBookings.map(b => (
                    <div key={b.id} className="bg-card border border-border p-4 rounded-lg shadow-card transition-all hover:shadow-lg">
                        <div className="flex items-center justify-between mb-2">
                            <h4 className="font-bold text-primary text-lg">{b.hallName}</h4>
                            <span className="bg-green-100 text-green-800 text-xs font-semibold px-2.5 py-0.5 rounded">Approved</span>
                        </div>
                        <div className="space-y-2 text-foreground/80">
                            <p className="flex items-center">
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                {b.requesterName}
                            </p>
                            <p className="flex items-center">
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                {b.date}
                            </p>
                            <p className="flex items-center">
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {b.startTime} - {b.endTime}
                            </p>
                            <p className="flex items-center">
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                {b.purpose}
                            </p>
                        </div>
                    </div>
                )) : (
                    <div className="col-span-full text-center py-8 bg-card border border-border rounded-lg">
                        <svg className="mx-auto h-12 w-12 text-foreground/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <p className="mt-2 text-foreground/60">No approved bookings found for the selected period.</p>
                    </div>
                )}
            </div>
        </div>

        {(() => {
          // De-duplicate combined bookings by ID
          const all = [...approvedBookings, ...myBookings];
          const map = new Map();
            all.forEach(b => {
              if (!map.has(b.id)) map.set(b.id, b);
            });
          const combined = Array.from(map.values());
          return <BookingCalendar bookings={combined} />;
        })()}
      </div>
    </div>
  );
}