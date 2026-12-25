import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const projectConfig = {
  apiKey: "AIzaSyA869486OmWRKQMmXcB7UM1gr6IwiYiUgU",
  authDomain: "m13-physioclinic.firebaseapp.com",
  projectId: "m13-physioclinic",
  storageBucket: "m13-physioclinic.firebasestorage.app",
  messagingSenderId: "149565320846",
  appId: "1:149565320846:web:d87b144fbd6f47774f63df",
};

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || projectConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || projectConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || projectConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || projectConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || projectConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || projectConfig.appId,
};

export const isFirebaseConfigured = Object.values(config).every(Boolean);
const app = isFirebaseConfigured ? initializeApp(config) : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const functions = app ? getFunctions(app) : null;
