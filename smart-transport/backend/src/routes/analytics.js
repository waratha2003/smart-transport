const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Get KPI dashboard summary
router.get('/dashboard', authenticateToken, (req, res) => {
  try {
    const { period = 'month' } = req.query;

    // Calculate date range
    const today = new Date();
    let dateFrom;
    switch (period) {
      case 'week':
        dateFrom = new Date(today.setDate(today.getDate() - 7)).toISOString().slice(0, 10);
        break;
      case 'month':
        dateFrom = new Date(today.setMonth(today.getMonth() - 1)).toISOString().slice(0, 10);
        break;
      case 'quarter':
        dateFrom = new Date(today.setMonth(today.getMonth() - 3)).toISOString().slice(0, 10);
        break;
      case 'year':
        dateFrom = new Date(today.setFullYear(today.getFullYear() - 1)).toISOString().slice(0, 10);
        break;
      default:
        dateFrom = new Date(today.setMonth(today.getMonth() - 1)).toISOString().slice(0, 10);
    }

    // Delivery metrics
    const deliveryStats = db.prepare(`
      SELECT
        COUNT(*) as total_deliveries,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN actual_duration_minutes <= estimated_duration_minutes THEN 1 ELSE 0 END) as on_time,
        AVG(actual_duration_minutes) as avg_delivery_time,
        AVG(delay_minutes) as avg_delay,
        SUM(distance_km) as total_distance,
        SUM(fuel_consumed_liters) as total_fuel
      FROM deliveries
      WHERE scheduled_date >= ?
    `).get(dateFrom);

    // Calculate OTD rate
    const onTimeRate = deliveryStats.total_deliveries > 0
      ? ((deliveryStats.on_time / deliveryStats.completed) * 100).toFixed(2)
      : 0;

    // Order metrics
    const orderStats = db.prepare(`
      SELECT
        COUNT(*) as total_orders,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        SUM(total_weight) as total_weight,
        SUM(total_volume) as total_volume
      FROM orders
      WHERE created_at >= ?
    `).get(dateFrom);

    // Vehicle utilization
    const vehicleStats = db.prepare(`
      SELECT
        COUNT(*) as total_vehicles,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN status = 'in_use' THEN 1 ELSE 0 END) as in_use,
        AVG(fuel_efficiency_km_per_l) as avg_fuel_efficiency
      FROM vehicles
    `).get();

    const utilizationRate = vehicleStats.total_vehicles > 0
      ? ((vehicleStats.in_use / vehicleStats.total_vehicles) * 100).toFixed(2)
      : 0;

    // Driver metrics
    const driverStats = db.prepare(`
      SELECT
        COUNT(*) as total_drivers,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
        AVG(safety_score) as avg_safety_score,
        AVG(on_time_delivery_rate) as avg_on_time_rate
      FROM drivers
    `).get();

    // Carbon emissions
    const carbonStats = db.prepare(`
      SELECT
        SUM(co2_emissions_kg) as total_emissions_kg,
        AVG(reduction_percentage) as avg_reduction_pct
      FROM carbon_emissions
      WHERE date >= ?
    `).get(dateFrom);

    // Cost (from deliveries)
    const costStats = db.prepare(`
      SELECT
        SUM(cost) as total_cost,
        AVG(cost) as avg_cost_per_delivery
      FROM deliveries
      WHERE scheduled_date >= ? AND cost IS NOT NULL
    `).get(dateFrom);

    res.json({
      period,
      date_range: { from: dateFrom, to: new Date().toISOString().slice(0, 10) },
      deliveries: {
        total: deliveryStats.total_deliveries || 0,
        completed: deliveryStats.completed || 0,
        failed: deliveryStats.failed || 0,
        on_time_rate: parseFloat(onTimeRate) || 0,
        avg_delivery_time_minutes: Math.round(deliveryStats.avg_delivery_time) || 0,
        avg_delay_minutes: Math.round(deliveryStats.avg_delay) || 0,
        total_distance_km: Math.round(deliveryStats.total_distance) || 0,
        total_fuel_liters: Math.round(deliveryStats.total_fuel) || 0
      },
      orders: {
        total: orderStats.total_orders || 0,
        delivered: orderStats.delivered || 0,
        cancelled: orderStats.cancelled || 0,
        total_weight_kg: Math.round(orderStats.total_weight) || 0,
        total_volume_m3: Math.round(orderStats.total_volume) || 0
      },
      vehicles: {
        total: vehicleStats.total_vehicles || 0,
        available: vehicleStats.available || 0,
        in_use: vehicleStats.in_use || 0,
        utilization_rate: parseFloat(utilizationRate) || 0,
        avg_fuel_efficiency: Math.round(vehicleStats.avg_fuel_efficiency * 100) / 100 || 0
      },
      drivers: {
        total: driverStats.total_drivers || 0,
        available: driverStats.available || 0,
        avg_safety_score: Math.round(driverStats.avg_safety_score) || 100,
        avg_on_time_rate: Math.round(driverStats.avg_on_time_rate) || 0
      },
      carbon: {
        total_emissions_kg: Math.round(carbonStats.total_emissions_kg) || 0,
        avg_reduction_pct: Math.round(carbonStats.avg_reduction_pct) || 0
      },
      costs: {
        total: Math.round(costStats.total_cost) || 0,
        avg_per_delivery: Math.round(costStats.avg_cost_per_delivery) || 0
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get trend data (for charts)
router.get('/trends', authenticateToken, (req, res) => {
  try {
    const { metric = 'deliveries', period = 'month' } = req.query;

    let groupBy, dateFormat, dateFrom;
    const today = new Date();

    switch (period) {
      case 'week':
        groupBy = "strftime('%Y-%m-%d', created_at)";
        dateFrom = new Date(today.setDate(today.getDate() - 7)).toISOString().slice(0, 10);
        break;
      case 'month':
        groupBy = "strftime('%Y-%m-%d', created_at)";
        dateFrom = new Date(today.setMonth(today.getMonth() - 1)).toISOString().slice(0, 10);
        break;
      case 'year':
        groupBy = "strftime('%Y-%m', created_at)";
        dateFrom = new Date(today.setFullYear(today.getFullYear() - 1)).toISOString().slice(0, 10);
        break;
      default:
        groupBy = "strftime('%Y-%m-%d', created_at)";
        dateFrom = new Date(today.setMonth(today.getMonth() - 1)).toISOString().slice(0, 10);
    }

    let query, dateColumn;
    switch (metric) {
      case 'deliveries':
        query = `
          SELECT ${groupBy} as date, COUNT(*) as count,
                 SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                 AVG(actual_duration_minutes) as avg_time
          FROM deliveries
          WHERE scheduled_date >= ?
          GROUP BY ${groupBy}
          ORDER BY date
        `;
        dateColumn = 'scheduled_date';
        break;
      case 'orders':
        query = `
          SELECT ${groupBy} as date, COUNT(*) as count,
                 SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered
          FROM orders
          WHERE created_at >= ?
          GROUP BY ${groupBy}
          ORDER BY date
        `;
        dateColumn = 'created_at';
        break;
      case 'carbon':
        query = `
          SELECT ${groupBy} as date, SUM(co2_emissions_kg) as emissions,
                 AVG(reduction_percentage) as reduction
          FROM carbon_emissions
          WHERE date >= ?
          GROUP BY ${groupBy}
          ORDER BY date
        `;
        dateColumn = 'date';
        break;
      case 'fuel':
        query = `
          SELECT ${groupBy} as date, SUM(fuel_consumed_liters) as fuel,
                 AVG(distance_km) as distance
          FROM deliveries
          WHERE scheduled_date >= ? AND fuel_consumed_liters IS NOT NULL
          GROUP BY ${groupBy}
          ORDER BY date
        `;
        dateColumn = 'scheduled_date';
        break;
      default:
        query = `
          SELECT ${groupBy} as date, COUNT(*) as count
          FROM deliveries
          WHERE scheduled_date >= ?
          GROUP BY ${groupBy}
          ORDER BY date
        `;
        dateColumn = 'scheduled_date';
    }

    const data = db.prepare(query).all(dateFrom);

    res.json({
      metric,
      period,
      data
    });
  } catch (error) {
    console.error('Trends error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get top performers
router.get('/top-performers', authenticateToken, (req, res) => {
  try {
    const { type = 'drivers', limit = 10 } = req.query;

    let data;
    if (type === 'drivers') {
      data = db.prepare(`
        SELECT id, employee_id, first_name, last_name,
               total_deliveries, on_time_delivery_rate, safety_score
        FROM drivers
        ORDER BY on_time_delivery_rate DESC, safety_score DESC
        LIMIT ?
      `).all(parseInt(limit));
    } else if (type === 'vehicles') {
      data = db.prepare(`
        SELECT v.id, v.vehicle_code, v.plate_number, v.vehicle_type,
               v.total_distance_km, v.fuel_efficiency_km_per_l,
               COUNT(d.id) as delivery_count
        FROM vehicles v
        LEFT JOIN deliveries d ON v.id = d.vehicle_id
        GROUP BY v.id
        ORDER BY delivery_count DESC
        LIMIT ?
      `).all(parseInt(limit));
    } else if (type === 'routes') {
      data = db.prepare(`
        SELECT r.id, r.route_code, r.name, r.total_distance_km,
               COUNT(d.id) as delivery_count,
               AVG(d.actual_duration_minutes) as avg_duration,
               AVG(d.delay_minutes) as avg_delay
        FROM routes r
        LEFT JOIN deliveries d ON r.id = d.route_id
        GROUP BY r.id
        ORDER BY delivery_count DESC
        LIMIT ?
      `).all(parseInt(limit));
    }

    res.json({ type, data });
  } catch (error) {
    console.error('Top performers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Calculate and store KPI metrics
router.post('/calculate-kpis', authenticateToken, (req, res) => {
  try {
    const { date } = req.body;
    const kpiDate = date || new Date().toISOString().slice(0, 10);

    // OTD Rate
    const otdResult = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN d.actual_duration_minutes <= d.estimated_duration_minutes THEN 1 ELSE 0 END) as on_time
      FROM deliveries d
      WHERE date(d.scheduled_date) = ?
    `).get(kpiDate);

    const otdRate = otdResult.total > 0 ? (otdResult.on_time / otdResult.total) * 100 : 0;

    // Store KPI
    db.prepare(`
      INSERT INTO kpi_metrics (metric_date, metric_type, metric_name, value, unit, period)
      VALUES (?, 'delivery', 'on_time_delivery_rate', ?, '%', 'daily')
    `).run(kpiDate, otdRate);

    // Cost per delivery
    const costResult = db.prepare(`
      SELECT AVG(cost) as avg_cost FROM deliveries
      WHERE date(scheduled_date) = ? AND cost IS NOT NULL
    `).get(kpiDate);

    if (costResult.avg_cost) {
      db.prepare(`
        INSERT INTO kpi_metrics (metric_date, metric_type, metric_name, value, unit, period)
        VALUES (?, 'cost', 'avg_cost_per_delivery', ?, 'THB', 'daily')
      `).run(kpiDate, costResult.avg_cost);
    }

    // Carbon emissions
    const carbonResult = db.prepare(`
      SELECT SUM(co2_emissions_kg) as total FROM carbon_emissions
      WHERE date = ?
    `).get(kpiDate);

    if (carbonResult.total) {
      db.prepare(`
        INSERT INTO kpi_metrics (metric_date, metric_type, metric_name, value, unit, period)
        VALUES (?, 'carbon', 'total_emissions', ?, 'kg', 'daily')
      `).run(kpiDate, carbonResult.total);
    }

    res.json({
      message: 'KPIs calculated successfully',
      date: kpiDate,
      metrics: {
        on_time_delivery_rate: Math.round(otdRate * 100) / 100,
        avg_cost_per_delivery: costResult.avg_cost || 0,
        total_carbon_emissions: carbonResult.total || 0
      }
    });
  } catch (error) {
    console.error('Calculate KPIs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;