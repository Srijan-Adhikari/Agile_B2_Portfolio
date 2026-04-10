// app.js — Cafe Management System Client
// Talks to the REST API at localhost:3000

// ─── CONFIG ───────────────────────────────────────────────
const API_BASE = 'http://localhost:3000';

// ─── STATE ────────────────────────────────────────────────
let allMenuItems  = [];  // full list fetched from API
let deleteTarget  = null; // id of item pending deletion
let currentFilter = 'all';

// ─── DOM HELPERS ──────────────────────────────────────────
const $ = id => document.getElementById(id);

function setStatus(elementId, message, type = '') {
  const el = $(elementId);
  el.textContent = message;
  el.className   = `status-msg ${type}`;
}

// ─── NAVIGATION ───────────────────────────────────────────
// Switch between views when nav buttons are clicked
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.view;

    // Toggle active class on buttons
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Toggle active class on view sections
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    $(`view-${view}`).classList.add('active');

    // Load data for the selected view
    if (view === 'menu')   loadMenu();
    if (view === 'orders') loadOrders();
  });
});

// ─── MENU ─────────────────────────────────────────────────

// Fetch all menu items from the API and render them
async function loadMenu() {
  setStatus('menu-status', 'Loading menu…');
  $('menu-grid').innerHTML = '';

  try {
    const res  = await fetch(`${API_BASE}/menu`);
    const json = await res.json();

    if (!json.success) throw new Error(json.message);

    allMenuItems = json.data;
    setStatus('menu-status', '');
    renderMenu(allMenuItems);
  } catch (err) {
    setStatus('menu-status', `Error: ${err.message}. Is the API server running?`, 'error');
  }
}

// Render menu cards filtered by category
function renderMenu(items) {
  const filtered = currentFilter === 'all'
    ? items
    : items.filter(i => i.category === currentFilter);

  if (filtered.length === 0) {
    $('menu-grid').innerHTML = '<p class="status-msg">No items in this category.</p>';
    return;
  }

  // Build all card HTML at once for performance
  $('menu-grid').innerHTML = filtered.map(item => `
    <div class="menu-card" id="card-${item.id}">
      <span class="card-category">${item.category}</span>
      <p class="item-name">${escapeHtml(item.name)}</p>
      <p class="item-price"><span>$</span>${item.price.toFixed(2)}</p>
      <span class="availability-badge ${item.availability ? 'avail' : 'unavail'}">
        ${item.availability ? '● Available' : '○ Unavailable'}
      </span>
      <div class="card-actions">
        <button class="btn-delete" onclick="openDeleteModal(${item.id}, '${escapeHtml(item.name)}')">
          Delete
        </button>
      </div>
    </div>
  `).join('');
}

// Filter by category tab
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.cat;
    renderMenu(allMenuItems);
  });
});

// ─── ADD MENU ITEM ─────────────────────────────────────────

async function addMenuItem() {
  const name         = $('add-name').value.trim();
  const category     = $('add-category').value;
  const price        = parseFloat($('add-price').value);
  const availability = $('add-availability').checked ? 1 : 0;

  // Client-side validation
  if (!name) return setStatus('add-status', 'Please enter a name.', 'error');
  if (!price || price <= 0) return setStatus('add-status', 'Please enter a valid price.', 'error');

  setStatus('add-status', 'Saving…');

  try {
    const res  = await fetch(`${API_BASE}/menu`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name, category, price, availability }),
    });
    const json = await res.json();

    if (!json.success) throw new Error(json.errors?.join(', ') || json.message);

    setStatus('add-status', `"${json.data.name}" added successfully!`, 'success');

    // Reset form
    $('add-name').value  = '';
    $('add-price').value = '';
    $('add-availability').checked = true;
  } catch (err) {
    setStatus('add-status', `Error: ${err.message}`, 'error');
  }
}

// ─── DELETE MENU ITEM ──────────────────────────────────────

function openDeleteModal(id, name) {
  deleteTarget = id;
  $('modal-msg').textContent = `Delete "${name}" from the menu?`;
  $('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  deleteTarget = null;
  $('modal-overlay').classList.add('hidden');
}

async function confirmDelete() {
  if (!deleteTarget) return;
  closeModal();

  try {
    const res  = await fetch(`${API_BASE}/menu/${deleteTarget}`, { method: 'DELETE' });
    const json = await res.json();

    if (!json.success) throw new Error(json.message);

    // Remove the card from the DOM immediately (no full reload needed)
    const card = $(`card-${deleteTarget}`);
    if (card) card.remove();

    // Also remove from local state
    allMenuItems = allMenuItems.filter(i => i.id !== deleteTarget);
    deleteTarget = null;
  } catch (err) {
    setStatus('menu-status', `Delete failed: ${err.message}`, 'error');
  }
}

// Close modal when clicking outside it
$('modal-overlay').addEventListener('click', e => {
  if (e.target === $('modal-overlay')) closeModal();
});

// ─── ORDERS ────────────────────────────────────────────────

// Fetch and render all orders
async function loadOrders() {
  $('orders-list').innerHTML = '<p class="status-msg">Loading orders…</p>';
  populateOrderItemDropdowns();

  try {
    const res  = await fetch(`${API_BASE}/orders`);
    const json = await res.json();

    if (!json.success) throw new Error(json.message);

    if (json.data.length === 0) {
      $('orders-list').innerHTML = '<p class="status-msg">No orders yet.</p>';
      return;
    }

    $('orders-list').innerHTML = json.data.map(order => `
      <div class="order-card">
        <div class="order-card-header">
          <span class="order-customer">${escapeHtml(order.customer_name)}</span>
          <span class="order-total">$${order.total_price.toFixed(2)}</span>
          <span class="order-status-badge ${order.status}">${order.status}</span>
        </div>
        <ul class="order-items-list">
          ${order.items.map(i => `<li>${escapeHtml(i.name)} × ${i.quantity} — $${(i.price_each * i.quantity).toFixed(2)}</li>`).join('')}
        </ul>
        <span style="font-size:0.8rem;color:var(--mocha)">Placed: ${order.created_at}</span>
        ${order.status === 'pending'
          ? `<button class="order-complete-btn" onclick="completeOrder(${order.id}, this)">Mark Complete</button>`
          : ''}
      </div>
    `).join('');
  } catch (err) {
    $('orders-list').innerHTML = `<p class="status-msg error">Error: ${err.message}</p>`;
  }
}

// Populate the item select dropdowns with menu items
async function populateOrderItemDropdowns() {
  if (allMenuItems.length === 0) {
    // Fetch menu items if not loaded yet
    const res  = await fetch(`${API_BASE}/menu`);
    const json = await res.json();
    if (json.success) allMenuItems = json.data;
  }

  const options = allMenuItems
    .filter(i => i.availability)
    .map(i => `<option value="${i.id}">${escapeHtml(i.name)} ($${i.price.toFixed(2)})</option>`)
    .join('');

  document.querySelectorAll('.order-item-select').forEach(sel => {
    sel.innerHTML = options;
  });
}

// Add a new item row to the order form
function addOrderRow() {
  const row = document.createElement('div');
  row.className = 'order-item-row';

  const options = allMenuItems
    .filter(i => i.availability)
    .map(i => `<option value="${i.id}">${escapeHtml(i.name)} ($${i.price.toFixed(2)})</option>`)
    .join('');

  row.innerHTML = `
    <select class="order-item-select">${options}</select>
    <input class="order-qty" type="number" min="1" value="1" placeholder="Qty"/>
    <button class="remove-item-btn" onclick="removeOrderRow(this)">✕</button>
  `;

  $('order-item-list').appendChild(row);
}

function removeOrderRow(btn) {
  const rows = document.querySelectorAll('.order-item-row');
  if (rows.length === 1) return; // keep at least one row
  btn.closest('.order-item-row').remove();
}

// Submit the order to the API
async function placeOrder() {
  const customerName = $('order-customer').value.trim();
  if (!customerName) return setStatus('order-status', 'Please enter a customer name.', 'error');

  // Collect all item rows
  const rows  = document.querySelectorAll('.order-item-row');
  const items = [];
  rows.forEach(row => {
    const menu_item_id = parseInt(row.querySelector('.order-item-select').value);
    const quantity     = parseInt(row.querySelector('.order-qty').value) || 1;
    items.push({ menu_item_id, quantity });
  });

  setStatus('order-status', 'Placing order…');

  try {
    const res  = await fetch(`${API_BASE}/orders`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ customer_name: customerName, items }),
    });
    const json = await res.json();

    if (!json.success) throw new Error(json.message);

    setStatus('order-status', `Order #${json.data.id} placed! Total: $${json.data.total_price.toFixed(2)}`, 'success');
    $('order-customer').value = '';
    loadOrders(); // refresh orders list
  } catch (err) {
    setStatus('order-status', `Error: ${err.message}`, 'error');
  }
}

// Mark an order as completed
async function completeOrder(id, btn) {
  try {
    const res  = await fetch(`${API_BASE}/orders/${id}/status`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'completed' }),
    });
    const json = await res.json();
    if (json.success) loadOrders();
  } catch (err) {
    alert('Failed to update order: ' + err.message);
  }
}

// ─── SECURITY HELPER ─────────────────────────────────────
// Escape HTML to prevent XSS when inserting user data into innerHTML
function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ─── INIT ────────────────────────────────────────────────
// Load the menu when the page first opens
loadMenu();
