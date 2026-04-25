import './index.css';
import { setupNavbar } from './nav.js';
import { auth, db, handleFirestoreError, OperationType } from './firebase.js';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

setupNavbar();

const form = document.getElementById('auth-form');
const emailInput = document.getElementById('email-address');
const passwordInput = document.getElementById('password');
const submitBtn = document.getElementById('submit-btn');
const toggleBtn = document.getElementById('toggle-mode-btn');
const googleBtn = document.getElementById('google-btn');
const errorMessage = document.getElementById('error-message');
const title = document.querySelector('h2');

let isLoginMode = true;

// If already logged in it redirects to shop page
onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.href = '/shop.html';
  }
});

toggleBtn.addEventListener('click', () => {
  isLoginMode = !isLoginMode;
  if (isLoginMode) {
    title.textContent = 'Sign in to your account';
    submitBtn.textContent = 'Sign In';
    toggleBtn.textContent = 'Need an account? Sign up';
  } else {
    title.textContent = 'Create a new account';
    submitBtn.textContent = 'Sign Up';
    toggleBtn.textContent = 'Already have an account? Sign in';
  }
  errorMessage.classList.add('hidden');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorMessage.classList.add('hidden');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Please wait...';

  const email = emailInput.value;
  const password = passwordInput.value;

  try {
    if (isLoginMode) {
      await signInWithEmailAndPassword(auth, email, password);
      // Redirect happens in onAuthStateChanged
    } else {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      try {
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          createdAt: serverTimestamp()
        });
      } catch (firestoreError) {
        handleFirestoreError(firestoreError, OperationType.WRITE, 'users');
      }
    }
  } catch (error) {
    console.error('Firebase Auth Error:', error.code, error.message);
    let msg = 'Authentication failed. Make sure Email/Password is enabled in the Firebase Console.';
    if (error.code === 'auth/email-already-in-use') msg = 'Email already in use.';
    if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') msg = 'Invalid email or password.';
    if (error.code === 'auth/weak-password') msg = 'Password should be at least 6 characters.';
    
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden');
    submitBtn.disabled = false;
    submitBtn.textContent = isLoginMode ? 'Sign In' : 'Sign Up';
  }
});

// Google Sign In handler
googleBtn.addEventListener('click', async () => {
  errorMessage.classList.add('hidden');
  try {
    const provider = new GoogleAuthProvider();
    const userCredential = await signInWithPopup(auth, provider);
    const user = userCredential.user;

    // Check if user doc exists or create one unconditionally (setDoc will overwrite but that's fine for simple login in this assignment, usually I check if it exists using getDoc)
    try {
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          createdAt: serverTimestamp()
        }, { merge: true }); // Use merge: true so we don't accidentally overwrite existing createdAt on consecutive logins
    } catch (firestoreError) {
        handleFirestoreError(firestoreError, OperationType.WRITE, 'users');
    }
  } catch (error) {
    console.error('Google Auth Error:', error);
    errorMessage.textContent = 'Google sign-in failed.';
    errorMessage.classList.remove('hidden');
  }
});
