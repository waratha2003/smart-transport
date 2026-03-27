const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requirePermission } = require('../middleware/auth');

// Get all drivers
router.get('/', authenticateToken, (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT d.*, v.vehicle_code, v.plate_number, dc.name as current_dc_name
      FROM drivers d
      LEFT JOIN vehicles v ON d.current_vehicle_id = v.id
      LEFT JOIN distribution_centers dc ON d.current_dc_id = dc.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND d.status = ?';
      params.push(status);
    }

    query += ' ORDER BY d.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const drivers = db.prepare(query).all(...params);

    const { total } = db.prepare('SELECT COUNT(*) as total FROM drivers').get();

    res.json({
      data: drivers,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    console.error('Get drivers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get driver by ID
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const driver = db.prepare(`
      SELECT d.*, v.vehicle_code, v.plate_number, dc.name as current_dc_name
      FROM drivers d
      LEFT JOIN vehicles v ON d.current_vehicle_id = v.id
      LEFT JOIN distribution_centers dc ON d.current_dc_id = dc.id
      WHERE d.id = ?
    `).get(req.params.id);

    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    // Get delivery history
    const deliveries = db.prepare(`
      SELECT dl.*, o.order_number
      FROM deliveries dl
      JOIN orders o ON dl.order_id = o.id
      WHERE dl.driver_id = ?
      ORDER BY dl.scheduled_date DESC
      LIMIT 20
    `).all(req.params.id);

    res.json({ ...driver, delivery_history: deliveries });
  } catch (error) {
    console.error('Get driver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create driver
router.post('/', authenticateToken, requirePermission('manage_users'), (req, res) => {
  try {
    const {
      employee_id, first_name, last_name, phone, email,
      license_number, license_expiry, current_dc_id
    } = req.body;

    const result = db.prepare(`
      INSERT INTO drivers (
        employee_id, first_name, last_name, phone, email,
        license_number, license_expiry, current_dc_id, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'available')
    `).run(
      employee_id, first_name, last_name, phone, email,
      license_number, license_expiry, current_dc_id
    );

    res.status(201).json({
      message: 'Driver created successfully',
      driver_id: result.lastInsertRowid
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'Employee ID already exists' });
    }
    console.error('Create driver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update driver
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { status, current_vehicle_id, current_dc_id, safety_score, on_time_delivery_rate } = req.body;

    db.prepare(`
      UPDATE drivers SET
        status = COALESCE(?, status),
        current_vehicle_id = COALESCE(?, current_vehicle_id),
        current_dc_id = COALESCE(?, current_dc_id),
        safety_score = COALESCE(?, safety_score),
        on_time_delivery_rate = COALESCE(?, on_time_delivery_rate),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, current_vehicle_id, current_dc_id, safety_score, on_time_delivery_rate, req.params.id);

    res.json({ message: 'Driver updated successfully' });
  } catch (error) {
    console.error('Update driver error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update driver score (after delivery completion)
router.put('/:id/score', authenticateToken, (req, res) => {
  try {
    const { was_on_time, safety_incident } = req.body;

    const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(req.params.id);
    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    // Calculate new scores
    let newSafetyScore = driver.safety_score;
    let newOnTimeRate = driver.on_time_delivery_rate;

    if (safety_incident) {
      newSafetyScore = Math.max(0, newSafetyScore - 5);
    }

    if (was_on_time !== undefined) {
      const totalDeliveries = driver.total_deliveries + 1;
      const onTimeDeliveries = Math.round(driver.on_time_delivery_rate * driver.total_deliveries / 100) + (was_on_time ? 1 : 0);
      newOnTimeRate = (onTimeDeliveries / totalDeliveries) * 100;

      db.prepare(`
        UPDATE drivers SET
          safety_score = ?,
          on_time_delivery_rate = ?,
          total_deliveries = total_deliveries + 1,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(newSafetyScore, newOnTimeRate, req.params.id);
    } else {
      db.prepare(`
        UPDATE drivers SET safety_score = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(newSafetyScore, req.params.id);
    }

    res.json({
      message: 'Driver score updated',
      safety_score: newSafetyScore,
      on_time_delivery_rate: newOnTimeRate
    });
  } catch (error) {
    console.error('Update driver score error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get driver statistics
router.get('/stats/summary', authenticateToken, (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_drivers,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN status = 'driving' THEN 1 ELSE 0 END) as driving,
        SUM(CASE WHEN status = 'off_duty' THEN 1 ELSE 0 END) as off_duty,
        AVG(safety_score) as avg_safety_score,
        AVG(on_time_delivery_rate) as avg_on_time_rate,
        SUM(total_deliveries) as total_deliveries,
        SUM(total_distance_km) as total_distance
      FROM drivers
    `).get();

    res.json(stats);
  } catch (error) {
    console.error('Get driver stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;