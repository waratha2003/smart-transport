const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requirePermission } = require('../middleware/auth');

// Get all vehicles
router.get('/', authenticateToken, (req, res) => {
  try {
    const { status, type, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT v.*, dc.name as current_dc_name
      FROM vehicles v
      LEFT JOIN distribution_centers dc ON v.current_dc_id = dc.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND v.status = ?';
      params.push(status);
    }
    if (type) {
      query += ' AND v.vehicle_type = ?';
      params.push(type);
    }

    query += ' ORDER BY v.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const vehicles = db.prepare(query).all(...params);

    const { total } = db.prepare('SELECT COUNT(*) as total FROM vehicles').get();

    res.json({
      data: vehicles,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get vehicle by ID
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const vehicle = db.prepare(`
      SELECT v.*, dc.name as current_dc_name
      FROM vehicles v
      LEFT JOIN distribution_centers dc ON v.current_dc_id = dc.id
      WHERE v.id = ?
    `).get(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    // Get maintenance history
    const maintenance = db.prepare(`
      SELECT * FROM maintenance_records WHERE vehicle_id = ? ORDER BY performed_at DESC LIMIT 10
    `).all(req.params.id);

    res.json({ ...vehicle, maintenance_history: maintenance });
  } catch (error) {
    console.error('Get vehicle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create vehicle
router.post('/', authenticateToken, requirePermission('manage_users'), (req, res) => {
  try {
    const {
      vehicle_code, plate_number, vehicle_type, brand, model, year,
      capacity_volume, capacity_weight, fuel_type, fuel_efficiency_km_per_l,
      current_dc_id
    } = req.body;

    const result = db.prepare(`
      INSERT INTO vehicles (
        vehicle_code, plate_number, vehicle_type, brand, model, year,
        capacity_volume, capacity_weight, fuel_type, fuel_efficiency_km_per_l,
        current_dc_id, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available')
    `).run(
      vehicle_code, plate_number, vehicle_type, brand, model, year,
      capacity_volume, capacity_weight, fuel_type, fuel_efficiency_km_per_l,
      current_dc_id
    );

    res.status(201).json({
      message: 'Vehicle created successfully',
      vehicle_id: result.lastInsertRowid
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'Vehicle code or plate number already exists' });
    }
    console.error('Create vehicle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update vehicle
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { status, current_dc_id, last_maintenance_date, next_maintenance_date } = req.body;

    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    db.prepare(`
      UPDATE vehicles SET
        status = COALESCE(?, status),
        current_dc_id = COALESCE(?, current_dc_id),
        last_maintenance_date = COALESCE(?, last_maintenance_date),
        next_maintenance_date = COALESCE(?, next_maintenance_date),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, current_dc_id, last_maintenance_date, next_maintenance_date, req.params.id);

    res.json({ message: 'Vehicle updated successfully' });
  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update vehicle status
router.put('/:id/status', authenticateToken, (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['available', 'in_use', 'maintenance', 'inactive'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    db.prepare('UPDATE vehicles SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(status, req.params.id);

    res.json({ message: 'Vehicle status updated' });
  } catch (error) {
    console.error('Update vehicle status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get vehicle statistics
router.get('/stats/summary', authenticateToken, (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_vehicles,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN status = 'in_use' THEN 1 ELSE 0 END) as in_use,
        SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance,
        SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
        SUM(CASE WHEN vehicle_type = 'truck' THEN 1 ELSE 0 END) as trucks,
        SUM(CASE WHEN vehicle_type = 'van' THEN 1 ELSE 0 END) as vans,
        SUM(CASE WHEN vehicle_type = 'motorcycle' THEN 1 ELSE 0 END) as motorcycles,
        AVG(fuel_efficiency_km_per_l) as avg_fuel_efficiency,
        SUM(total_distance_km) as total_distance
      FROM vehicles
    `).get();

    res.json(stats);
  } catch (error) {
    console.error('Get vehicle stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add maintenance record
router.post('/:id/maintenance', authenticateToken, (req, res) => {
  try {
    const { maintenance_type, description, cost, performed_at, performed_by, odometer_reading, notes } = req.body;

    const result = db.prepare(`
      INSERT INTO maintenance_records (
        vehicle_id, maintenance_type, description, cost,
        performed_at, performed_by, odometer_reading, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.params.id, maintenance_type, description, cost,
      performed_at, performed_by, odometer_reading, notes
    );

    // Update vehicle's last maintenance date
    db.prepare(`
      UPDATE vehicles SET
        last_maintenance_date = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(performed_at, req.params.id);

    res.status(201).json({
      message: 'Maintenance record added',
      record_id: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Add maintenance error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;