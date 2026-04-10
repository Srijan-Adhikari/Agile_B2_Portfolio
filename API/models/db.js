// models/db.js
// This file sets up the SQLite database connection and creates tables

const Database = require('better-sqlite3');
const path = require('path');

// Connect to (or create) the database file
const db = new Database(path.join(__dirname, '..', 'database.db'));

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// ─────────────────────────────────────────────
// CREATE TABLES
// ─────────────────────────────────────────────

// Customers table
db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    name     TEXT    NOT NULL,
    phone    TEXT    NOT NULL UNIQUE
  );
`);

// Menu items table
db.exec(`
  CREATE TABLE IF NOT EXISTS menu_items (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL,
    category     TEXT    NOT NULL CHECK(category IN ('coffee','tea','dessert','food')),
    price        REAL    NOT NULL CHECK(price > 0),
    availability INTEGER NOT NULL DEFAULT 1  -- 1 = available, 0 = unavailable
  );
`);

// Orders table
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT    NOT NULL,
    total_price   REAL    NOT NULL DEFAULT 0,
    status        TEXT    NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed')),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

// Order items (junction table linking orders to menu items)
db.exec(`
  CREATE TABLE IF NOT EXISTS order_items (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
    quantity     INTEGER NOT NULL DEFAULT 1,
    price_each   REAL    NOT NULL
  );
`);

module.exports = db;
