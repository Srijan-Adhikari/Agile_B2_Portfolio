// routes/menu.js
// All CRUD endpoints for menu items

const express = require('express');
const router  = express.Router();
const db      = require('../models/db');

// ─────────────────────────────────────────────────────────
// HELPER: validate menu item fields
// ─────────────────────────────────────────────────────────
function validateMenuItem(body) {
  const errors = [];
  const { name, category, price, availability } = body;

  if (!name || typeof name !== 'string' || name.trim() === '') {
    errors.push('name is required and must be a non-empty string');
  }

  const validCategories = ['coffee', 'tea', 'dessert', 'food'];
  if (!category || !validCategories.includes(category)) {
    errors.push(`category must be one of: ${validCategories.join(', ')}`);
  }

  if (price === undefined || isNaN(Number(price)) || Number(price) <= 0) {
    errors.push('price is required and must be a positive number');
  }

  if (availability !== undefined && availability !== 0 && availability !== 1) {
    errors.push('availability must be 0 or 1');
  }

  return errors;
}

// ─────────────────────────────────────────────────────────

/**
 * @api {get} /menu Get all menu items
 * @apiName GetMenu
 * @apiGroup Menu
 *
 * @apiQuery {String} [category] Filter by category (coffee, tea, dessert, food)
 *
 * @apiSuccess {Object[]} items List of menu items
 * @apiSuccess {Number}   items.id           Item ID
 * @apiSuccess {String}   items.name         Item name
 * @apiSuccess {String}   items.category     Item category
 * @apiSuccess {Number}   items.price        Item price
 * @apiSuccess {Number}   items.availability 1 = available, 0 = unavailable
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   {
 *     "success": true,
 *     "data": [
 *       { "id": 1, "name": "Espresso", "category": "coffee", "price": 2.50, "availability": 1 }
 *     ]
 *   }
 */
router.get('/', (req, res) => {
  try {
    const { category } = req.query;

    let rows;
    if (category) {
      // Filter by category if provided
      rows = db.prepare('SELECT * FROM menu_items WHERE category = ?').all(category);
    } else {
      rows = db.prepare('SELECT * FROM menu_items').all();
    }

    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch menu items', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────

/**
 * @api {get} /menu/:id Get a single menu item
 * @apiName GetMenuItem
 * @apiGroup Menu
 *
 * @apiParam {Number} id Menu item ID
 *
 * @apiSuccess {Object} data The menu item
 *
 * @apiError {Object} 404 Item not found
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   { "success": true, "data": { "id": 1, "name": "Espresso", ... } }
 *
 * @apiErrorExample {json} Not-Found:
 *   HTTP/1.1 404 Not Found
 *   { "success": false, "message": "Menu item not found" }
 */
router.get('/:id', (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);

    if (!row) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch menu item', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────

/**
 * @api {post} /menu Add a new menu item
 * @apiName CreateMenuItem
 * @apiGroup Menu
 *
 * @apiBody {String} name          Name of the item
 * @apiBody {String} category      One of: coffee, tea, dessert, food
 * @apiBody {Number} price         Price (must be > 0)
 * @apiBody {Number} [availability=1] 1 = available, 0 = unavailable
 *
 * @apiSuccess {Object} data The newly created item
 *
 * @apiSuccessExample {json} Created:
 *   HTTP/1.1 201 Created
 *   { "success": true, "data": { "id": 21, "name": "Iced Latte", ... } }
 *
 * @apiErrorExample {json} Validation-Error:
 *   HTTP/1.1 400 Bad Request
 *   { "success": false, "message": "Validation failed", "errors": ["price is required..."] }
 */
router.post('/', (req, res) => {
  try {
    const errors = validateMenuItem(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }

    const { name, category, price, availability = 1 } = req.body;

    const stmt   = db.prepare('INSERT INTO menu_items (name, category, price, availability) VALUES (?, ?, ?, ?)');
    const result = stmt.run(name.trim(), category, Number(price), availability);

    // Fetch the newly created item and return it
    const newItem = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newItem });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create menu item', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────

/**
 * @api {put} /menu/:id Update a menu item
 * @apiName UpdateMenuItem
 * @apiGroup Menu
 *
 * @apiParam {Number} id Menu item ID
 * @apiBody {String} name
 * @apiBody {String} category
 * @apiBody {Number} price
 * @apiBody {Number} availability
 *
 * @apiSuccess {Object} data Updated item
 *
 * @apiSuccessExample {json} Updated:
 *   HTTP/1.1 200 OK
 *   { "success": true, "data": { "id": 1, "name": "Espresso", "price": 2.75, ... } }
 */
router.put('/:id', (req, res) => { //PUT endpoint
  try {
    // Check the item exists
    const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    const errors = validateMenuItem(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }

    const { name, category, price, availability = existing.availability } = req.body;

    db.prepare('UPDATE menu_items SET name=?, category=?, price=?, availability=? WHERE id=?')
      .run(name.trim(), category, Number(price), availability, req.params.id);

    const updated = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update menu item', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────

/**
 * @api {delete} /menu/:id Delete a menu item
 * @apiName DeleteMenuItem
 * @apiGroup Menu
 *
 * @apiParam {Number} id Menu item ID
 *
 * @apiSuccess {String} message Confirmation message
 *
 * @apiSuccessExample {json} Deleted:
 *   HTTP/1.1 200 OK
 *   { "success": true, "message": "Menu item deleted" }
 */
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Menu item deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete menu item', error: err.message });
  }
});

module.exports = router;
