import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBlF8rbjYvU3ZRTwRc3XTYKEK1uM3xpDcE",
  authDomain: "kairos-a44a8.firebaseapp.com",
  projectId: "kairos-a44a8",
  storageBucket: "kairos-a44a8.firebasestorage.app",
  messagingSenderId: "675006825100",
  appId: "1:675006825100:web:14cd00720742d00cff31a9",
  measurementId: "G-MBZVMJNBHZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Analytics conditionally
let analytics: any = null;
isSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
}).catch((err) => {
  console.warn("Analytics initialization skipped:", err);
});

export const auth = getAuth(app);
export { app, analytics };
