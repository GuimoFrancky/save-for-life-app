import { initializeApp } from '@react-native-firebase/app';
import { getDatabase } from '@react-native-firebase/database';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC-B_MYww0UJQHchpAVAHvwFgwIfIsCc18",
  authDomain: "save-for-life-dbc59.firebaseapp.com",
  databaseURL: "https://save-for-life-dbc59-default-rtdb.firebaseio.com",
  projectId: "save-for-life-dbc59",
  storageBucket: "save-for-life-dbc59.firebasestorage.app",
  messagingSenderId: "26078670805",
  appId: "1:26078670805:web:ea015f8737e883fab4975c",
  measurementId: "G-95X42CK770"
};

// Initialize Firebase (this ensures the default app is created)
const app = initializeApp(firebaseConfig);

// Get database instance
const database = getDatabase(app);

export { app, database };