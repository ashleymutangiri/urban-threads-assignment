import './index.css';
import { setupNavbar } from './nav.js';
import { auth, db, handleFirestoreError, OperationType } from './firebase.js';
import { collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

setupNavbar();

const unauthenticatedMessage = document.getElementById('unauthenticated-message');
const cartContent = document.getElementById('cart-content');
const cartItemsList = document.getElementById('cart-items-list');
const cartSubtotal = document.getElementById('cart-subtotal');
const cartTotal = document.getElementById('cart-total');

let unsubscribeCart = null;

onAuthStateChanged(auth, (user) => {
  if (user) {
    unauthenticatedMessage.classList.add('hidden');
    cartContent.classList.remove('hidden');
    loadCart(user.uid);
  } else {
    unauthenticatedMessage.classList.remove('hidden');
    cartContent.classList.add('hidden');
    if (unsubscribeCart) {
      unsubscribeCart();
      unsubscribeCart = null;
    }
  }
});

function loadCart(userId) {
  const cartRef = collection(db, 'users', userId, 'cart');
  
  unsubscribeCart = onSnapshot(cartRef, (snapshot) => {
    cartItemsList.innerHTML = '';
    let total = 0;
    
    if (snapshot.empty) {
      cartItemsList.innerHTML = '<li class="py-12 text-center text-gray-500">Your cart is empty.</li>';
      cartSubtotal.textContent = '$0.00';
      cartTotal.textContent = '$0.00';
      return;
    }

    snapshot.forEach((cartDoc) => {
      const item = { id: cartDoc.id, ...cartDoc.data() };
      total += item.price * item.quantity;
      
      const li = document.createElement('li');
      li.className = 'flex py-6 sm:py-10';
      li.innerHTML = `
        <div class="flex-shrink-0">
          <img src="${item.imageURL}" alt="${item.name}" class="w-24 h-24 rounded-md object-center object-cover sm:w-32 sm:h-32">
        </div>
        <div class="ml-4 flex-1 flex flex-col justify-between sm:ml-6">
          <div class="relative pr-9 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:pr-0">
            <div>
              <div class="flex justify-between">
                <h3 class="text-sm font-medium text-gray-700 hover:text-gray-800">
                  ${item.name}
                </h3>
              </div>
              <p class="mt-1 text-sm font-medium text-gray-900">$${item.price.toFixed(2)}</p>
            </div>
            
            <div class="mt-4 sm:mt-0 sm:pr-9">
              <label for="quantity-${item.id}" class="sr-only">Quantity, ${item.name}</label>
              <select id="quantity-${item.id}" name="quantity" class="max-w-full rounded-md border border-gray-300 py-1.5 text-base leading-5 font-medium text-gray-700 text-left shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" data-id="${item.id}">
                ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<option value="${n}" ${item.quantity === n ? 'selected' : ''}>${n}</option>`).join('')}
              </select>

              <div class="absolute top-0 right-0 sm:mt-0 sm:pr-0">
                <button type="button" class="delete-btn -m-2 p-2 inline-flex text-gray-400 hover:text-gray-500" data-id="${item.id}">
                  <span class="sr-only">Remove</span>
                  <svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
      cartItemsList.appendChild(li);
    });
    
    cartSubtotal.textContent = `$${total.toFixed(2)}`;
    cartTotal.textContent = `$${total.toFixed(2)}`;

    // Add event listeners for deletes
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        try {
          await deleteDoc(doc(db, 'users', userId, 'cart', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `users/${userId}/cart`);
        }
      });
    });

    // Add event listeners for quantity changes
    document.querySelectorAll('select[name="quantity"]').forEach(select => {
      select.addEventListener('change', async (e) => {
        const id = e.target.getAttribute('data-id');
        const newQuantity = parseInt(e.target.value);
        try {
          await setDoc(doc(db, 'users', userId, 'cart', id), { quantity: newQuantity }, { merge: true });
        } catch (error) {
           handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/cart`);
        }
      });
    });

  }, (error) => {
    handleFirestoreError(error, OperationType.GET, `users/${userId}/cart`);
  });
}
