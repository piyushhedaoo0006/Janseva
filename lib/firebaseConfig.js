// app/firebaseConfig.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAqBS24aeIAk8LOHXsxNRBAdV_r-Y9dBAM",
  authDomain: "janseva-43e77.firebaseapp.com",
  projectId: "janseva-43e77",
  storageBucket: "janseva-43e77.firebasestorage.app",
  messagingSenderId: "850632834600",
  appId: "1:850632834600:web:fb8fe6ecfd3e6a47583f1d"
};

export const app = initializeApp(firebaseConfig);

// ✅ FIXED: AsyncStorage persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);
