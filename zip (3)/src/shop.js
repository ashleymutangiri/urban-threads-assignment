import './index.css';
import { setupNavbar } from './nav.js';
import { auth, db, handleFirestoreError, OperationType } from './firebase.js';
import { collection, getDocs, setDoc, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

setupNavbar(); // we neeed this to initialize navbar

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  currentUser = user;
});

function showToast(message) {
  let toastContainer = document.getElementById('toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'fixed bottom-4 right-4 z-50 flex flex-col gap-2';
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  toast.className = 'bg-gray-900 text-white px-4 py-3 rounded shadow-lg transform transition-all duration-300 translate-y-full opacity-0 flex items-center gap-2';
  toast.innerHTML = `
    <svg class="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
    <span class="font-medium">${message}</span>
  `;
  toastContainer.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-full', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('translate-y-full', 'opacity-0');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}

const productsGrid = document.getElementById('products-grid');

async function loadProducts() {
  const loadingIndicator = document.getElementById('loading-indicator');
  try {
    const productsRef = collection(db, 'products');
    const snapshot = await getDocs(productsRef);
    const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    productsGrid.innerHTML = ''; // clear loading
    
    if (products.length === 0) {
      productsGrid.innerHTML = '<div class="col-span-full py-12 text-center text-gray-500">No products found.</div>';
      return;
    }

    products.forEach(product => {
      const card = document.createElement('div');
      card.className = 'group relative bg-white rounded-lg shadow-sm overflow-hidden  flex flex-col';
      card.innerHTML = `
        <div class="aspect-w-3 aspect-h-4 bg-gray-200 group-hover:opacity-75 sm:aspect-none sm:h-64">
          <img src="${product.imageURL}" alt="${product.name}" class="w-full h-full object-cover object-center sm:w-full sm:h-full">
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between">
          <div>
            <p class="text-sm text-gray-500">${product.category}</p>
            <h3 class="text-lg font-medium text-gray-900 mt-1">${product.name}</h3>
            <p class="text-sm text-gray-500 line-clamp-2 mt-2">${product.description}</p>
          </div>
          <div class="mt-4 flex flex-row items-center justify-between">
            <p class="text-lg font-bold text-gray-900">$${product.price.toFixed(2)}</p>
            <button class="add-to-cart-btn bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-md text-sm font-medium transition-colors" data-id="${product.id}" data-name="${product.name}" data-price="${product.price}" data-image="${product.imageURL}">
              Add to Cart
            </button>
          </div>
        </div>
      `;
      productsGrid.appendChild(card);
    });

    // Attach event listeners
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        if (!currentUser) {
          alert("Please log in to add items to your cart.");
          window.location.href = '/login.html';
          return;
        }
        
        const btnElem = e.currentTarget;
        const id = btnElem.getAttribute('data-id');
        const name = btnElem.getAttribute('data-name');
        const price = parseFloat(btnElem.getAttribute('data-price'));
        const imageURL = btnElem.getAttribute('data-image');
        
        try {
          const cartItemRef = doc(db, 'users', currentUser.uid, 'cart', id);
          const cartItemSnap = await getDoc(cartItemRef);
          
          if (cartItemSnap.exists()) {
            const currentQuantity = cartItemSnap.data().quantity;
            await setDoc(cartItemRef, { quantity: currentQuantity + 1 }, { merge: true });
          } else {
            await setDoc(cartItemRef, {
              productId: id,
              quantity: 1,
              name: name,
              price: price,
              imageURL: imageURL
            });
          }
          
          btnElem.textContent = 'Added!';
          btnElem.classList.replace('text-indigo-700', 'text-green-700');
          btnElem.classList.replace('bg-indigo-50', 'bg-green-50');
          
          setTimeout(() => {
            btnElem.textContent = 'Add to Cart';
            btnElem.classList.replace('text-green-700', 'text-indigo-700');
            btnElem.classList.replace('bg-green-50', 'bg-indigo-50');
          }, 1500);

          showToast(`${name} added to cart!`);
          
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}/cart`);
          console.error("Error adding to cart:", error);
          alert("Failed to add to cart.");
        }
      });
    });

  } catch (error) {
    console.error("Error loading products:", error);
    loadingIndicator.textContent = "Error loading products. Please try again.";
  }
}

loadProducts();
