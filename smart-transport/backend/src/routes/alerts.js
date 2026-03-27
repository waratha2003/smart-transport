const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Get all alerts
router.get('/', authenticateToken, (req, res) => {
  try {
    const { type, severity, is_read, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM alerts WHERE 1=1';
    const params = [];

    if (type) {
      query += ' AND alert_type = ?';
      params.push(type);
    }
    if (severity) {
      query += ' AND severity = ?';
      params.push(severity);
    }
    if (is_read !== undefined) {
      query += ' AND is_read = ?';
      params.push(is_read === 'true' ? 1 : 0);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const alerts = db.prepare(query).all(...params);

    const countQuery = 'SELECT COUNT(*) as total FROM alerts WHERE 1=1' +
      (type ? ' AND alert_type = ?' : '') +
      (severity ? ' AND severity = ?' : '') +
      (is_read !== undefined ? ' AND is_read = ?' : '');
    const countParams = params.slice(0, -2);
    const { total } = db.prepare(countQuery).get(...countParams);

    res.json({
      data: alerts,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get unread alert count
router.get('/unread-count', authenticateToken, (req, res) => {
  try {
    const { severity } = req.query;

    let query = 'SELECT COUNT(*) as count FROM alerts WHERE is_read = 0';
    const params = [];

    if (severity) {
      query += ' AND severity = ?';
      params.push(severity);
    }

    const { count } = db.prepare(query).get(...params);

    res.json({ unread_count: count });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get alert by ID
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const alert = db.prepare('SELECT * FROM alerts WHERE id = ?').get(req.params.id);

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json(alert);
  } catch (error) {
    console.error('Get alert error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create alert
router.post('/', authenticateToken, (req, res) => {
  try {
    const { alert_type, severity, title, message, related_entity_type, related_entity_id } = req.body;

    const validTypes = ['delay', 'vehicle_issue', 'driver_issue', 'route_issue', 'maintenance', 'system', 'custom'];
    const validSeverities = ['info', 'warning', 'error', 'critical'];

    if (!validTypes.includes(alert_type)) {
      return res.status(400).json({ error: 'Invalid alert type' });
    }
    if (!validSeverities.includes(severity)) {
      return res.status(400).json({ error: 'Invalid severity' });
    }

    const result = db.prepare(`
      INSERT INTO alerts (alert_type, severity, title, message, related_entity_type, related_entity_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(alert_type, severity, title, message, related_entity_type, related_entity_id);

    res.status(201).json({
      message: 'Alert created successfully',
      alert_id: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Create alert error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark alert as read
router.put('/:id/read', authenticateToken, (req, res) => {
  try {
    const result = db.prepare('UPDATE alerts SET is_read = 1 WHERE id = ?').run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ message: 'Alert marked as read' });
  } catch (error) {
    console.error('Mark alert read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark all alerts as read
router.put('/read-all', authenticateToken, (req, res) => {
  try {
    db.prepare('UPDATE alerts SET is_read = 1 WHERE is_read = 0').run();

    res.json({ message: 'All alerts marked as read' });
  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Resolve alert
router.put('/:id/resolve', authenticateToken, (req, res) => {
  try {
    const { resolution_note } = req.body;

    const result = db.prepare(`
      UPDATE alerts SET is_resolved = 1, resolved_by = ?, resolved_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(req.user.id, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ message: 'Alert resolved' });
  } catch (error) {
    console.error('Resolve alert error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete alert (admin only)
router.delete('/:id', authenticateToken, requireRole('admin'), (req, res) => {
  try {
    const result = db.prepare('DELETE FROM alerts WHERE id = ?').run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ message: 'Alert deleted' });
  } catch (error) {
    console.error('Delete alert error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get alert statistics
router.get('/stats/summary', authenticateToken, (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_alerts,
        SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as unread,
        SUM(CASE WHEN is_resolved = 0 THEN 1 ELSE 0 END) as unresolved,
        SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) as critical,
        SUM(CASE WHEN severity = 'error' THEN 1 ELSE 0 END) as error,
        SUM(CASE WHEN severity = 'warning' THEN 1 ELSE 0 END) as warning,
        SUM(CASE WHEN severity = 'info' THEN 1 ELSE 0 END) as info,
        SUM(CASE WHEN alert_type = 'delay' THEN 1 ELSE 0 END) as delays,
        SUM(CASE WHEN alert_type = 'vehicle_issue' THEN 1 ELSE 0 END) as vehicle_issues,
        SUM(CASE WHEN alert_type = 'driver_issue' THEN 1 ELSE 0 END) as driver_issues,
        SUM(CASE WHEN alert_type = 'maintenance' THEN 1 ELSE 0 END) as maintenance
      FROM alerts
    `).get();

    res.json(stats);
  } catch (error) {
    console.error('Alert stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;