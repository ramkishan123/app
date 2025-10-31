
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBJB6PPz6D5sBH8xZVZir7Ys2fUsV89yFY",
  authDomain: "supplier-f373f.firebaseapp.com",
  projectId: "supplier-f373f",
  storageBucket: "supplier-f373f.firebasestorage.app",
  messagingSenderId: "471652553231",
  appId: "1:471652553231:web:bbe6a871b338be41ff497a",
  measurementId: "G-X1GN8GPGKS"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const googleProvider = new GoogleAuthProvider();

export { app, auth, db, storage, googleProvider };
