# College Hall Booking System

A comprehensive web application for managing hall bookings in educational institutions. This system allows teachers to request hall bookings and principals to approve/reject requests with conflict detection and calendar visualization.

## 🎯 Features

### For Teachers
- **Book Halls**: Request bookings for available halls with date, time, and purpose
- **View Booking Status**: Track pending, approved, and rejected booking requests
- **Booking History**: View all booking requests with timestamps
- **Conflict Detection**: Automatic validation prevents overlapping bookings
- **Calendar View**: Visual representation of all approved bookings

### For Principals
- **Manage Requests**: Review and approve/reject booking requests
- **Provide Feedback**: Add rejection reasons for declined requests
- **View Approved Bookings**: Monitor all approved bookings with status indicators
- **Calendar Overview**: Comprehensive calendar view of all hall bookings
- **Real-time Updates**: Instant notifications of new booking requests

### General Features
- **Role-based Access Control**: Separate dashboards for teachers and principals
- **Firebase Authentication**: Secure email/password authentication
- **Real-time Database**: Cloud Firestore for instant data synchronization
- **Responsive Design**: Modern UI built with Tailwind CSS
- **Conflict Prevention**: Prevents double-booking of halls

## 🛠️ Tech Stack

### Frontend
- **React 18.2.0** - UI library
- **Vite 5.0.0** - Build tool and dev server
- **React Router DOM 6.20.0** - Client-side routing
- **Tailwind CSS 3.3.5** - Utility-first CSS framework
- **PostCSS & Autoprefixer** - CSS processing

### Backend
- **Firebase 10.7.0** - Backend services
- **Cloud Firestore** - NoSQL database
- **Firebase Authentication** - User authentication
- **Firebase Functions** - Serverless cloud functions
- **Firebase Admin SDK 13.4.0** - Admin operations

### Development Tools
- **ESLint** - Code linting
- **Vite Plugin React** - React Fast Refresh

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v16 or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- **Firebase CLI** (optional, for deployment) - `npm install -g firebase-tools`
- **Firebase Account** - [Create one](https://firebase.google.com/)

## 🚀 Installation

### 1. Clone the Repository
```bash
git clone https://github.com/zoror2/College_Hall_Booking_Final.git
cd College_Hall_Booking_Final
```

### 2. Install Dependencies

**Frontend Dependencies:**
```bash
npm install
```

**Firebase Functions Dependencies:**
```bash
cd functions
npm install
cd ..
```

## ⚙️ Firebase Setup

### 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add Project" and follow the setup wizard
3. Enable **Authentication** (Email/Password method)
4. Create a **Cloud Firestore** database

### 2. Configure Firebase in the Project
Update `src/firebase.js` with your Firebase configuration:
```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 3. Set Up Firestore Security Rules
Deploy the security rules from `firestore.rules`:
```bash
firebase deploy --only firestore:rules
```

### 4. Initialize Service Account (for Functions)
1. Go to Firebase Console → Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. Save the JSON file as `functions/serviceAccountKey.json`

### 5. Set Up User Roles
Run the setup script to create principal accounts:
```bash
node src/utils/setupTestAccounts.js
```

## 🏃 Running the Project

### Development Mode

**Start the Frontend:**
```bash
npm run dev
```
The application will be available at `http://localhost:5173`

### Using Firebase Emulators (Local Development)

**Start Firebase Emulators:**
```bash
firebase emulators:start
```

This runs:
- Firestore Emulator (port 8080)
- Authentication Emulator (port 9099)
- Functions Emulator (port 5001)

**Update `src/firebase.js` to use emulators:**
```javascript
import { connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator } from 'firebase/firestore';

// After initializing app
connectAuthEmulator(auth, 'http://localhost:9099');
connectFirestoreEmulator(db, 'localhost', 8080);
```

## 📦 Build for Production

```bash
npm run build
```

The optimized build will be in the `dist/` directory.

**Preview Production Build:**
```bash
npm run preview
```

## 🚢 Deployment

### Deploy to Firebase Hosting
```bash
firebase deploy
```

Or deploy specific services:
```bash
firebase deploy --only hosting
firebase deploy --only functions
firebase deploy --only firestore:rules
```

## 📁 Project Structure

```
hall-booking-final/
├── src/
│   ├── components/
│   │   └── BookingCalendar.jsx      # Calendar component for viewing bookings
│   ├── pages/
│   │   ├── LoginPage.jsx            # Login page
│   │   ├── TeacherDashboard.jsx     # Teacher dashboard
│   │   └── PrincipalDashboard.jsx   # Principal dashboard
│   ├── utils/
│   │   ├── auth.js                  # Authentication utilities
│   │   ├── adminUtils.js            # Admin/role checking utilities
│   │   ├── initializeData.js        # Data initialization
│   │   └── setupTestAccounts.js     # Test account setup
│   ├── App.jsx                      # Main app component with routing
│   ├── firebase.js                  # Firebase configuration
│   ├── main.jsx                     # Entry point
│   └── index.css                    # Global styles
├── functions/
│   ├── src/
│   │   ├── index.js                 # Cloud functions
│   │   └── setPrincipalClaim.js     # Role management
│   ├── setCustomClaims.js           # Custom claims setup
│   └── package.json                 # Functions dependencies
├── public/                          # Static assets
├── firebase.json                    # Firebase configuration
├── firestore.rules                  # Firestore security rules
├── vite.config.js                   # Vite configuration
├── tailwind.config.js               # Tailwind CSS configuration
└── package.json                     # Project dependencies
```

## 👥 User Roles

### Teacher Role
- Default role for all new users
- Can create booking requests
- Can view their own bookings
- Cannot approve/reject requests

### Principal Role
- Managed via Firestore `principals` collection
- Can approve/reject booking requests
- Can view all bookings across the system
- Has administrative privileges

**To make a user a Principal:**
Add their email to Firestore collection `principals`:
```javascript
// Using Firebase Console or setup script
{
  email: "principal@example.com",
  createdAt: serverTimestamp()
}
```

## 🎨 Available Halls

The system comes pre-configured with two halls:
- **Auditorium** - Large capacity hall for events
- **Conference Room** - Medium capacity for meetings

Additional halls can be added to Firestore `halls` collection.

## 📝 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🔒 Security

- Firebase Authentication for user management
- Firestore security rules for data access control
- Role-based access control (RBAC)
- Server-side validation in Firebase Functions
- Secure API key management

## 🐛 Troubleshooting

### Issue: "Firebase index required"
**Solution:** Click the link in the error message to create the required composite index in Firebase Console.

### Issue: "Permission denied"
**Solution:** Ensure Firestore security rules are properly deployed and user roles are correctly set.

### Issue: "Cannot find module firebase"
**Solution:** Run `npm install` to install all dependencies.

### Issue: Port already in use
**Solution:** Change the port in `vite.config.js` or kill the process using the port.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -am 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.

## 👨‍💻 Author

**Zoror2**
- GitHub: [@zoror2](https://github.com/zoror2)

## 🙏 Acknowledgments

- React and Vite teams for excellent developer tools
- Firebase team for comprehensive backend services
- Tailwind CSS for modern styling utilities

---

**Made with ❤️ for educational institutions**
