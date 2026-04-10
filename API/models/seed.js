// models/seed.js
// Run this file once to populate the database with sample data:
//   node models/seed.js

const db = require('./db');

console.log('🌱 Seeding database...');

// ─────────────────────────────────────────────
// SEED MENU ITEMS (20 realistic cafe items)
// ─────────────────────────────────────────────
const menuItems = [
  // Coffee
  { name: 'Espresso',          category: 'coffee',  price: 2.50, availability: 1 },
  { name: 'Americano',         category: 'coffee',  price: 3.00, availability: 1 },
  { name: 'Cappuccino',        category: 'coffee',  price: 3.75, availability: 1 },
  { name: 'Latte',             category: 'coffee',  price: 4.00, availability: 1 },
  { name: 'Flat White',        category: 'coffee',  price: 3.80, availability: 1 },
  { name: 'Mocha',             category: 'coffee',  price: 4.50, availability: 1 },
  { name: 'Cold Brew',         category: 'coffee',  price: 4.00, availability: 0 },

  // Tea
  { name: 'English Breakfast', category: 'tea',     price: 2.50, availability: 1 },
  { name: 'Green Tea',         category: 'tea',     price: 2.50, availability: 1 },
  { name: 'Chamomile Tea',     category: 'tea',     price: 2.75, availability: 1 },
  { name: 'Chai Latte',        category: 'tea',     price: 3.50, availability: 1 },

  // Desserts
  { name: 'Chocolate Brownie', category: 'dessert', price: 3.50, availability: 1 },
  { name: 'Blueberry Muffin',  category: 'dessert', price: 3.00, availability: 1 },
  { name: 'Cheesecake Slice',  category: 'dessert', price: 4.50, availability: 1 },
  { name: 'Croissant',         category: 'dessert', price: 2.75, availability: 1 },

  // Food
  { name: 'Avocado Toast',     category: 'food',    price: 7.50, availability: 1 },
  { name: 'Club Sandwich',     category: 'food',    price: 8.00, availability: 1 },
  { name: 'Caesar Salad',      category: 'food',    price: 7.00, availability: 1 },
  { name: 'Veggie Wrap',       category: 'food',    price: 6.50, availability: 1 },
  { name: 'Eggs Benedict',     category: 'food',    price: 9.00, availability: 0 },
];

// Clear existing menu items and re-insert
db.exec('DELETE FROM menu_items;');
const insertMenu = db.prepare(
  'INSERT INTO menu_items (name, category, price, availability) VALUES (?, ?, ?, ?)'
);
for (const item of menuItems) {
  insertMenu.run(item.name, item.category, item.price, item.availability);
}
console.log(`✅ Inserted ${menuItems.length} menu items`);

// ─────────────────────────────────────────────
// SEED CUSTOMERS
// ─────────────────────────────────────────────
const customers = [
  { name: 'Alice Johnson',  phone: '555-0101' },
  { name: 'Bob Smith',      phone: '555-0102' },
  { name: 'Carol White',    phone: '555-0103' },
  { name: 'David Brown',    phone: '555-0104' },
  { name: 'Eva Martinez',   phone: '555-0105' },
];

db.exec('DELETE FROM customers;');
const insertCustomer = db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)');
for (const c of customers) {
  insertCustomer.run(c.name, c.phone);
}
console.log(`✅ Inserted ${customers.length} customers`);

// ─────────────────────────────────────────────
// SEED SAMPLE ORDERS
// ─────────────────────────────────────────────
db.exec('DELETE FROM order_items;');
db.exec('DELETE FROM orders;');

// Helper to create an order with items
function createOrder(customerName, items, status) {
  // items = array of { menu_item_id, quantity }
  let total = 0;
  const priceStmt = db.prepare('SELECT price FROM menu_items WHERE id = ?');

  const insertOrder = db.prepare(
    'INSERT INTO orders (customer_name, total_price, status) VALUES (?, ?, ?)'
  );
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, menu_item_id, quantity, price_each) VALUES (?, ?, ?, ?)'
  );

  // Calculate total first
  for (const item of items) {
    const row = priceStmt.get(item.menu_item_id);
    if (row) total += row.price * item.quantity;
  }

  const result = insertOrder.run(customerName, total, status);
  const orderId = result.lastInsertRowid;

  for (const item of items) {
    const row = priceStmt.get(item.menu_item_id);
    if (row) insertItem.run(orderId, item.menu_item_id, item.quantity, row.price);
  }
}

createOrder('Alice Johnson', [{ menu_item_id: 3, quantity: 1 }, { menu_item_id: 12, quantity: 2 }], 'completed');
createOrder('Bob Smith',     [{ menu_item_id: 1, quantity: 2 }, { menu_item_id: 16, quantity: 1 }], 'completed');
createOrder('Carol White',   [{ menu_item_id: 4, quantity: 1 }, { menu_item_id: 14, quantity: 1 }], 'pending');
createOrder('David Brown',   [{ menu_item_id: 6, quantity: 1 }, { menu_item_id: 13, quantity: 1 }], 'pending');
createOrder('Walk-in Guest', [{ menu_item_id: 2, quantity: 1 }], 'completed');

console.log('✅ Inserted sample orders');
console.log('\n🎉 Database seeded successfully!');
