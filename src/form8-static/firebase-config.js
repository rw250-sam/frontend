import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";

// PASTE YOUR KEYS HERE: Firebase console > Project settings > Your apps > Web app > Config
const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  storageBucket: "PASTE_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID"
};

export const app = initializeApp(firebaseConfig);
