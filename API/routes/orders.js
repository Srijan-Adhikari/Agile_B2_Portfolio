// routes/orders.js
// Endpoints for creating and viewing orders

const express = require('express');
const router  = express.Router();
const db      = require('../models/db');

// ─────────────────────────────────────────────────────────

/**
 * @api {get} /orders Get all orders
 * @apiName GetOrders
 * @apiGroup Orders
 *
 * @apiQuery {String} [status] Filter by status: pending | completed
 *
 * @apiSuccess {Object[]} data List of orders with their items
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   {
 *     "success": true,
 *     "data": [
 *       {
 *         "id": 1,
 *         "customer_name": "Alice Johnson",
 *         "total_price": 10.50,
 *         "status": "completed",
 *         "created_at": "2024-01-01 10:00:00",
 *         "items": [
 *           { "menu_item_id": 3, "name": "Cappuccino", "quantity": 1, "price_each": 3.75 }
 *         ]
 *       }
 *     ]
 *   }
 */
router.get('/', (req, res) => {
  try {
    const { status } = req.query;
    let orders;

    if (status) {
      orders = db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC').all(status);
    } else {
      orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
    }

    // For each order, attach its items
    const itemStmt = db.prepare(`
      SELECT oi.menu_item_id, mi.name, oi.quantity, oi.price_each
      FROM order_items oi
      JOIN menu_items mi ON mi.id = oi.menu_item_id
      WHERE oi.order_id = ?
    `);

    const result = orders.map(order => ({
      ...order,
      items: itemStmt.all(order.id),
    }));

    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch orders', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────

/**
 * @api {get} /orders/:id Get a single order
 * @apiName GetOrder
 * @apiGroup Orders
 *
 * @apiParam {Number} id Order ID
 *
 * @apiSuccess {Object} data The order with items
 *
 * @apiError 404 Order not found
 */
router.get('/:id', (req, res) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const items = db.prepare(`
      SELECT oi.menu_item_id, mi.name, oi.quantity, oi.price_each
      FROM order_items oi
      JOIN menu_items mi ON mi.id = oi.menu_item_id
      WHERE oi.order_id = ?
    `).all(order.id);

    res.json({ success: true, data: { ...order, items } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch order', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────

/**
 * @api {post} /orders Place a new order
 * @apiName CreateOrder
 * @apiGroup Orders
 *
 * @apiBody {String}   customer_name  Customer's name
 * @apiBody {Object[]} items          Array of items to order
 * @apiBody {Number}   items.menu_item_id  ID of the menu item
 * @apiBody {Number}   items.quantity      Quantity (default 1)
 *
 * @apiSuccess {Object} data The created order
 *
 * @apiSuccessExample {json} Created:
 *   HTTP/1.1 201 Created
 *   {
 *     "success": true,
 *     "data": {
 *       "id": 6, "customer_name": "Jane Doe", "total_price": 7.75,
 *       "status": "pending", "items": [...]
 *     }
 *   }
 *
 * @apiErrorExample {json} Validation-Error:
 *   HTTP/1.1 400 Bad Request
 *   { "success": false, "message": "Validation failed", "errors": ["customer_name is required"] }
 */
router.post('/', (req, res) => {
  try {
    const { customer_name, items } = req.body;
    const errors = [];

    if (!customer_name || customer_name.trim() === '') {
      errors.push('customer_name is required');
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      errors.push('items must be a non-empty array');
    }

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }

    // Use a transaction so the order + items are inserted atomically
    const createOrder = db.transaction(() => {
      let total = 0;
      const enrichedItems = [];

      for (const item of items) {
        const menuItem = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(item.menu_item_id);
        if (!menuItem) {
          throw new Error(`Menu item with id ${item.menu_item_id} not found`);
        }
        if (!menuItem.availability) {
          throw new Error(`"${menuItem.name}" is currently unavailable`);
        }

        const qty = item.quantity || 1;
        total += menuItem.price * qty;
        enrichedItems.push({ menuItem, qty });
      }

      // Insert the order
      const orderResult = db.prepare(
        'INSERT INTO orders (customer_name, total_price, status) VALUES (?, ?, ?)'
      ).run(customer_name.trim(), total, 'pending');

      const orderId = orderResult.lastInsertRowid;

      // Insert each order item
      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, menu_item_id, quantity, price_each) VALUES (?, ?, ?, ?)'
      );
      for (const { menuItem, qty } of enrichedItems) {
        insertItem.run(orderId, menuItem.id, qty, menuItem.price);
      }

      return orderId;
    });

    const orderId = createOrder();

    // Fetch and return the complete order
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const orderItems = db.prepare(`
      SELECT oi.menu_item_id, mi.name, oi.quantity, oi.price_each
      FROM order_items oi
      JOIN menu_items mi ON mi.id = oi.menu_item_id
      WHERE oi.order_id = ?
    `).all(orderId);

    res.status(201).json({ success: true, data: { ...order, items: orderItems } });
  } catch (err) {
    // If it was our own error (e.g. item not found), return 400
    if (err.message.includes('not found') || err.message.includes('unavailable')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: 'Failed to create order', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────

/**
 * @api {put} /orders/:id/status Update order status
 * @apiName UpdateOrderStatus
 * @apiGroup Orders
 *
 * @apiParam {Number} id Order ID
 * @apiBody {String} status New status: pending | completed
 *
 * @apiSuccess {Object} data Updated order
 *
 * @apiSuccessExample {json} Updated:
 *   HTTP/1.1 200 OK
 *   { "success": true, "data": { "id": 1, "status": "completed", ... } }
 */
router.put('/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'status must be "pending" or "completed"' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update order', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────

/**
 * @api {delete} /orders/:id Delete an order
 * @apiName DeleteOrder
 * @apiGroup Orders
 *
 * @apiParam {Number} id Order ID
 *
 * @apiSuccess {String} message Confirmation
 *
 * @apiSuccessExample {json} Deleted:
 *   HTTP/1.1 200 OK
 *   { "success": true, "message": "Order deleted" }
 */
router.delete('/:id', (req, res) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    // order_items are deleted automatically via ON DELETE CASCADE
    db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete order', error: err.message });
  }
});

module.exports = router;
