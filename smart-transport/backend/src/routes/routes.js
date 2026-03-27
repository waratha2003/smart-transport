const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Get all routes
router.get('/', authenticateToken, (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const routes = db.prepare(`
      SELECT r.*,
        dc1.name as origin_name,
        dc2.name as destination_name
      FROM routes r
      LEFT JOIN distribution_centers dc1 ON r.origin_dc_id = dc1.id
      LEFT JOIN distribution_centers dc2 ON r.destination_dc_id = dc2.id
      WHERE r.is_active = 1
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `).all(parseInt(limit), parseInt(offset));

    const { total } = db.prepare('SELECT COUNT(*) as total FROM routes WHERE is_active = 1').get();

    res.json({
      data: routes,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    console.error('Get routes error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get route by ID
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const route = db.prepare(`
      SELECT r.*,
        dc1.name as origin_name, dc1.latitude as origin_lat, dc1.longitude as origin_lng,
        dc2.name as destination_name, dc2.latitude as dest_lat, dc2.longitude as dest_lng
      FROM routes r
      LEFT JOIN distribution_centers dc1 ON r.origin_dc_id = dc1.id
      LEFT JOIN distribution_centers dc2 ON r.destination_dc_id = dc2.id
      WHERE r.id = ?
    `).get(req.params.id);

    if (!route) {
      return res.status(404).json({ error: 'Route not found' });
    }

    res.json(route);
  } catch (error) {
    console.error('Get route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create route
router.post('/', authenticateToken, (req, res) => {
  try {
    const {
      route_code, name, origin_dc_id, destination_dc_id, waypoints,
      total_distance_km, estimated_duration_minutes, road_type, difficulty_score
    } = req.body;

    const result = db.prepare(`
      INSERT INTO routes (
        route_code, name, origin_dc_id, destination_dc_id, waypoints,
        total_distance_km, estimated_duration_minutes, road_type, difficulty_score
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      route_code, name, origin_dc_id, destination_dc_id,
      waypoints ? JSON.stringify(waypoints) : null,
      total_distance_km, estimated_duration_minutes, road_type, difficulty_score || 1
    );

    res.status(201).json({
      message: 'Route created successfully',
      route_id: result.lastInsertRowid
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'Route code already exists' });
    }
    console.error('Create route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Optimize route (calculate best order of waypoints)
router.post('/optimize', authenticateToken, (req, res) => {
  try {
    const { stops } = req.body; // Array of {lat, lng, order_id}

    if (!stops || stops.length < 2) {
      return res.status(400).json({ error: 'At least 2 stops required' });
    }

    // Simple nearest neighbor algorithm for route optimization
    const optimizedRoute = [];
    const remaining = [...stops.slice(1)];
    let current = stops[0];
    optimizedRoute.push(current);

    while (remaining.length > 0) {
      let nearestIdx = 0;
      let nearestDist = Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const dist = calculateDistance(
          current.lat, current.lng,
          remaining[i].lat, remaining[i].lng
        );
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
      }

      current = remaining.splice(nearestIdx, 1)[0];
      optimizedRoute.push(current);
    }

    // Calculate total distance
    let totalDistance = 0;
    for (let i = 1; i < optimizedRoute.length; i++) {
      totalDistance += calculateDistance(
        optimizedRoute[i-1].lat, optimizedRoute[i-1].lng,
        optimizedRoute[i].lat, optimizedRoute[i].lng
      );
    }

    res.json({
      optimized_route: optimizedRoute,
      total_distance_km: Math.round(totalDistance * 100) / 100,
      stops_count: optimizedRoute.length
    });
  } catch (error) {
    console.error('Optimize route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

module.exports = router;