const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requireRole, requirePermission } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Generate order number
function generateOrderNumber() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ORD-${dateStr}-${random}`;
}

// Get all orders with filtering
router.get('/', authenticateToken, (req, res) => {
  try {
    const { status, customer_id, date_from, date_to, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT o.*, c.name as customer_name, dc.name as origin_name
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN distribution_centers dc ON o.origin_dc_id = dc.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND o.status = ?';
      params.push(status);
    }
    if (customer_id) {
      query += ' AND o.customer_id = ?';
      params.push(customer_id);
    }
    if (date_from) {
      query += ' AND o.created_at >= ?';
      params.push(date_from);
    }
    if (date_to) {
      query += ' AND o.created_at <= ?';
      params.push(date_to);
    }

    query += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const orders = db.prepare(query).all(...params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM orders WHERE 1=1';
    const countParams = params.slice(0, -2);
    const { total } = db.prepare(countQuery).get(...countParams);

    res.json({
      data: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get order by ID
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const order = db.prepare(`
      SELECT o.*, c.name as customer_name, dc.name as origin_name
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN distribution_centers dc ON o.origin_dc_id = dc.id
      WHERE o.id = ?
    `).get(req.params.id);

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Get order items
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(req.params.id);

    res.json({ ...order, items });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create order
router.post('/', authenticateToken, requirePermission('create_orders'), (req, res) => {
  try {
    const {
      customer_id, origin_dc_id, destination_address, destination_city,
      destination_latitude, destination_longitude, order_type, priority,
      total_weight, total_volume, total_items, special_instructions,
      requested_delivery_date, delivery_time_slot_start, delivery_time_slot_end
    } = req.body;

    const orderNumber = generateOrderNumber();

    const result = db.prepare(`
      INSERT INTO orders (
        order_number, customer_id, origin_dc_id, destination_address,
        destination_city, destination_latitude, destination_longitude,
        order_type, priority, status, total_weight, total_volume,
        total_items, special_instructions, requested_delivery_date,
        delivery_time_slot_start, delivery_time_slot_end
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderNumber, customer_id, origin_dc_id, destination_address,
      destination_city, destination_latitude, destination_longitude,
      order_type || 'standard', priority || 1, total_weight, total_volume,
      total_items, special_instructions, requested_delivery_date,
      delivery_time_slot_start, delivery_time_slot_end
    );

    // Create audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (?, 'CREATE', 'order', ?, ?)
    `).run(req.user.id, result.lastInsertRowid, JSON.stringify({ order_number: orderNumber }));

    res.status(201).json({
      message: 'Order created successfully',
      order_id: result.lastInsertRowid,
      order_number: orderNumber
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update order status
router.put('/:id/status', authenticateToken, requirePermission('update_status'), (req, res) => {
  try {
    const { status, delay_reason } = req.body;
    const orderId = req.params.id;

    const validStatuses = ['pending', 'validated', 'grouped', 'dispatched', 'in_transit', 'delivered', 'cancelled', 'returned'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    db.prepare(`
      UPDATE orders SET status = ?, delay_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(status, delay_reason || null, orderId);

    // Create alert for status changes
    if (status === 'cancelled' || status === 'returned') {
      db.prepare(`
        INSERT INTO alerts (alert_type, severity, title, message, related_entity_type, related_entity_id)
        VALUES (?, 'warning', ?, ?, 'order', ?)
      `).run(
        status === 'cancelled' ? 'system' : 'delay',
        `Order ${order.order_number} ${status}`,
        `Order ${order.order_number} has been marked as ${status}${delay_reason ? `: ${delay_reason}` : ''}`,
        orderId
      );
    }

    res.json({ message: 'Order status updated', order_id: orderId, status });
  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get order statistics
router.get('/stats/summary', authenticateToken, (req, res) => {
  try {
    const { date_from, date_to } = req.query;

    const dateFilter = date_from && date_to
      ? 'WHERE created_at BETWEEN ? AND ?'
      : date_from
        ? 'WHERE created_at >= ?'
        : '';

    const params = date_from && date_to ? [date_from, date_to] : date_from ? [date_from] : [];

    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_orders,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'validated' THEN 1 ELSE 0 END) as validated,
        SUM(CASE WHEN status = 'dispatched' THEN 1 ELSE 0 END) as dispatched,
        SUM(CASE WHEN status = 'in_transit' THEN 1 ELSE 0 END) as in_transit,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) as returned,
        SUM(total_weight) as total_weight,
        SUM(total_volume) as total_volume
      FROM orders ${dateFilter}
    `).get(...params);

    res.json(stats);
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;