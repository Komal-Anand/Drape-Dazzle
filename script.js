// script.js for Drape & Dazzle - Interactive Shopping & Luxury State Manager

document.addEventListener('DOMContentLoaded', function() {
  initSliders();
  initCartAndWishlist();
  initSizeButtons();
  syncWishlistHeartButtons();
});

// --- State Variables Persistence ---
let cart = JSON.parse(localStorage.getItem('drapedazzle_cart')) || JSON.parse(localStorage.getItem('dressup_cart')) || [];
let wishlist = JSON.parse(localStorage.getItem('drapedazzle_wishlist')) || JSON.parse(localStorage.getItem('dressup_wishlist')) || [];
let activeDiscount = 0;

function initCartAndWishlist() {
  updateCartBadge();
  updateWishlistBadge();
}

// --- Toast Notifications ---
function showToast(message, icon = 'fa-check-circle') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;
  
  container.appendChild(toast);

  setTimeout(() => {
    if (toast && toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  }, 3000);
}

// --- Cart Logic ---
function addToCart(id, name, price, img) {
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price: Number(price), img, qty: 1 });
  }

  saveCart();
  updateCartBadge();
  renderCart();
  toggleCartDrawer(true);
  showToast(`Added "${name}" to your shopping bag!`, 'fa-shopping-bag');
}

function updateCartQty(id, delta) {
  const item = cart.find(item => item.id === id);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== id);
  }

  saveCart();
  updateCartBadge();
  renderCart();
  if (typeof renderCartPage === 'function') renderCartPage();
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
  updateCartBadge();
  renderCart();
  if (typeof renderCartPage === 'function') renderCartPage();
  showToast('Item removed from shopping bag.', 'fa-trash-alt');
}

function saveCart() {
  localStorage.setItem('drapedazzle_cart', JSON.stringify(cart));
}

function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (badge) {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    badge.textContent = totalCount;
  }
}

function renderCart() {
  const body = document.getElementById('cart-drawer-body');
  const subtotalEl = document.getElementById('cart-subtotal-price');
  if (body) {
    if (cart.length === 0) {
      body.innerHTML = `
        <div class="cart-empty-state">
          <i class="fas fa-shopping-bag"></i>
          <p style="font-size:1.1rem; font-weight:600; color:var(--primary); margin-bottom:0.4rem;">Your shopping bag is empty</p>
          <p style="font-size:0.9rem;">Explore our high-fashion collections and discover your next favorite outfit.</p>
        </div>
      `;
      if (subtotalEl) subtotalEl.textContent = '₹0';
    } else {
      let rawSubtotal = 0;
      let html = '';

      cart.forEach(item => {
        const itemTotal = item.price * item.qty;
        rawSubtotal += itemTotal;

        html += `
          <div class="cart-item">
            <img class="cart-item-img" src="${item.img}" alt="${item.name}">
            <div class="cart-item-info">
              <div class="cart-item-title">${item.name}</div>
              <div class="cart-item-price">₹${item.price.toLocaleString('en-IN')}</div>
              <div class="cart-qty-controls">
                <button class="qty-btn" onclick="updateCartQty('${item.id}', -1)">-</button>
                <span style="font-size:0.9rem; font-weight:600;">${item.qty}</span>
                <button class="qty-btn" onclick="updateCartQty('${item.id}', 1)">+</button>
              </div>
            </div>
            <button class="cart-item-remove" onclick="removeFromCart('${item.id}')" title="Remove"><i class="fas fa-times"></i></button>
          </div>
        `;
      });

      body.innerHTML = html;

      const finalSubtotal = rawSubtotal * (1 - activeDiscount);
      if (subtotalEl) {
        subtotalEl.textContent = `₹${Math.round(finalSubtotal).toLocaleString('en-IN')}`;
      }
    }
  }

  if (typeof renderCartPage === 'function' && document.getElementById('cart-page-items-list')) {
    renderCartPage();
  }
}

function toggleCartDrawer(isOpen) {
  const drawerOverlay = document.getElementById('cart-drawer-overlay');
  if (drawerOverlay) {
    if (isOpen) {
      renderCart();
      drawerOverlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    } else {
      drawerOverlay.classList.remove('open');
      document.body.style.overflow = '';
    }
  }
}

function applyPromoCode() {
  const input = document.getElementById('promo-input');
  if (!input) return;

  const code = input.value.trim().toUpperCase();
  if (code === 'DAZZLE10' || code === 'DRESSUP10') {
    activeDiscount = 0.10;
    showToast('Promo code DAZZLE10 applied! 10% discount added.', 'fa-tags');
    renderCart();
  } else if (code === '') {
    showToast('Please enter a promo code.', 'fa-exclamation-circle');
  } else {
    showToast('Invalid promo code.', 'fa-times-circle');
  }
}

function triggerCheckout() {
  if (cart.length === 0) {
    showToast('Your shopping bag is empty!', 'fa-exclamation-circle');
    return;
  }
  toggleCartDrawer(false);
  toggleCheckoutModal(true);
}

function toggleCheckoutModal(isOpen) {
  const overlay = document.getElementById('checkout-modal-overlay');
  if (!overlay) return;

  if (isOpen) {
    let rawSubtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    let discountVal = rawSubtotal * activeDiscount;
    let finalTotal = rawSubtotal - discountVal;

    document.getElementById('co-subtotal').textContent = `₹${rawSubtotal.toLocaleString('en-IN')}`;
    if (activeDiscount > 0) {
      document.getElementById('co-discount-row').style.display = 'flex';
      document.getElementById('co-discount-val').textContent = `-₹${Math.round(discountVal).toLocaleString('en-IN')}`;
    } else {
      document.getElementById('co-discount-row').style.display = 'none';
    }
    document.getElementById('co-total').textContent = `₹${Math.round(finalTotal).toLocaleString('en-IN')}`;

    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  } else {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function selectPayment(radioEl) {
  document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('active'));
  if (radioEl && radioEl.closest('.payment-option')) {
    radioEl.closest('.payment-option').classList.add('active');
  }
}

function handlePlaceOrder(e) {
  e.preventDefault();
  
  const name = document.getElementById('cust-name').value;
  const address = document.getElementById('cust-address').value;
  const city = document.getElementById('cust-city').value;
  const selectedPayment = document.querySelector('input[name="payment"]:checked')?.value || 'UPI';

  let rawSubtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  let finalTotal = Math.round(rawSubtotal * (1 - activeDiscount));

  const randomOrderId = '#DU-' + Math.floor(10000 + Math.random() * 90000);

  document.getElementById('receipt-order-id').textContent = randomOrderId;
  document.getElementById('receipt-payment-status').textContent = `Confirmed (${selectedPayment})`;
  document.getElementById('receipt-amount').textContent = `₹${finalTotal.toLocaleString('en-IN')}`;
  document.getElementById('receipt-address').textContent = `${name}, ${address}, ${city}`;

  toggleCheckoutModal(false);

  const successOverlay = document.getElementById('success-modal-overlay');
  if (successOverlay) {
    successOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  // Clear Cart
  cart = [];
  activeDiscount = 0;
  saveCart();
  updateCartBadge();
  renderCart();
  showToast('Order confirmed!', 'fa-check-circle');
}

function closeSuccessModal() {
  const successOverlay = document.getElementById('success-modal-overlay');
  if (successOverlay) {
    successOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// --- Wishlist Logic ---
function toggleWishlist(id, name, price, img, btnEl) {
  const index = wishlist.findIndex(item => item.id === id);
  
  if (index > -1) {
    wishlist.splice(index, 1);
    showToast(`Removed "${name}" from Wishlist.`, 'fa-heart-broken');
    if (btnEl) btnEl.classList.remove('active');
  } else {
    wishlist.push({ id, name, price: Number(price), img });
    showToast(`Saved "${name}" to Wishlist!`, 'fa-heart');
    if (btnEl) btnEl.classList.add('active');
  }

  saveWishlist();
  updateWishlistBadge();
  syncWishlistHeartButtons();
}

function saveWishlist() {
  localStorage.setItem('drapedazzle_wishlist', JSON.stringify(wishlist));
}

function updateWishlistBadge() {
  const badge = document.getElementById('wishlist-badge');
  if (badge) {
    badge.textContent = wishlist.length;
  }
}

function syncWishlistHeartButtons() {
  document.querySelectorAll('.wishlist-heart-btn').forEach(btn => {
    const parent = btn.closest('.slider-item');
    if (!parent) return;
    const id = parent.getAttribute('data-id');
    const isSaved = wishlist.some(item => item.id === id);
    if (isSaved) {
      btn.classList.add('active');
      btn.querySelector('i').className = 'fas fa-heart';
    } else {
      btn.classList.remove('active');
      btn.querySelector('i').className = 'far fa-heart';
    }
  });
}

function toggleWishlistModal(isOpen) {
  const overlay = document.getElementById('wishlist-modal-overlay');
  if (!overlay) return;

  if (isOpen) {
    renderWishlist();
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  } else {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function renderWishlist() {
  const body = document.getElementById('wishlist-body');
  if (!body) return;

  if (wishlist.length === 0) {
    body.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
        <i class="far fa-heart" style="font-size: 3rem; color: #ddd; margin-bottom: 1rem;"></i>
        <p style="font-size: 1.1rem; font-weight: 600; color: var(--primary);">No saved favorites yet</p>
        <p style="font-size: 0.9rem;">Click the heart icon on any product to save it here.</p>
      </div>
    `;
    return;
  }

  let html = '';
  wishlist.forEach(item => {
    html += `
      <div class="slider-item" style="min-width: unset; max-width: unset;">
        <button class="wishlist-heart-btn active" onclick="toggleWishlist('${item.id}', '${item.name}', ${item.price}, '${item.img}')"><i class="fas fa-heart"></i></button>
        <div class="product-img-wrapper">
          <img src="${item.img}" alt="${item.name}">
        </div>
        <div class="item-name">${item.name}</div>
        <div class="item-price">₹${item.price.toLocaleString('en-IN')}</div>
        <button class="add-cart-card-btn" onclick="addToCart('${item.id}', '${item.name}', ${item.price}, '${item.img}'); toggleWishlistModal(false);"><i class="fas fa-plus"></i> Add to Bag</button>
      </div>
    `;
  });

  body.innerHTML = html;
}

// --- Quick View Modal ---
function openQuickView(arg1, arg2, arg3, arg4, arg5) {
  let id, name, price, img, desc;

  if (typeof arg2 === 'number' || (!isNaN(Number(arg2)) && typeof arg3 === 'string' && (arg3.includes('.') || arg3.includes('/')))) {
    // 4 arguments: (name, price, img, desc)
    name = arg1;
    price = Number(arg2);
    img = arg3;
    desc = arg4;
    id = String(name).toLowerCase().replace(/\s+/g, '-');
  } else {
    // 5 arguments: (id, name, price, img, desc)
    id = arg1;
    name = arg2;
    price = Number(arg3);
    img = arg4;
    desc = arg5;
  }

  const overlay = document.getElementById('quickview-modal-overlay');
  if (!overlay) return;

  document.getElementById('qv-img').src = img;
  document.getElementById('qv-title').textContent = name;
  document.getElementById('qv-price').textContent = `₹${price.toLocaleString('en-IN')}`;
  document.getElementById('qv-desc').textContent = desc || 'Designed with high attention to detail and modern elegance.';

  const addBtn = document.getElementById('qv-add-btn');
  addBtn.onclick = function() {
    addToCart(id, name, price, img);
    closeQuickView();
  };

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeQuickView() {
  const overlay = document.getElementById('quickview-modal-overlay');
  if (overlay) {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function initSizeButtons() {
  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
    });
  });
}

function toggleSizeGuideModal(isOpen) {
  const overlay = document.getElementById('sizeguide-modal-overlay');
  if (!overlay) return;

  if (isOpen) {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  } else {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function handleOverlayClick(e, overlayId) {
  if (e.target.id === overlayId) {
    if (overlayId === 'cart-drawer-overlay') toggleCartDrawer(false);
    if (overlayId === 'wishlist-modal-overlay') toggleWishlistModal(false);
    if (overlayId === 'quickview-modal-overlay') closeQuickView();
    if (overlayId === 'checkout-modal-overlay') toggleCheckoutModal(false);
    if (overlayId === 'sizeguide-modal-overlay') toggleSizeGuideModal(false);
  }
}

// --- Instant Search & Filter ---
function filterProducts() {
  const input = document.getElementById('search-input');
  if (!input) return;

  const query = input.value.toLowerCase().trim();
  const items = document.querySelectorAll('.slider-item');

  items.forEach(item => {
    const name = (item.getAttribute('data-name') || item.querySelector('.item-name')?.textContent || '').toLowerCase();
    if (name.includes(query)) {
      item.style.display = 'flex';
      item.style.opacity = '1';
    } else {
      item.style.display = 'none';
      item.style.opacity = '0';
    }
  });
}

// --- Currency Switcher ---
const currencyRates = {
  INR: { symbol: '₹', rate: 1 },
  USD: { symbol: '$', rate: 0.012 },
  EUR: { symbol: '€', rate: 0.011 }
};

let currentCurrency = 'INR';

function changeCurrency(curr) {
  if (!currencyRates[curr]) return;
  currentCurrency = curr;

  const { symbol, rate } = currencyRates[curr];

  // Update product prices in cards
  document.querySelectorAll('.slider-item').forEach(item => {
    const rawPrice = Number(item.getAttribute('data-price')) || 0;
    const priceEl = item.querySelector('.item-price');
    if (priceEl) {
      const converted = Math.round(rawPrice * rate);
      priceEl.textContent = `${symbol}${converted.toLocaleString()}`;
    }
  });

  showToast(`Currency updated to ${curr} (${symbol})`, 'fa-globe');
}

// --- Dynamic Sorting ---
function sortAllProducts() {
  const select = document.getElementById('sort-select');
  if (!select) return;

  const mode = select.value;
  const categories = ['clothes', 'ethnic', 'handbags', 'beauty', 'accessories', 'shoes'];

  categories.forEach(cat => {
    const sliderItemsContainer = document.querySelector(`#${cat}-slider .slider-items`);
    if (!sliderItemsContainer) return;

    const items = Array.from(sliderItemsContainer.querySelectorAll('.slider-item'));

    items.sort((a, b) => {
      const priceA = Number(a.getAttribute('data-price')) || 0;
      const priceB = Number(b.getAttribute('data-price')) || 0;
      const nameA = (a.getAttribute('data-name') || '').toLowerCase();
      const nameB = (b.getAttribute('data-name') || '').toLowerCase();
      const indexA = Number(a.getAttribute('data-index')) || 0;
      const indexB = Number(b.getAttribute('data-index')) || 0;

      if (mode === 'price-low') return priceA - priceB;
      if (mode === 'price-high') return priceB - priceA;
      if (mode === 'name-az') return nameA.localeCompare(nameB);
      return indexA - indexB;
    });

    items.forEach(item => sliderItemsContainer.appendChild(item));

    slidersState[cat] = 0;
    updateSlider(cat);
  });

  const sortLabels = {
    'price-low': 'Price: Low to High',
    'price-high': 'Price: High to Low',
    'name-az': 'Name: A to Z',
    'default': 'Featured'
  };

  showToast(`Sorted products by ${sortLabels[mode] || 'Featured'}`, 'fa-sort-amount-down');
}

// --- Category Sliders ---
const slidersState = {
  clothes: 0,
  ethnic: 0,
  handbags: 0,
  beauty: 0,
  accessories: 0,
  shoes: 0
};
const maxVisible = 3;

function initSliders() {
  ['clothes', 'ethnic', 'handbags', 'beauty', 'accessories', 'shoes'].forEach(cat => updateSlider(cat));
}

function updateSlider(category) {
  const container = document.getElementById(`${category}-slider`);
  if (!container) return;

  const items = Array.from(container.querySelectorAll('.slider-item'));
  const start = slidersState[category] || 0;

  items.forEach((item, idx) => {
    if (idx >= start && idx < start + maxVisible) {
      item.style.display = 'flex';
    } else {
      item.style.display = 'none';
    }
  });
}

function slideItems(category, dir) {
  const container = document.getElementById(`${category}-slider`);
  if (!container) return;

  const items = container.querySelectorAll('.slider-item');
  const maxIdx = Math.max(0, items.length - maxVisible);

  if (slidersState[category] === undefined) slidersState[category] = 0;
  slidersState[category] += dir;
  if (slidersState[category] < 0) slidersState[category] = 0;
  if (slidersState[category] > maxIdx) slidersState[category] = maxIdx;

  updateSlider(category);
}

// --- Video Controls ---
function toggleHeroSound() {
  const video = document.getElementById('hero-video');
  const btn = document.getElementById('hero-sound-btn');
  if (!video || !btn) return;

  if (video.muted) {
    video.muted = false;
    btn.innerHTML = '<i class="fas fa-volume-up"></i> Mute Sound';
  } else {
    video.muted = true;
    btn.innerHTML = '<i class="fas fa-volume-mute"></i> Sound On';
  }
}

// --- AI Style Lab Logic ---
const ensembleData = {
  wedding: {
    title: '👑 Royal Wedding Ensemble',
    items: [
      { id: 'e1', name: 'Velvet Anarkali Suit', price: 2499, img: 'images/ethnic1.png', category: 'Apparel' },
      { id: 'a3', name: 'Snakeskin Bracelets', price: 899, img: 'images/pic8.jpg', category: 'Jewelry' },
      { id: 's2', name: 'Faux-Patent Heel', price: 1299, img: 'images/pic12.jpg', category: 'Footwear' },
      { id: 'h2', name: 'Velvet Party Clutch', price: 1199, img: 'images/pic9.jpg', category: 'Bag' }
    ]
  },
  party: {
    title: '🍸 Party Night Glam Ensemble',
    items: [
      { id: 'c5', name: 'Floral Midi Dress', price: 1499, img: 'images/pic5.jpg', category: 'Apparel' },
      { id: 'a2', name: 'Snake Earrings', price: 399, img: 'images/pic7.jpg', category: 'Jewelry' },
      { id: 'h1', name: 'Quilted Shoulder Bag', price: 1599, img: 'images/bag1.png', category: 'Bag' },
      { id: 's1', name: 'Block Ankle Boots', price: 999, img: 'images/pic11.jpg', category: 'Footwear' }
    ]
  },
  office: {
    title: '💼 Modern Office Chic Ensemble',
    items: [
      { id: 'c1', name: 'Balloon Sleeve Shirt', price: 799, img: 'images/pic1.jpg', category: 'Apparel' },
      { id: 'a5', name: 'Leather Gloves', price: 499, img: 'images/pic10.jpg', category: 'Accessory' },
      { id: 'h3', name: 'Crossbody Leather Tote', price: 1899, img: 'images/pic10.jpg', category: 'Bag' },
      { id: 's3', name: 'Strappy Flat Sandals', price: 799, img: 'images/pic13.jpg', category: 'Footwear' }
    ]
  },
  streetwear: {
    title: '🌆 Urban Streetwear Ensemble',
    items: [
      { id: 'c4', name: 'Leather Bomber Jacket', price: 1299, img: 'images/pic4.jpg', category: 'Apparel' },
      { id: 'c3', name: 'Baggy Mid-Waist Pants', price: 999, img: 'images/pic3.jpg', category: 'Apparel' },
      { id: 'b1', name: 'Cat-Eye Sunglasses Set', price: 1999, img: 'images/beauty1.png', category: 'Eyewear' },
      { id: 's4', name: 'Running Trainers', price: 1499, img: 'images/pic14.jpg', category: 'Footwear' }
    ]
  }
};

let currentVibe = 'wedding';

function selectVibe(vibeId) {
  currentVibe = vibeId;
  
  // Update active pill
  document.querySelectorAll('.vibe-pill').forEach(pill => pill.classList.remove('active'));
  const activeBtn = document.getElementById(`vibe-${vibeId}`);
  if (activeBtn) activeBtn.classList.add('active');

  const ensemble = ensembleData[vibeId];
  if (!ensemble) return;

  const cardContainer = document.getElementById('ensemble-card');
  if (!cardContainer) return;

  let gridHtml = '';
  let totalPrice = 0;

  ensemble.items.forEach(item => {
    totalPrice += item.price;
    gridHtml += `
      <div class="ensemble-item-card">
        <span style="font-size:0.7rem; font-weight:700; color:var(--maroon); text-transform:uppercase;">${item.category}</span>
        <img src="${item.img}" alt="${item.name}">
        <div class="ensemble-item-title">${item.name}</div>
        <div class="ensemble-item-price">₹${item.price.toLocaleString('en-IN')}</div>
      </div>
    `;
  });

  const discountedPrice = Math.round(totalPrice * 0.85); // 15% bundle discount!

  cardContainer.innerHTML = `
    <h3 style="font-family:var(--font-serif); font-size:1.8rem; color:#fff; margin-bottom:1.5rem;">${ensemble.title}</h3>
    <div class="ensemble-grid">${gridHtml}</div>
    <div class="ensemble-footer-bar">
      <div class="ensemble-pricing-info">
        <div class="ensemble-bundle-title">Special Bundle Price (15% OFF)</div>
        <div class="ensemble-total-price">
          ₹${discountedPrice.toLocaleString('en-IN')} 
          <span style="font-size:1rem; text-decoration:line-through; color:rgba(255,255,255,0.5); font-weight:400; margin-left:0.5rem;">₹${totalPrice.toLocaleString('en-IN')}</span>
        </div>
      </div>
      <button class="add-ensemble-btn" onclick="addEnsembleToCart('${vibeId}')">
        <i class="fas fa-shopping-bag"></i> Add Complete Outfit To Cart
      </button>
    </div>
  `;
}

function addEnsembleToCart(vibeId) {
  const ensemble = ensembleData[vibeId];
  if (!ensemble) return;

  ensemble.items.forEach(item => {
    const existing = cart.find(c => c.id === item.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ id: item.id, name: item.name, price: item.price, img: item.img, qty: 1 });
    }
  });

  saveCart();
  updateCartBadge();
  renderCart();
  toggleCartDrawer(true);
  showToast(`Added full "${ensemble.title}" to your shopping bag!`, 'fa-wand-magic-sparkles');
}

// --- Flash Sale Live Timer ---
let timerSecondsTotal = 4 * 3600 + 23 * 60 + 45;

function startFlashTimer() {
  setInterval(() => {
    if (timerSecondsTotal <= 0) return;
    timerSecondsTotal--;

    const h = Math.floor(timerSecondsTotal / 3600);
    const m = Math.floor((timerSecondsTotal % 3600) / 60);
    const s = timerSecondsTotal % 60;

    const elH = document.getElementById('timer-hours');
    const elM = document.getElementById('timer-minutes');
    const elS = document.getElementById('timer-seconds');

    if (elH) elH.textContent = String(h).padStart(2, '0');
    if (elM) elM.textContent = String(m).padStart(2, '0');
    if (elS) elS.textContent = String(s).padStart(2, '0');
  }, 1000);
}

function applyFlashCoupon() {
  activeDiscount = 0.30;
  showToast('Flash Sale coupon applied! 30% discount unlocked.', 'fa-bolt');
  renderCart();
  toggleCartDrawer(true);
}

// --- Dynamic Category Page Grid Renderer ---
function renderCategoryGrid(categoryKey) {
  const container = document.getElementById('category-products-grid');
  if (!container) return;

  const productsDataObj = (typeof productsData !== 'undefined' ? productsData : window.productsData) || {};
  const rawProducts = productsDataObj[categoryKey] || [];
  
  const priceFilter = document.querySelector('input[name="price-filter"]:checked')?.value || 'all';
  const ratingFilter = document.querySelector('input[name="rating-filter"]:checked')?.value || 'all';
  const sortMode = document.getElementById('sort-select')?.value || 'default';
  const searchQuery = document.getElementById('search-input')?.value.toLowerCase().trim() || '';

  let filtered = rawProducts.filter(item => {
    if (searchQuery && !item.name.toLowerCase().includes(searchQuery)) return false;

    if (priceFilter === 'under1000' && item.price >= 1000) return false;
    if (priceFilter === '1000to2000' && (item.price < 1000 || item.price > 2000)) return false;
    if (priceFilter === 'over2000' && item.price <= 2000) return false;

    if (ratingFilter === '4.8' && item.rating < 4.8) return false;
    if (ratingFilter === '4.9' && item.rating < 4.9) return false;

    return true;
  });

  if (sortMode === 'price-low') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortMode === 'price-high') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sortMode === 'name-az') {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortMode === 'top-rated') {
    filtered.sort((a, b) => b.rating - a.rating);
  }

  const countEl = document.getElementById('category-item-count');
  if (countEl) {
    countEl.textContent = `${filtered.length} Items Found`;
  }

  const rate = currencyRates[currentCurrency]?.rate || 1;
  const symbol = currencyRates[currentCurrency]?.symbol || '₹';

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
        <i class="fas fa-search" style="font-size: 3rem; color: #ccc; margin-bottom: 1rem;"></i>
        <h3 style="font-family: var(--font-serif); font-size: 1.5rem; color: var(--primary);">No items found</h3>
        <p style="font-size: 0.95rem; margin-top: 0.4rem;">Try resetting your filters or adjusting your search term.</p>
        <button class="reset-filters-btn" onclick="resetCategoryFilters('${categoryKey}')" style="max-width: 200px; margin: 1.2rem auto 0 auto;">Reset Filters</button>
      </div>
    `;
    return;
  }

  let html = '';
  filtered.forEach(item => {
    const isSaved = wishlist.some(w => w.id === item.id);
    const convertedPrice = Math.round(item.price * rate);
    const convertedOriginalPrice = Math.round(item.originalPrice * rate);

    html += `
      <div class="slider-item" data-id="${item.id}" data-price="${item.price}" data-name="${item.name}" style="min-width:unset; width:100%;">
        <button class="wishlist-heart-btn ${isSaved ? 'active' : ''}" onclick="toggleWishlist('${item.id}', '${item.name.replace(/'/g, "\\'")}', ${item.price}, '${item.img}', this)">
          <i class="${isSaved ? 'fas' : 'far'} fa-heart"></i>
        </button>
        <div class="product-img-wrapper" onclick="openQuickView('${item.name.replace(/'/g, "\\'")}', ${item.price}, '${item.img}', '${item.desc.replace(/'/g, "\\'")}')">
          <img src="${item.img}" alt="${item.name}">
          <span class="product-badge">${item.tag}</span>
        </div>
        <div class="product-details-info" style="padding: 1.2rem;">
          <div class="product-rating" style="display:flex; align-items:center; gap:0.3rem; margin-bottom:0.4rem; font-size:0.85rem;">
            <i class="fas fa-star" style="color:#ffc107;"></i> 
            <span style="font-weight:700; color:var(--primary);">${item.rating}</span> 
            <span style="color:var(--text-muted); font-size:0.78rem;">(${item.reviews})</span>
          </div>
          <div class="item-name" style="font-weight:600; font-size:1.05rem; margin-bottom:0.3rem;">${item.name}</div>
          <div class="item-price-group" style="display:flex; align-items:center; gap:0.6rem; margin-bottom:1rem;">
            <span class="item-price" style="font-size:1.1rem; font-weight:700; color:var(--maroon);">${symbol}${convertedPrice.toLocaleString()}</span>
            <span class="item-original-price" style="font-size:0.85rem; text-decoration:line-through; color:var(--text-muted);">${symbol}${convertedOriginalPrice.toLocaleString()}</span>
          </div>
          <div class="card-action-btns" style="display:flex; gap:0.5rem;">
            <button class="add-cart-card-btn" style="flex:1;" onclick="addToCart('${item.id}', '${item.name.replace(/'/g, "\\'")}', ${item.price}, '${item.img}')">
              <i class="fas fa-shopping-bag"></i> Add to Bag
            </button>
            <button class="quickview-card-btn" style="width:42px; height:42px; border-radius:12px; border:1px solid var(--border-light); background:var(--bg-light); cursor:pointer;" onclick="openQuickView('${item.name.replace(/'/g, "\\'")}', ${item.price}, '${item.img}', '${item.desc.replace(/'/g, "\\'")}')" title="Quick View">
              <i class="fas fa-eye" style="color:var(--primary);"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

function resetCategoryFilters(categoryKey) {
  document.querySelectorAll('input[name="price-filter"]').forEach(el => el.checked = (el.value === 'all'));
  document.querySelectorAll('input[name="rating-filter"]').forEach(el => el.checked = (el.value === 'all'));
  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) sortSelect.value = 'default';
  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.value = '';

  renderCategoryGrid(categoryKey);
}

// Auto init first vibe & flash timer & category page if applicable
function initCategoryPage() {
  const catContainer = document.getElementById('category-products-grid');
  if (catContainer) {
    const currentCat = catContainer.getAttribute('data-category');
    if (currentCat) {
      renderCategoryGrid(currentCat);
    }
  }
}

document.addEventListener('DOMContentLoaded', function() {
  if (typeof selectVibe === 'function' && document.getElementById('ensemble-card')) {
    selectVibe('wedding');
  }
  startFlashTimer();
  initCategoryPage();
});

// Run immediately in case DOM is ready
initCategoryPage();

// --- Cart Page Specific Rendering Functions ---
function renderCartPage() {
  const container = document.getElementById('cart-page-items-list');
  if (!container) return;

  const countBadgeText = document.getElementById('cart-items-count-text');
  const subtotalEl = document.getElementById('cp-subtotal-val');
  const discountRow = document.getElementById('cp-discount-row');
  const discountValEl = document.getElementById('cp-discount-val');
  const totalEl = document.getElementById('cp-total-val');

  const curr = (typeof currentCurrency !== 'undefined' && currentCurrency) ? currentCurrency : 'INR';
  const ratesObj = (typeof currencyRates !== 'undefined' && currencyRates) ? currencyRates : { INR: { symbol: '₹', rate: 1 } };
  const rate = ratesObj[curr]?.rate || 1;
  const symbol = ratesObj[curr]?.symbol || '₹';

  const totalItemCount = cart.reduce((sum, item) => sum + item.qty, 0);
  if (countBadgeText) {
    countBadgeText.textContent = `${totalItemCount} Item${totalItemCount === 1 ? '' : 's'}`;
  }

  if (cart.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
        <i class="fas fa-shopping-bag" style="font-size: 3.5rem; color: #ddd; margin-bottom: 1.2rem;"></i>
        <h3 style="font-family: var(--font-serif); font-size: 1.8rem; color: var(--primary); margin-bottom: 0.5rem;">Your Cart is Empty</h3>
        <p style="font-size: 0.95rem; margin-bottom: 1.8rem; max-width: 400px; margin-left: auto; margin-right: auto;">Looks like you haven't added any luxury pieces to your shopping cart yet.</p>
        <a href="clothes.html" class="cta-primary" style="text-decoration: none; display: inline-block; padding: 0.8rem 2rem; border-radius: 30px;">Explore Collections</a>
      </div>
    `;
    if (subtotalEl) subtotalEl.textContent = `${symbol}0`;
    if (totalEl) totalEl.textContent = `${symbol}0`;
    updateFreeShippingProgress(0);
    renderCartRecommendedItems();
    return;
  }

  let rawSubtotal = 0;
  let html = '';

  cart.forEach(item => {
    const itemTotal = item.price * item.qty;
    rawSubtotal += itemTotal;

    const convertedUnitPrice = Math.round(item.price * rate);
    const convertedItemTotal = Math.round(itemTotal * rate);

    const safeName = item.name.replace(/'/g, "\\'");

    html += `
      <div class="cart-item-row">
        <img class="cart-item-row-img" src="${item.img}" alt="${item.name}">
        <div class="cart-item-row-details">
          <div class="cart-item-row-title">${item.name}</div>
          <div class="cart-item-row-meta">
            <span>Size: Standard</span> • 
            <span style="color:#2e7d32; font-weight:600;"><i class="fas fa-check"></i> In Stock</span>
          </div>
          <div class="cart-item-row-price">${symbol}${convertedUnitPrice.toLocaleString()} each</div>
        </div>

        <div class="cart-row-qty-box">
          <button class="cart-row-qty-btn" onclick="updateCartQty('${item.id}', -1)" title="Decrease">-</button>
          <span style="font-size: 0.95rem; font-weight: 700; width: 20px; text-align: center;">${item.qty}</span>
          <button class="cart-row-qty-btn" onclick="updateCartQty('${item.id}', 1)" title="Increase">+</button>
        </div>

        <div class="cart-row-actions">
          <div style="font-weight: 700; font-size: 1.1rem; color: var(--primary); min-width: 80px; text-align: right;">${symbol}${convertedItemTotal.toLocaleString()}</div>
          <button class="cart-row-remove-btn" onclick="removeFromCart('${item.id}')" title="Remove Item"><i class="fas fa-trash-alt"></i></button>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  const discountAmount = rawSubtotal * activeDiscount;
  const finalTotal = rawSubtotal - discountAmount;

  if (subtotalEl) subtotalEl.textContent = `${symbol}${Math.round(rawSubtotal * rate).toLocaleString()}`;
  if (activeDiscount > 0) {
    if (discountRow) discountRow.style.display = 'flex';
    if (discountValEl) discountValEl.textContent = `-${symbol}${Math.round(discountAmount * rate).toLocaleString()}`;
  } else {
    if (discountRow) discountRow.style.display = 'none';
  }
  if (totalEl) totalEl.textContent = `${symbol}${Math.round(finalTotal * rate).toLocaleString()}`;

  updateFreeShippingProgress(rawSubtotal);
  renderCartRecommendedItems();
}

function updateFreeShippingProgress(subtotal) {
  const goal = 1999;
  const msgEl = document.getElementById('free-shipping-msg');
  const fillEl = document.getElementById('shipping-progress-fill');

  if (!msgEl || !fillEl) return;

  if (subtotal >= goal) {
    msgEl.innerHTML = `<i class="fas fa-check-circle" style="color:#2e7d32;"></i> <span>Congratulations! You unlocked <strong>FREE Express Shipping</strong>!</span>`;
    fillEl.style.width = '100%';
  } else {
    const diff = goal - subtotal;
    const pct = Math.min(100, Math.round((subtotal / goal) * 100));
    msgEl.innerHTML = `<i class="fas fa-truck-fast" style="color:var(--maroon);"></i> <span>Add <strong>₹${diff.toLocaleString('en-IN')}</strong> more to unlock <strong>FREE Express Shipping</strong>!</span>`;
    fillEl.style.width = `${pct}%`;
  }
}

function renderCartRecommendedItems() {
  const container = document.getElementById('cart-recommended-grid');
  if (!container) return;

  const productsDataObj = (typeof productsData !== 'undefined' ? productsData : window.productsData) || {};
  const items = [
    ...(productsDataObj.clothes || []).slice(0, 1),
    ...(productsDataObj.handbags || []).slice(0, 1),
    ...(productsDataObj.shoes || []).slice(0, 1)
  ];

  const curr = (typeof currentCurrency !== 'undefined' && currentCurrency) ? currentCurrency : 'INR';
  const ratesObj = (typeof currencyRates !== 'undefined' && currencyRates) ? currencyRates : { INR: { symbol: '₹', rate: 1 } };
  const rate = ratesObj[curr]?.rate || 1;
  const symbol = ratesObj[curr]?.symbol || '₹';

  let html = '';
  items.forEach(item => {
    const isSaved = wishlist.some(w => w.id === item.id);
    const convertedPrice = Math.round(item.price * rate);
    const convertedOriginalPrice = Math.round(item.originalPrice * rate);

    const safeName = item.name.replace(/'/g, "\\'");
    const safeDesc = (item.desc || '').replace(/'/g, "\\'");

    html += `
      <div class="slider-item" data-id="${item.id}" data-price="${item.price}" data-name="${item.name}" style="min-width:unset; width:100%;">
        <button class="wishlist-heart-btn ${isSaved ? 'active' : ''}" onclick="toggleWishlist('${item.id}', '${safeName}', ${item.price}, '${item.img}', this)">
          <i class="${isSaved ? 'fas' : 'far'} fa-heart"></i>
        </button>
        <div class="product-img-wrapper" onclick="openQuickView('${item.id}', '${safeName}', ${item.price}, '${item.img}', '${safeDesc}')">
          <img src="${item.img}" alt="${item.name}">
          <span class="product-badge">${item.tag}</span>
        </div>
        <div class="product-details-info" style="padding: 1.2rem;">
          <div class="item-name" style="font-weight:600; font-size:1.05rem; margin-bottom:0.3rem;">${item.name}</div>
          <div class="item-price-group" style="display:flex; align-items:center; gap:0.6rem; margin-bottom:1rem;">
            <span class="item-price" style="font-size:1.1rem; font-weight:700; color:var(--maroon);">${symbol}${convertedPrice.toLocaleString()}</span>
            <span class="item-original-price" style="font-size:0.85rem; text-decoration:line-through; color:var(--text-muted);">${symbol}${convertedOriginalPrice.toLocaleString()}</span>
          </div>
          <button class="add-cart-card-btn" onclick="addToCart('${item.id}', '${safeName}', ${item.price}, '${item.img}')">
            <i class="fas fa-shopping-bag"></i> Add to Bag
          </button>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

function clearFullCart() {
  if (cart.length === 0) return;
  cart = [];
  saveCart();
  updateCartBadge();
  renderCart();
  renderCartPage();
  showToast('Shopping cart cleared.', 'fa-trash-alt');
}

function applyCartPagePromo() {
  const input = document.getElementById('cart-page-promo-input');
  if (!input) return;

  const code = input.value.trim().toUpperCase();
  if (code === 'DAZZLE10' || code === 'DRESSUP10') {
    activeDiscount = 0.10;
    showToast('Promo code DAZZLE10 applied! 10% Off.', 'fa-tags');
    renderCart();
    renderCartPage();
  } else if (code === '') {
    showToast('Please enter a promo code.', 'fa-exclamation-circle');
  } else {
    showToast('Invalid promo code.', 'fa-times-circle');
  }
}

// Auto render cart page if present
if (document.getElementById('cart-page-items-list')) {
  renderCartPage();
}

// --- Orders Management & Real-Time Package Tracker ---
let orders = JSON.parse(localStorage.getItem('drapedazzle_orders')) || [];

function saveOrders() {
  localStorage.setItem('drapedazzle_orders', JSON.stringify(orders));
}

function updateOrdersBadge() {
  const badge = document.getElementById('orders-badge');
  if (badge) {
    badge.textContent = orders.length;
  }
}

function toggleOrdersModal(isOpen) {
  const overlay = document.getElementById('orders-modal-overlay');
  if (!overlay) return;
  if (isOpen) {
    renderOrdersModal();
    overlay.style.display = 'flex';
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  } else {
    overlay.style.display = 'none';
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function renderOrdersModal() {
  const body = document.getElementById('orders-modal-body');
  if (!body) return;

  if (orders.length === 0) {
    body.innerHTML = `
      <div style="text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
        <i class="fas fa-box-open" style="font-size: 3rem; color: #ccc; margin-bottom: 1rem;"></i>
        <p style="font-size: 1.1rem; font-weight: 600; color: var(--primary);">No orders placed yet</p>
        <p style="font-size: 0.9rem;">Your completed purchases and real-time package tracking will appear here.</p>
      </div>
    `;
    return;
  }

  let html = '';
  orders.forEach(order => {
    const stages = ['Placed', 'Inspected', 'Shipped', 'Out for Delivery', 'Delivered'];
    let activeIdx = 0;
    if (order.status === 'Processing' || order.status === 'Placed') activeIdx = 0;
    else if (order.status === 'Inspected') activeIdx = 1;
    else if (order.status === 'Shipped') activeIdx = 2;
    else if (order.status === 'Out for Delivery') activeIdx = 3;
    else if (order.status === 'Delivered') activeIdx = 4;

    const progressWidth = (activeIdx / 4) * 100;

    let itemsHtml = order.items.map(item => `
      <div style="display:flex; align-items:center; gap:0.8rem; margin-bottom:0.5rem;">
        <img src="${item.img}" style="width:45px; height:45px; object-fit:cover; border-radius:8px;">
        <div style="flex:1;">
          <div style="font-weight:600; font-size:0.9rem;">${item.name}</div>
          <div style="font-size:0.78rem; color:var(--text-muted);">Qty: ${item.qty} | Size: ${item.size || 'M'}</div>
        </div>
        <div style="font-weight:700; font-size:0.9rem;">₹${(item.price * item.qty).toLocaleString('en-IN')}</div>
      </div>
    `).join('');

    html += `
      <div class="order-card" style="background:var(--bg-light); border:1px solid var(--border-light); border-radius:16px; padding:1.2rem; margin-bottom:1.2rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-light); padding-bottom:0.8rem; margin-bottom:1rem;">
          <div>
            <span style="font-weight:800; font-size:1.05rem; color:var(--primary);">${order.id}</span>
            <span style="font-size:0.8rem; color:var(--text-muted); margin-left:0.6rem;"><i class="far fa-calendar-alt"></i> ${order.date}</span>
          </div>
          <div>
            <span class="badge" style="background:${order.status === 'Cancelled' ? '#e63946' : '#2e7d32'}; color:#fff; padding:0.4rem 0.8rem; font-size:0.75rem;">${order.status}</span>
          </div>
        </div>

        <div style="margin-bottom:1rem;">${itemsHtml}</div>

        <!-- Visual Package Tracker Stepper -->
        <div class="order-stepper">
          <div class="stepper-progress-line" style="width: ${progressWidth}%;"></div>
          ${stages.map((stage, idx) => `
            <div class="stepper-step ${idx < activeIdx ? 'completed' : (idx === activeIdx ? 'active' : '')}">
              <div class="stepper-icon">
                <i class="fas ${idx < activeIdx ? 'fa-check' : (idx === 0 ? 'fa-receipt' : (idx === 1 ? 'fa-search' : (idx === 2 ? 'fa-truck' : (idx === 3 ? 'fa-shipping-fast' : 'fa-home'))))}"></i>
              </div>
              <span class="stepper-label">${stage}</span>
            </div>
          `).join('')}
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border-light); padding-top:0.8rem; margin-top:1rem;">
          <div style="font-size:0.9rem;">
            <span>Total Paid: </span><strong style="color:var(--maroon); font-size:1.1rem;">₹${order.total.toLocaleString('en-IN')}</strong>
            <span style="font-size:0.78rem; color:var(--text-muted);"> (${order.paymentMode})</span>
          </div>
          <div style="display:flex; gap:0.5rem;">
            <button class="cta-secondary" style="padding:0.4rem 0.9rem; font-size:0.8rem; border-radius:8px;" onclick="printOrderInvoice('${order.id}')"><i class="fas fa-file-invoice"></i> Printable Invoice</button>
            ${order.status === 'Processing' ? `<button style="background:#fff; border:1px solid #e63946; color:#e63946; padding:0.4rem 0.8rem; border-radius:8px; font-size:0.8rem; cursor:pointer;" onclick="cancelOrder('${order.id}')">Cancel Order</button>` : ''}
          </div>
        </div>
      </div>
    `;
  });

  body.innerHTML = html;
}

function cancelOrder(orderId) {
  const ord = orders.find(o => o.id === orderId);
  if (ord) {
    ord.status = 'Cancelled';
    saveOrders();
    renderOrdersModal();
    showToast(`Order ${orderId} has been cancelled.`, 'fa-undo');
  }
}

// --- Interactive Payment Tabs & Card 3D Flip ---
function switchPaymentTab(tabName) {
  document.querySelectorAll('.pay-tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.pay-tab-content').forEach(c => c.style.display = 'none');

  const selectedBtn = document.getElementById(`pay-tab-btn-${tabName}`);
  const selectedContent = document.getElementById(`pay-tab-content-${tabName}`);

  if (selectedBtn) selectedBtn.classList.add('active');
  if (selectedContent) selectedContent.style.display = 'block';

  const radio = document.querySelector(`input[name="payment"][value="${tabName}"]`);
  if (radio) radio.checked = true;
}

function updateCardPreview() {
  const numInput = document.getElementById('card-num-input');
  const nameInput = document.getElementById('card-name-input');
  const expInput = document.getElementById('card-exp-input');
  const cvvInput = document.getElementById('card-cvv-input');

  const numDisplay = document.getElementById('card-num-display');
  const nameDisplay = document.getElementById('card-name-display');
  const expDisplay = document.getElementById('card-exp-display');
  const cvvDisplay = document.getElementById('card-cvv-display');
  const brandDisplay = document.getElementById('card-brand-display');

  if (numInput && numDisplay) {
    let raw = numInput.value.replace(/\D/g, '').substring(0, 16);
    let formatted = raw.replace(/(.{4})/g, '$1 ').trim();
    numDisplay.textContent = formatted || '•••• •••• •••• ••••';

    if (raw.startsWith('4')) brandDisplay.textContent = 'VISA';
    else if (raw.startsWith('5')) brandDisplay.textContent = 'MASTERCARD';
    else if (raw.startsWith('3')) brandDisplay.textContent = 'AMEX';
    else brandDisplay.textContent = 'LUXURY CARD';
  }

  if (nameInput && nameDisplay) nameDisplay.textContent = nameInput.value.toUpperCase() || 'YOUR NAME';
  if (expInput && expDisplay) expDisplay.textContent = expInput.value || 'MM/YY';
  if (cvvInput && cvvDisplay) cvvDisplay.textContent = cvvInput.value || '•••';
}

function flipCard(isFlipped) {
  const card3d = document.getElementById('credit-card-3d');
  if (!card3d) return;
  if (isFlipped) card3d.classList.add('flipped');
  else card3d.classList.remove('flipped');
}

// --- Enhanced Order Placement with Security Spinner ---
function handlePlaceOrder(e) {
  e.preventDefault();

  const name = document.getElementById('cust-name').value;
  const address = document.getElementById('cust-address').value;
  const city = document.getElementById('cust-city').value;
  const pin = document.getElementById('cust-pin').value;
  const selectedPayment = document.querySelector('input[name="payment"]:checked')?.value || 'UPI';

  let rawSubtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  let finalTotal = Math.round(rawSubtotal * (1 - activeDiscount));

  const spinnerOverlay = document.getElementById('processing-overlay');
  const spinnerMsg = document.getElementById('spinner-status-msg');

  if (spinnerOverlay) {
    spinnerOverlay.classList.add('active');
    if (spinnerMsg) spinnerMsg.textContent = 'Encrypting 256-Bit Payment Credentials...';
  }

  setTimeout(() => {
    if (spinnerMsg) spinnerMsg.textContent = `Authorizing Payment via ${selectedPayment}...`;

    setTimeout(() => {
      if (spinnerOverlay) spinnerOverlay.classList.remove('active');

      const randomOrderId = '#DU-' + Math.floor(10000 + Math.random() * 90000);
      const orderObj = {
        id: randomOrderId,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        items: [...cart],
        subtotal: rawSubtotal,
        total: finalTotal,
        customer: name,
        address: `${address}, ${city} - ${pin}`,
        paymentMode: selectedPayment,
        status: 'Processing'
      };

      orders.unshift(orderObj);
      saveOrders();
      updateOrdersBadge();

      document.getElementById('receipt-order-id').textContent = randomOrderId;
      document.getElementById('receipt-payment-status').textContent = `Confirmed (${selectedPayment})`;
      document.getElementById('receipt-amount').textContent = `₹${finalTotal.toLocaleString('en-IN')}`;
      document.getElementById('receipt-address').textContent = `${name}, ${address}, ${city}`;

      toggleCheckoutModal(false);

      const successOverlay = document.getElementById('success-modal-overlay');
      if (successOverlay) {
        successOverlay.classList.add('open');
        document.body.style.overflow = 'hidden';
      }

      // Clear Cart
      cart = [];
      activeDiscount = 0;
      saveCart();
      updateCartBadge();
      renderCart();
      showToast('Order placed successfully!', 'fa-check-circle');
    }, 1200);
  }, 1000);
}

// --- Printable Invoice Modal Generator ---
function printOrderInvoice(orderId) {
  const ord = orders.find(o => o.id === orderId);
  if (!ord) return;

  const gst = Math.round(ord.total * 0.18);
  const baseTotal = ord.total - gst;

  const modalHtml = `
    <div class="checkout-modal-overlay open" id="printable-invoice-modal">
      <div class="invoice-modal-content">
        <div class="no-print" style="display:flex; justify-content:space-between; margin-bottom:1.5rem;">
          <button class="cta-primary" onclick="window.print()"><i class="fas fa-print"></i> Print Invoice / Save PDF</button>
          <button class="close-drawer-btn" onclick="document.getElementById('printable-invoice-modal').remove()"><i class="fas fa-times"></i> Close</button>
        </div>

        <div class="invoice-header">
          <div>
            <h2 style="font-family:var(--font-serif); font-size:1.8rem; color:var(--maroon); margin-bottom:0.3rem;">Drape &amp; Dazzle</h2>
            <p style="font-size:0.85rem; color:#555;">High Fashion Luxury Boutique India Pvt. Ltd.<br>Connaught Place, New Delhi 110001</p>
          </div>
          <div style="text-align:right;">
            <h3 style="margin-bottom:0.3rem;">TAX INVOICE</h3>
            <p style="font-size:0.85rem; color:#555;"><strong>Invoice No:</strong> ${ord.id}</p>
            <p style="font-size:0.85rem; color:#555;"><strong>Date:</strong> ${ord.date}</p>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:1.5rem; font-size:0.9rem;">
          <div>
            <strong style="color:var(--primary);">Billed To:</strong><br>
            ${ord.customer}<br>
            ${ord.address}<br>
            Payment Mode: ${ord.paymentMode}
          </div>
          <div style="text-align:right;">
            <strong style="color:var(--primary);">Shipping Details:</strong><br>
            Express Luxury Delivery<br>
            Status: <span style="color:#2e7d32; font-weight:700;">${ord.status}</span>
          </div>
        </div>

        <table class="invoice-table">
          <thead>
            <tr>
              <th>Item Description</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${ord.items.map(item => `
              <tr>
                <td>${item.name} (Size: ${item.size || 'M'})</td>
                <td>${item.qty}</td>
                <td>₹${item.price.toLocaleString('en-IN')}</td>
                <td>₹${(item.price * item.qty).toLocaleString('en-IN')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="display:flex; justify-content:space-between; align-items:flex-end; border-top:2px solid #eee; padding-top:1rem;">
          <div>
            <p style="font-size:0.8rem; color:#777;">Thank you for shopping with Drape &amp; Dazzle.<br>This is a computer-generated tax invoice.</p>
          </div>
          <div style="width:250px; text-align:right; font-size:0.92rem;">
            <div style="display:flex; justify-content:space-between; margin-bottom:0.4rem;"><span>Taxable Value:</span><span>₹${baseTotal.toLocaleString('en-IN')}</span></div>
            <div style="display:flex; justify-content:space-between; margin-bottom:0.4rem;"><span>IGST (18%):</span><span>₹${gst.toLocaleString('en-IN')}</span></div>
            <div style="display:flex; justify-content:space-between; font-weight:800; font-size:1.15rem; color:var(--maroon); border-top:1px solid #ccc; padding-top:0.4rem;"><span>Grand Total:</span><span>₹${ord.total.toLocaleString('en-IN')}</span></div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

// Initialize Orders Badge on page load
document.addEventListener('DOMContentLoaded', function() {
  updateOrdersBadge();
});

// --- Dedicated Payment Gateway & Live QR Scanner Workflow ---
let pendingOrderDetails = null;
let pgTimerInterval = null;

function proceedToPaymentGateway(e) {
  if (e) e.preventDefault();

  const name = document.getElementById('cust-name')?.value;
  const phone = document.getElementById('cust-phone')?.value || '9876543210';
  const address = document.getElementById('cust-address')?.value;
  const city = document.getElementById('cust-city')?.value;
  const pin = document.getElementById('cust-pin')?.value || document.getElementById('cust-pincode')?.value || '110001';

  if (!name || !address || !city) {
    showToast('Please fill in your delivery details!', 'fa-exclamation-triangle');
    return;
  }

  let rawSubtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  let finalTotal = Math.round(rawSubtotal * (1 - activeDiscount));

  pendingOrderDetails = {
    name,
    phone,
    address: `${address}, ${city} - ${pin}`,
    rawSubtotal,
    finalTotal
  };

  // Close Delivery Address Modal
  toggleCheckoutModal(false);

  // Open Payment Gateway Modal
  openPaymentGatewayModal(finalTotal);
}

function openPaymentGatewayModal(totalAmt) {
  const pgOverlay = document.getElementById('payment-gateway-modal-overlay');
  if (!pgOverlay) return;

  const formattedAmt = `₹${totalAmt.toLocaleString('en-IN')}`;
  const elPay = document.getElementById('pg-payable-amount');
  if (elPay) elPay.textContent = formattedAmt;

  const elUpi = document.getElementById('pg-btn-amt-upi');
  if (elUpi) elUpi.textContent = formattedAmt;

  const elCard = document.getElementById('pg-btn-amt-card');
  if (elCard) elCard.textContent = formattedAmt;

  // Set user's real UPI ID into VPA handle input and dynamic QR code URL
  const vpaInput = document.getElementById('pg-vpa-handle');
  if (vpaInput) vpaInput.value = '8080510819@superyes';

  const qrImg = document.querySelector('.qr-scanner-wrapper img');
  if (qrImg) {
    qrImg.src = 'images/my_upi_qr.png';
  }

  pgOverlay.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  // Start 5 min countdown timer
  startPGTimer(300);
}

function closePaymentGatewayModal() {
  const pgOverlay = document.getElementById('payment-gateway-modal-overlay');
  if (pgOverlay) pgOverlay.style.display = 'none';
  if (pgTimerInterval) clearInterval(pgTimerInterval);
  document.body.style.overflow = '';
}

function startPGTimer(seconds) {
  if (pgTimerInterval) clearInterval(pgTimerInterval);
  let timeRemaining = seconds;

  const timerEl = document.getElementById('pg-timer');
  pgTimerInterval = setInterval(() => {
    let m = Math.floor(timeRemaining / 60);
    let s = timeRemaining % 60;
    if (timerEl) timerEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    
    if (timeRemaining <= 0) {
      clearInterval(pgTimerInterval);
      closePaymentGatewayModal();
      showToast('Payment session expired. Please try again.', 'fa-clock');
    }
    timeRemaining--;
  }, 1000);
}

function switchPGTab(tabName) {
  document.querySelectorAll('.pg-tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.pg-tab-content').forEach(c => c.style.display = 'none');

  const btn = document.getElementById(`pg-tab-${tabName}`);
  const content = document.getElementById(`pg-content-${tabName}`);

  if (btn) btn.classList.add('active');
  if (content) content.style.display = 'block';
}

function selectBankChip(chipEl, bankName) {
  document.querySelectorAll('.pg-bank-chip').forEach(c => c.classList.remove('selected'));
  if (chipEl) chipEl.classList.add('selected');
  showToast(`Selected ${bankName}`, 'fa-university');
}

function executePaymentCompletion(paymentMethodUsed) {
  if (!pendingOrderDetails) {
    let rawSubtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    let finalTotal = Math.round(rawSubtotal * (1 - activeDiscount));
    pendingOrderDetails = {
      name: 'Customer',
      address: 'Delivery Address',
      rawSubtotal,
      finalTotal
    };
  }

  closePaymentGatewayModal();

  const spinnerOverlay = document.getElementById('processing-overlay');
  const spinnerMsg = document.getElementById('spinner-status-msg');

  if (spinnerOverlay) {
    spinnerOverlay.style.display = 'flex';
    spinnerOverlay.classList.add('active');
    if (spinnerMsg) spinnerMsg.textContent = 'Connecting to Payment Gateway & Bank...';
  }

  setTimeout(() => {
    if (spinnerMsg) spinnerMsg.textContent = `Authenticating ${paymentMethodUsed} Payment Credentials...`;

    setTimeout(() => {
      if (spinnerOverlay) {
        spinnerOverlay.style.display = 'none';
        spinnerOverlay.classList.remove('active');
      }

      const randomOrderId = '#DU-' + Math.floor(10000 + Math.random() * 90000);
      const orderObj = {
        id: randomOrderId,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        items: [...cart],
        subtotal: pendingOrderDetails.rawSubtotal,
        total: pendingOrderDetails.finalTotal,
        customer: pendingOrderDetails.name,
        address: pendingOrderDetails.address,
        paymentMode: paymentMethodUsed,
        status: 'Processing'
      };

      orders.unshift(orderObj);
      saveOrders();
      updateOrdersBadge();

      // Render Order Confirmation Receipt
      document.getElementById('receipt-order-id').textContent = randomOrderId;
      document.getElementById('receipt-payment-status').textContent = `Confirmed (${paymentMethodUsed})`;
      document.getElementById('receipt-amount').textContent = `₹${pendingOrderDetails.finalTotal.toLocaleString('en-IN')}`;
      document.getElementById('receipt-address').textContent = `${pendingOrderDetails.name}, ${pendingOrderDetails.address}`;

      const successOverlay = document.getElementById('success-modal-overlay');
      if (successOverlay) {
        successOverlay.style.display = 'flex';
        successOverlay.classList.add('open');
        document.body.style.overflow = 'hidden';
      }

      // Clear Cart
      cart = [];
      activeDiscount = 0;
      saveCart();
      updateCartBadge();
      renderCart();
      showToast('Payment successful & Order placed!', 'fa-check-circle');
    }, 1200);
  }, 1000);
}





