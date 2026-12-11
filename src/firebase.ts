import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";

// Firebase web configuration is public client configuration.
// Protect data with Firebase Authentication and database/security rules.
const firebaseConfig = {
  apiKey: "AIzaSyDsAwUplm90XLCh-n60XXF1Dz37w8akcYU",
  authDomain: "studio-3607214974-ad41a.firebaseapp.com",
  databaseURL: "https://studio-3607214974-ad41a-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "studio-3607214974-ad41a",
  storageBucket: "studio-3607214974-ad41a.firebasestorage.app",
  messagingSenderId: "798171833576",
  appId: "1:798171833576:web:99eb4457fd8a96dc4d155d"
};

export const firebaseApp = getApps()[0] ?? initializeApp(firebaseConfig);
export const firebaseReady = true;
export const auth = getAuth(firebaseApp);
