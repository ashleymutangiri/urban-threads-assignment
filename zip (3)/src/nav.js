import './index.css';
import { auth } from './firebase.js';
import { onAuthStateChanged, signOut } from 'firebase/auth';

export function setupNavbar() {
  const navContainer = document.getElementById('navbar-container');
  if (!navContainer) return;

  const currentPath = window.location.pathname;
  
  navContainer.innerHTML = `
    <nav class="bg-white">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="flex">
            <div class="flex-shrink-0 flex items-center">
              
            </div>
            <div class="hidden sm:ml-6 sm:flex sm:space-x-8">
              <a href="/" class="${currentPath === '/' ? 'border-indigo-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'} inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">Home</a>
              <a href="/shop.html" class="${currentPath.includes('shop') ? 'border-indigo-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'} inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">Shop</a>
            </div>
          </div>
          <div class="flex items-center space-x-4">
            <div id="auth-status" class="flex items-center space-x-4 text-sm font-medium">
              <!-- Auth state will be injected here -->
            </div>
          </div>
        </div>
      </div>
    </nav>
  `;

  const authStatus = document.getElementById('auth-status');
  
  onAuthStateChanged(auth, (user) => {
    if (user) {
      authStatus.innerHTML = `
        <span class="text-gray-700 hidden sm:inline">Welcome, ${user.email}</span>
        <a href="/cart.html" class="text-gray-500 hover:text-gray-900 flex items-center gap-1">
          <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <span class="hidden sm:inline">Cart</span>
        </a>
        <button id="logout-btn" class="ml-4 text-indigo-600 hover:text-indigo-900">Log out</button>
      `;

      document.getElementById('logout-btn').addEventListener('click', async () => {
        await signOut(auth);
        window.location.href = '/';
      });
    } else {
      authStatus.innerHTML = `
        <a href="/login.html" class="text-indigo-600 hover:text-indigo-900">Log in</a>
      `;
      // If we are on a protected page it redirect
      if (currentPath.includes('cart')) {
        window.location.href = '/login.html';
      }
    }
  });
}
