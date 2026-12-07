import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Prod'da giriş sayfası myshelfie.space/__/auth üzerinden sunulur (next.config.ts
// rewrite). Yerelde ve önizleme adreslerinde Firebase'in kendi alan adı kullanılır.
const FIREBASE_AUTH_DOMAIN = "shelfie-7bb6c.firebaseapp.com";
const authDomain =
  typeof window !== "undefined" && window.location.hostname === "myshelfie.space"
    ? "myshelfie.space"
    : FIREBASE_AUTH_DOMAIN;

const firebaseConfig = {
  apiKey: "AIzaSyCY7ZnqQ2Bz5IQQJIhVzyAKYriUghrQ_y8",
  authDomain,
  projectId: "shelfie-7bb6c",
  storageBucket: "shelfie-7bb6c.firebasestorage.app",
  messagingSenderId: "535811303475",
  appId: "1:535811303475:web:7836ac602e863c94ef5b46",
  measurementId: "G-G2095XEX3P"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);

export default app;