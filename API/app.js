// app.js
// Entry point for the Cafe Management System API
// Run with: node app.js

const express = require('express');
const cors    = require('cors');
const path    = require('path'); // ✅ added

// Import route handlers
const menuRoutes      = require('./routes/menu');
const ordersRoutes    = require('./routes/orders');
const customersRoutes = require('./routes/customers');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─────────────────────────────────────────────
// MIDDLEWARE
// ─────────────────────────────────────────────

// Allow the browser frontend to call this API
app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

// ✅ Serve frontend (CLIENT)
app.use(express.static(path.join(__dirname, '../CLIENT')));

// ✅ Serve API documentation (APIDOC)
app.use('/docs', express.static(path.join(__dirname, '../APIDOC')));

// ─────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────

// ✅ Load frontend homepage
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../CLIENT/index.html'));
});

// API routes
app.use('/menu',      menuRoutes);
app.use('/orders',    ordersRoutes);
app.use('/customers', customersRoutes);

// ─────────────────────────────────────────────
// 404 HANDLER – catches unknown routes
// ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

// ─────────────────────────────────────────────
// GLOBAL ERROR HANDLER
// ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: err.message
  });
});

// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`☕  Cafe API running at http://localhost:${PORT}`);
  console.log(`🌐  Frontend: http://localhost:${PORT}/`);
  console.log(`📖  API Docs: http://localhost:${PORT}/docs`);
  console.log(`🔗  Endpoints: /menu  /orders  /customers`);
});

module.exports = app;