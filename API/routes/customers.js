// routes/customers.js
// CRUD endpoints for customers

const express = require('express');
const router  = express.Router();
const db      = require('../models/db');

/**
 * @api {get} /customers Get all customers
 * @apiName GetCustomers
 * @apiGroup Customers
 *
 * @apiSuccess {Object[]} data List of customers
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   { "success": true, "data": [{ "id": 1, "name": "Alice Johnson", "phone": "555-0101" }] }
 */
router.get('/', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM customers ORDER BY name').all();
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @api {post} /customers Add a customer
 * @apiName CreateCustomer
 * @apiGroup Customers
 *
 * @apiBody {String} name  Customer full name
 * @apiBody {String} phone Customer phone number (must be unique)
 *
 * @apiSuccess {Object} data The created customer
 */
router.post('/', (req, res) => { 
  try {
    const { name, phone } = req.body;
    const errors = [];
    if (!name || name.trim() === '') errors.push('name is required');
    if (!phone || phone.trim() === '') errors.push('phone is required');
    if (errors.length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });

    const result = db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)').run(name.trim(), phone.trim());
    const newCustomer = db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newCustomer });
  } catch (err) {
    // SQLite unique constraint violation code
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ success: false, message: 'A customer with this phone number already exists' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @api {delete} /customers/:id Delete a customer
 * @apiName DeleteCustomer
 * @apiGroup Customers
 *
 * @apiParam {Number} id Customer ID
 */
router.delete('/:id', (req, res) => { //Delete
  try {
    const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: 'Customer not found' });
    db.prepare('DELETE FROM customers WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Customer deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
