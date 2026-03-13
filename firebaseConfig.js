// Import the functions you need from the SDKs you needimport { initializeApp } from 'firebase/app';
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAqBS24aeIAk8LOHXsxNRBAdV_r-Y9dBAM",
  authDomain: "janseva-43e77.firebaseapp.com",
  projectId: "janseva-43e77",
  storageBucket: "janseva-43e77.firebasestorage.app",
  messagingSenderId: "850632834600",
  appId: "1:850632834600:web:fb8fe6ecfd3e6a47583f1d"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);