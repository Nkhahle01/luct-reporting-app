// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDMgSxlsGWE8PhwXh-Paac0ohkIEEq752U",
  authDomain: "luct-reporting-app-a8613.firebaseapp.com",
  projectId: "luct-reporting-app-a8613",
  storageBucket: "luct-reporting-app-a8613.firebasestorage.app",
  messagingSenderId: "544781076172",
  appId: "1:544781076172:web:b43613d6bae34debe9a469",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(app);
const db = getFirestore(app);

// Export the instances
export { app, auth, db };
