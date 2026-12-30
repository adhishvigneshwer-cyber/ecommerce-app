const API_BASE = '/api';

let currentUser = null;
let products = [];
let cart = JSON.parse(localStorage.getItem('cart') || '[]');

const navActions = document.getElementById('navActions');
const alertBox = document.getElementById('alertBox');
const authSection = document.getElementById('authSection');
const catalogSection = document.getElementById('catalogSection');
const cartSection = document.getElementById('cartSection');
const ordersSection = document.getElementById('ordersSection');
const adminSection = document.getElementById('adminSection');

const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

const productsGrid = document.getElementById('productsGrid');
const cartCount = document.getElementById('cartCount');
const cartItemsEl = document.getElementById('cartItems');
const cartSummary = document.getElementById('cartSummary');
const cartTotalEl = document.getElementById('cartTotal');
const myOrdersList = document.getElementById('myOrdersList');
const adminProductsList = document.getElementById('adminProductsList');
const adminOrdersList = document.getElementById('adminOrdersList');

function getToken() {
  return localStorage.getItem('token');
}

function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  cartCount.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
}

function showAlert(message, type = 'success') {
  alertBox.textContent = message;
  alertBox.className = `alert alert-${type}`;
  alertBox.classList.remove('hidden');
  setTimeout(() => alertBox.classList.add('hidden'), 4000);
}

function showOnly(section) {
  [authSection, catalogSection, cartSection, ordersSection, adminSection].forEach((s) => s.classList.add('hidden'));
  section.classList.remove('hidden');
}

async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

function renderNav() {
  if (currentUser) {
    navActions.innerHTML = `
      <span class="nav-user">${escapeHtml(currentUser.username)} (${escapeHtml(currentUser.role)})</span>
      <button class="btn btn-secondary btn-sm" id="myOrdersBtn">My Orders</button>
      ${currentUser.role === 'admin' ? '<button class="btn btn-primary btn-sm" id="adminBtn">Admin</button>' : ''}
      <button class="btn btn-secondary btn-sm" id="logoutBtn">Logout</button>
    `;
    document.getElementById('myOrdersBtn').addEventListener('click', loadMyOrders);
    if (currentUser.role === 'admin') {
      document.getElementById('adminBtn').addEventListener('click', loadAdminDashboard);
    }
    document.getElementById('logoutBtn').addEventListener('click', () => {
      setToken(null);
      currentUser = null;
      renderNav();
      showAlert('Logged out');
      loadCatalog();
    });
  } else {
    navActions.innerHTML = `<button class="btn btn-primary btn-sm" id="showAuthBtn">Login / Register</button>`;
    document.getElementById('showAuthBtn').addEventListener('click', () => showOnly(authSection));
  }
}

// Auth
loginTab.addEventListener('click', () => {
  loginTab.classList.add('active');
  registerTab.classList.remove('active');
  loginForm.classList.remove('hidden');
  registerForm.classList.add('hidden');
});

registerTab.addEventListener('click', () => {
  registerTab.classList.add('active');
  loginTab.classList.remove('active');
  registerForm.classList.remove('hidden');
  loginForm.classList.add('hidden');
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPassword').value
      })
    });
    setToken(data.token);
    currentUser = data.user;
    loginForm.reset();
    renderNav();
    showAlert('Logged in!');
    loadCatalog();
  } catch (err) {
    showAlert(err.message, 'error');
  }
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: document.getElementById('regUsername').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value,
        role: document.getElementById('regRole').value
      })
    });
    setToken(data.token);
    currentUser = data.user;
    registerForm.reset();
    renderNav();
    showAlert('Account created!');
    loadCatalog();
  } catch (err) {
    showAlert(err.message, 'error');
  }
});

// Catalog
async function loadCatalog() {
  showOnly(catalogSection);
  try {
    const data = await apiFetch('/products');
    products = data.products;
    if (products.length === 0) {
      productsGrid.innerHTML = '<div class="card muted">No products available.</div>';
      return;
    }
    productsGrid.innerHTML = products.map((p) => `
      <div class="card product-card">
        <div>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="muted">${escapeHtml(p.description || '')}</p>
        </div>
        <div>
          <div class="product-price">$${Number(p.price).toFixed(2)}</div>
          <div class="product-stock">In stock: ${p.stock}</div>
          <button class="btn btn-primary btn-sm add-cart-btn" data-id="${p._id}" ${p.stock <= 0 ? 'disabled' : ''}>
            ${p.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
          </button>
        </div>
      </div>
    `).join('');

    document.querySelectorAll('.add-cart-btn').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(btn.dataset.id));
    });
  } catch (err) {
    showAlert(err.message, 'error');
  }
}

function addToCart(productId) {
  const product = products.find((p) => p._id === productId);
  if (!product) return;
  const existing = cart.find((i) => i.productId === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ productId, name: product.name, price: product.price, quantity: 1 });
  }
  saveCart();
  showAlert(`Added ${product.name} to cart`);
}

function renderCart() {
  showOnly(cartSection);
  if (cart.length === 0) {
    cartItemsEl.innerHTML = '<p class="muted">Your cart is empty.</p>';
    cartSummary.classList.add('hidden');
    return;
  }
  cartSummary.classList.remove('hidden');
  let total = 0;
  cartItemsEl.innerHTML = cart.map((item, idx) => {
    total += item.price * item.quantity;
    return `
      <div class="list-row">
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <div class="muted">$${item.price.toFixed(2)} &times; ${item.quantity}</div>
        </div>
        <div>
          <button class="btn btn-danger btn-sm remove-cart-btn" data-idx="${idx}">Remove</button>
        </div>
      </div>
    `;
  }).join('');
  cartTotalEl.textContent = total.toFixed(2);

  document.querySelectorAll('.remove-cart-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      cart.splice(Number(btn.dataset.idx), 1);
      saveCart();
      renderCart();
    });
  });
}

document.getElementById('viewCartBtn').addEventListener('click', renderCart);
document.getElementById('backToShopBtn').addEventListener('click', loadCatalog);
document.getElementById('ordersBackBtn').addEventListener('click', loadCatalog);
document.getElementById('adminBackBtn').addEventListener('click', loadCatalog);
document.getElementById('homeLink').addEventListener('click', (e) => {
  e.preventDefault();
  loadCatalog();
});

document.getElementById('checkoutBtn').addEventListener('click', async () => {
  if (!currentUser) {
    showAlert('Please login to place an order', 'error');
    showOnly(authSection);
    return;
  }
  try {
    await apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify({ items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })) })
    });
    cart = [];
    saveCart();
    showAlert('Order placed successfully!');
    loadMyOrders();
  } catch (err) {
    showAlert(err.message, 'error');
  }
});

// My Orders
async function loadMyOrders() {
  showOnly(ordersSection);
  try {
    const { orders } = await apiFetch('/orders/my');
    if (orders.length === 0) {
      myOrdersList.innerHTML = '<p class="muted">You have no orders yet.</p>';
      return;
    }
    myOrdersList.innerHTML = orders.map((o) => `
      <div class="list-row">
        <div>
          <strong>Order #${o._id.slice(-6)}</strong> &bull; <span class="badge">${escapeHtml(o.status)}</span>
          <div class="muted">${o.items.map((i) => `${escapeHtml(i.name)} x${i.quantity}`).join(', ')}</div>
        </div>
        <div><strong>$${Number(o.total).toFixed(2)}</strong></div>
      </div>
    `).join('');
  } catch (err) {
    showAlert(err.message, 'error');
  }
}

// Admin Dashboard
async function loadAdminDashboard() {
  showOnly(adminSection);
  try {
    const [{ products: prods }, { orders }] = await Promise.all([
      apiFetch('/products'),
      apiFetch('/orders')
    ]);

    adminProductsList.innerHTML = prods.map((p) => `
      <div class="list-row">
        <div>
          <strong>${escapeHtml(p.name)}</strong> — $${Number(p.price).toFixed(2)} (Stock: ${p.stock})
        </div>
        <button class="btn btn-danger btn-sm delete-prod-btn" data-id="${p._id}">Delete</button>
      </div>
    `).join('') || '<p class="muted">No products.</p>';

    document.querySelectorAll('.delete-prod-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiFetch(`/products/${btn.dataset.id}`, { method: 'DELETE' });
        showAlert('Product deleted');
        loadAdminDashboard();
      });
    });

    adminOrdersList.innerHTML = orders.map((o) => `
      <div class="list-row">
        <div>
          <strong>#${o._id.slice(-6)}</strong> by ${escapeHtml(o.user?.username || 'User')} — $${Number(o.total).toFixed(2)}
        </div>
        <select class="order-status-select" data-id="${o._id}">
          ${['Pending', 'Processing', 'Shipped', 'Delivered'].map((s) =>
            `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`
          ).join('')}
        </select>
      </div>
    `).join('') || '<p class="muted">No orders yet.</p>';

    document.querySelectorAll('.order-status-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await apiFetch(`/orders/${sel.dataset.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: sel.value })
        });
        showAlert('Order status updated');
      });
    });
  } catch (err) {
    showAlert(err.message, 'error');
  }
}

document.getElementById('addProductForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/products', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('prodName').value,
        description: document.getElementById('prodDesc').value,
        price: document.getElementById('prodPrice').value,
        stock: document.getElementById('prodStock').value
      })
    });
    e.target.reset();
    showAlert('Product added');
    loadAdminDashboard();
  } catch (err) {
    showAlert(err.message, 'error');
  }
});

async function init() {
  saveCart();
  if (getToken()) {
    try {
      const { user } = await apiFetch('/auth/me');
      currentUser = user;
    } catch {
      setToken(null);
    }
  }
  renderNav();
  loadCatalog();
}

init();
