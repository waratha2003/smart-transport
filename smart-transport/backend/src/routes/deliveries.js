const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requirePermission } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Generate delivery code
function generateDeliveryCode() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `DEL-${dateStr}-${random}`;
}

// Get all deliveries
router.get('/', authenticateToken, (req, res) => {
  try {
    const { status, date, driver_id, vehicle_id, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT d.*,
        o.order_number, o.destination_city,
        v.vehicle_code, v.plate_number,
        dr.first_name || ' ' || dr.last_name as driver_name,
        r.name as route_name
      FROM deliveries d
      JOIN orders o ON d.order_id = o.id
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      LEFT JOIN routes r ON d.route_id = r.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND d.status = ?';
      params.push(status);
    }
    if (date) {
      query += ' AND d.scheduled_date = ?';
      params.push(date);
    }
    if (driver_id) {
      query += ' AND d.driver_id = ?';
      params.push(driver_id);
    }
    if (vehicle_id) {
      query += ' AND d.vehicle_id = ?';
      params.push(vehicle_id);
    }

    query += ' ORDER BY d.scheduled_date DESC, d.scheduled_time ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const deliveries = db.prepare(query).all(...params);

    const countQuery = 'SELECT COUNT(*) as total FROM deliveries WHERE 1=1' +
      (status ? ' AND status = ?' : '') +
      (date ? ' AND scheduled_date = ?' : '') +
      (driver_id ? ' AND driver_id = ?' : '') +
      (vehicle_id ? ' AND vehicle_id = ?' : '');
    const countParams = params.slice(0, -2);
    const { total } = db.prepare(countQuery).get(...countParams);

    res.json({
      data: deliveries,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    console.error('Get deliveries error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get delivery by ID
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const delivery = db.prepare(`
      SELECT d.*,
        o.order_number, o.destination_address, o.destination_city, o.destination_latitude, o.destination_longitude,
        v.vehicle_code, v.plate_number, v.vehicle_type,
        dr.first_name, dr.last_name, dr.phone as driver_phone,
        r.name as route_name, r.total_distance_km as route_distance
      FROM deliveries d
      JOIN orders o ON d.order_id = o.id
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      LEFT JOIN routes r ON d.route_id = r.id
      WHERE d.id = ?
    `).get(req.params.id);

    if (!delivery) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    // Get GPS logs for this delivery
    const gpsLogs = db.prepare(`
      SELECT * FROM gps_logs WHERE delivery_id = ? ORDER BY timestamp ASC
    `).all(req.params.id);

    res.json({ ...delivery, gps_logs });
  } catch (error) {
    console.error('Get delivery error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create delivery (assign order to vehicle/driver)
router.post('/', authenticateToken, requirePermission('assign_drivers'), (req, res) => {
  try {
    const {
      order_id, route_id, vehicle_id, driver_id,
      scheduled_date, scheduled_time, estimated_duration_minutes
    } = req.body;

    // Verify order exists and is in correct status
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (!['validated', 'grouped'].includes(order.status)) {
      return res.status(400).json({ error: 'Order must be validated or grouped before scheduling delivery' });
    }

    // Verify vehicle is available
    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
    if (!vehicle || vehicle.status !== 'available') {
      return res.status(400).json({ error: 'Vehicle not available' });
    }

    // Verify driver is available
    const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(driver_id);
    if (!driver || driver.status !== 'available') {
      return res.status(400).json({ error: 'Driver not available' });
    }

    const deliveryCode = generateDeliveryCode();

    const result = db.prepare(`
      INSERT INTO deliveries (
        delivery_code, order_id, route_id, vehicle_id, driver_id,
        scheduled_date, scheduled_time, estimated_duration_minutes, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')
    `).run(
      deliveryCode, order_id, route_id, vehicle_id, driver_id,
      scheduled_date, scheduled_time, estimated_duration_minutes
    );

    // Update order status
    db.prepare("UPDATE orders SET status = 'dispatched', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(order_id);

    // Update vehicle status
    db.prepare("UPDATE vehicles SET status = 'in_use', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(vehicle_id);

    // Update driver status
    db.prepare("UPDATE drivers SET status = 'driving', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(driver_id);

    res.status(201).json({
      message: 'Delivery scheduled successfully',
      delivery_id: result.lastInsertRowid,
      delivery_code: deliveryCode
    });
  } catch (error) {
    console.error('Create delivery error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update delivery status
router.put('/:id/status', authenticateToken, (req, res) => {
  try {
    const { status, distance_km, fuel_consumed, delay_minutes, delay_reason, notes } = req.body;
    const deliveryId = req.params.id;

    const validStatuses = ['scheduled', 'loading', 'in_progress', 'completed', 'failed', 'returned'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const delivery = db.prepare(`
      SELECT d.*, o.order_number
      FROM deliveries d
      JOIN orders o ON d.order_id = o.id
      WHERE d.id = ?
    `).get(deliveryId);

    if (!delivery) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    // Update delivery
    const updateFields = ['status = ?', 'updated_at = CURRENT_TIMESTAMP'];
    const updateValues = [status];

    if (status === 'in_progress') {
      updateFields.push('actual_start_time = CURRENT_TIMESTAMP');
    }

    if (status === 'completed') {
      updateFields.push('actual_end_time = CURRENT_TIMESTAMP');
      if (distance_km) {
        updateFields.push('distance_km = ?');
        updateValues.push(distance_km);
      }
      if (fuel_consumed) {
        updateFields.push('fuel_consumed_liters = ?');
        updateValues.push(fuel_consumed);
      }
      // Calculate actual duration
      if (delivery.actual_start_time) {
        updateFields.push("actual_duration_minutes = (julianday('now') - julianday(actual_start_time)) * 24 * 60");
      }
    }

    if (delay_minutes) {
      updateFields.push('delay_minutes = ?');
      updateValues.push(delay_minutes);
    }
    if (delay_reason) {
      updateFields.push('delay_reason = ?');
      updateValues.push(delay_reason);
    }
    if (notes) {
      updateFields.push('notes = ?');
      updateValues.push(notes);
    }

    updateValues.push(deliveryId);

    db.prepare(`UPDATE deliveries SET ${updateFields.join(', ')} WHERE id = ?`).run(...updateValues);

    // Update order status
    const orderStatusMap = {
      'scheduled': 'dispatched',
      'loading': 'dispatched',
      'in_progress': 'in_transit',
      'completed': 'delivered',
      'failed': 'cancelled',
      'returned': 'returned'
    };
    db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(orderStatusMap[status], delivery.order_id);

    // Release vehicle and driver if completed/failed
    if (['completed', 'failed'].includes(status)) {
      db.prepare("UPDATE vehicles SET status = 'available', total_distance_km = total_distance_km + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .run(distance_km || 0, delivery.vehicle_id);
      db.prepare("UPDATE drivers SET status = 'available', total_distance_km = total_distance_km + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .run(distance_km || 0, delivery.driver_id);
    }

    // Create alert for delays
    if (delay_minutes && delay_minutes > 30) {
      db.prepare(`
        INSERT INTO alerts (alert_type, severity, title, message, related_entity_type, related_entity_id)
        VALUES ('delay', 'warning', ?, ?, 'delivery', ?)
      `).run(
        `Delivery Delayed: ${delivery.delivery_code}`,
        `Delivery ${delivery.delivery_code} for order ${delivery.order_number} is delayed by ${delay_minutes} minutes. Reason: ${delay_reason || 'Not specified'}`,
        deliveryId
      );
    }

    res.json({ message: 'Delivery status updated', delivery_id: deliveryId, status });
  } catch (error) {
    console.error('Update delivery status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Log GPS position
router.post('/:id/gps', authenticateToken, (req, res) => {
  try {
    const { latitude, longitude, speed_kmh, heading } = req.body;

    const delivery = db.prepare('SELECT id, vehicle_id FROM deliveries WHERE id = ?').get(req.params.id);
    if (!delivery) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    db.prepare(`
      INSERT INTO gps_logs (delivery_id, vehicle_id, latitude, longitude, speed_kmh, heading)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(delivery.id, delivery.vehicle_id, latitude, longitude, speed_kmh, heading);

    res.status(201).json({ message: 'GPS position logged' });
  } catch (error) {
    console.error('Log GPS error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get delivery statistics
router.get('/stats/summary', authenticateToken, (req, res) => {
  try {
    const { date_from, date_to } = req.query;

    const dateFilter = date_from && date_to
      ? 'WHERE scheduled_date BETWEEN ? AND ?'
      : date_from
        ? 'WHERE scheduled_date >= ?'
        : '';

    const params = date_from && date_to ? [date_from, date_to] : date_from ? [date_from] : [];

    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_deliveries,
        SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as scheduled,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN delay_minutes > 0 THEN 1 ELSE 0 END) as delayed_count,
        AVG(delay_minutes) as avg_delay_minutes,
        SUM(distance_km) as total_distance_km,
        SUM(fuel_consumed_liters) as total_fuel_liters,
        AVG(CASE WHEN status = 'completed' THEN actual_duration_minutes ELSE NULL END) as avg_delivery_time
      FROM deliveries ${dateFilter}
    `).get(...params);

    res.json(stats);
  } catch (error) {
    console.error('Get delivery stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;