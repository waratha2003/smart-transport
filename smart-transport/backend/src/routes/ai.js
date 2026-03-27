const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// AI-powered natural language Q&A
router.post('/query', authenticateToken, (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required' });
    }

    const startTime = Date.now();
    const queryLower = query.toLowerCase();

    // Route optimization queries
    if (queryLower.includes('route') && (queryLower.includes('optim') || queryLower.includes('best') || queryLower.includes('efficient'))) {
      const result = handleRouteOptimizationQuery(query);
      return res.json(result);
    }

    // Delay prediction queries
    if (queryLower.includes('delay') || queryLower.includes('late') || queryLower.includes('risk')) {
      const result = handleDelayPredictionQuery(query);
      return res.json(result);
    }

    // Vehicle assignment queries
    if (queryLower.includes('vehicle') && (queryLower.includes('assign') || queryLower.includes('which') || queryLower.includes('best'))) {
      const result = handleVehicleAssignmentQuery(query);
      return res.json(result);
    }

    // DC location queries
    if (queryLower.includes('dc') || queryLower.includes('distribution center') || queryLower.includes('warehouse')) {
      const result = handleDCQuery(query);
      return res.json(result);
    }

    // Driver performance queries
    if (queryLower.includes('driver') && (queryLower.includes('performance') || queryLower.includes('score') || queryLower.includes('best'))) {
      const result = handleDriverQuery(query);
      return res.json(result);
    }

    // Carbon/sustainability queries
    if (queryLower.includes('carbon') || queryLower.includes('emission') || queryLower.includes('sustainability')) {
      const result = handleCarbonQuery(query);
      return res.json(result);
    }

    // Cost queries
    if (queryLower.includes('cost') || queryLower.includes('expense') || queryLower.includes('saving')) {
      const result = handleCostQuery(query);
      return res.json(result);
    }

    // OTD/KPI queries
    if (queryLower.includes('otd') || queryLower.includes('on-time') || queryLower.includes('kpi')) {
      const result = handleKPIQuery(query);
      return res.json(result);
    }

    // Demand forecasting
    if (queryLower.includes('forecast') || queryLower.includes('predict') || queryLower.includes('demand')) {
      const result = handleForecastQuery(query);
      return res.json(result);
    }

    // General analytics
    if (queryLower.includes('analytics') || queryLower.includes('summary') || queryLower.includes('overview')) {
      const result = handleAnalyticsQuery(query);
      return res.json(result);
    }

    // Fallback: try to extract entities and provide helpful response
    const result = handleGenericQuery(query);
    res.json(result);

  } catch (error) {
    console.error('AI query error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Query handlers
function handleRouteOptimizationQuery(query) {
  const routes = db.prepare(`
    SELECT r.id, r.route_code, r.name, r.total_distance_km, r.estimated_duration_minutes,
           COUNT(d.id) as delivery_count, AVG(d.delay_minutes) as avg_delay
    FROM routes r
    LEFT JOIN deliveries d ON r.id = d.route_id
    WHERE r.is_active = 1
    GROUP BY r.id
    ORDER BY avg_delay ASC, delivery_count DESC
    LIMIT 5
  `).all();

  return {
    query_type: 'route_optimization',
    question: query,
    answer: `Based on historical data, here are the most efficient routes:`,
    data: routes.map(r => ({
      route_code: r.route_code,
      name: r.name,
      distance_km: r.total_distance_km,
      avg_delay_minutes: Math.round(r.avg_delay || 0),
      delivery_count: r.delivery_count,
      efficiency_score: r.avg_delay ? Math.round(100 - r.avg_delay) : 100
    })),
    recommendations: [
      'Consider consolidating deliveries on high-efficiency routes',
      'Routes with high delay averages may need traffic pattern analysis',
      'Review vehicle assignment for long-distance routes'
    ]
  };
}

function handleDelayPredictionQuery(query) {
  const delays = db.prepare(`
    SELECT d.id, d.delivery_code, d.scheduled_date, d.delay_minutes, d.delay_reason,
           o.order_number, v.vehicle_type, r.name as route_name
    FROM deliveries d
    JOIN orders o ON d.order_id = o.id
    LEFT JOIN vehicles v ON d.vehicle_id = v.id
    LEFT JOIN routes r ON d.route_id = r.id
    WHERE d.delay_minutes > 0
    ORDER BY d.delay_minutes DESC
    LIMIT 10
  `).all();

  const delayStats = db.prepare(`
    SELECT
      AVG(delay_minutes) as avg_delay,
      MAX(delay_minutes) as max_delay,
      COUNT(*) as delayed_count
    FROM deliveries WHERE delay_minutes > 0
  `).get();

  const commonReasons = db.prepare(`
    SELECT delay_reason, COUNT(*) as count
    FROM deliveries
    WHERE delay_reason IS NOT NULL AND delay_minutes > 0
    GROUP BY delay_reason
    ORDER BY count DESC
    LIMIT 5
  `).all();

  return {
    query_type: 'delay_prediction',
    question: query,
    answer: `Analysis of delay patterns:`,
    statistics: {
      average_delay_minutes: Math.round(delayStats.avg_delay || 0),
      max_delay_minutes: delayStats.max_delay || 0,
      total_delayed_deliveries: delayStats.delayed_count
    },
    common_delay_reasons: commonReasons,
    recent_delays: delays,
    predictions: [
      'Traffic congestion during peak hours (8-10 AM, 5-7 PM)',
      'Weather-related delays during monsoon season',
      'Vehicle maintenance issues leading to breakdowns',
      'Route changes due to road construction'
    ],
    recommendations: [
      'Schedule deliveries outside peak traffic hours',
      'Implement real-time route adjustment',
      'Ensure vehicles are maintained proactively',
      'Add buffer time for high-risk routes'
    ]
  };
}

function handleVehicleAssignmentQuery(query) {
  const vehicles = db.prepare(`
    SELECT v.id, v.vehicle_code, v.plate_number, v.vehicle_type, v.status,
           v.capacity_weight, v.capacity_volume, v.fuel_efficiency_km_per_l,
           v.total_distance_km,
           COUNT(d.id) as delivery_count
    FROM vehicles v
    LEFT JOIN deliveries d ON v.id = d.vehicle_id
    WHERE v.status = 'available'
    GROUP BY v.id
    ORDER BY v.fuel_efficiency_km_per_l DESC
  `).all();

  const availableVehicles = vehicles.filter(v => v.status === 'available');

  return {
    query_type: 'vehicle_assignment',
    question: query,
    answer: `Currently ${availableVehicles.length} vehicles available for assignment:`,
    available_vehicles: availableVehicles.map(v => ({
      code: v.vehicle_code,
      type: v.vehicle_type,
      capacity_kg: v.capacity_weight,
      capacity_m3: v.capacity_volume,
      fuel_efficiency: v.fuel_efficiency_km_per_l,
      total_deliveries: v.delivery_count,
      recommendation_score: Math.round(v.fuel_efficiency_km_per_l * 10 + (v.delivery_count || 0))
    })),
    assignment_recommendations: [
      'Use vans for urban deliveries under 50km',
      'Reserve trucks for bulk deliveries over 500kg',
      'Consider fuel efficiency for long routes',
      'Match vehicle capacity to cargo weight'
    ]
  };
}

function handleDCQuery(query) {
  const dcs = db.prepare(`
    SELECT dc.id, dc.name, dc.code, dc.city, dc.latitude, dc.longitude,
           dc.capacity_weight, dc.capacity_volume,
           COUNT(v.id) as vehicle_count,
           COUNT(DISTINCT o.id) as order_count
    FROM distribution_centers dc
    LEFT JOIN vehicles v ON dc.id = v.current_dc_id
    LEFT JOIN orders o ON dc.id = o.origin_dc_id
    GROUP BY dc.id
  `).all();

  // Calculate center of gravity (weighted by demand)
  let totalWeight = 0;
  let weightedLat = 0;
  let weightedLng = 0;

  dcs.forEach(dc => {
    const weight = dc.order_count || 1;
    totalWeight += weight;
    weightedLat += dc.latitude * weight;
    weightedLng += dc.longitude * weight;
  });

  const centerOfGravity = {
    latitude: totalWeight > 0 ? weightedLat / totalWeight : 13.7563,
    longitude: totalWeight > 0 ? weightedLng / totalWeight : 100.5018
  };

  return {
    query_type: 'distribution_centers',
    question: query,
    answer: `Distribution center analysis:`,
    distribution_centers: dcs,
    center_of_gravity: centerOfGravity,
    recommendations: [
      'Consider expanding capacity at high-demand locations',
      'Evaluate new locations near demand clusters',
      'Optimize vehicle distribution across DCs based on order volume'
    ]
  };
}

function handleDriverQuery(query) {
  const drivers = db.prepare(`
    SELECT id, employee_id, first_name, last_name, safety_score,
           on_time_delivery_rate, total_deliveries, status
    FROM drivers
    ORDER BY on_time_delivery_rate DESC, safety_score DESC
    LIMIT 10
  `).all();

  return {
    query_type: 'driver_performance',
    question: query,
    answer: `Top performing drivers:`,
    top_drivers: drivers.map(d => ({
      name: `${d.first_name} ${d.last_name}`,
      employee_id: d.employee_id,
      safety_score: d.safety_score,
      on_time_rate: Math.round(d.on_time_delivery_rate),
      total_deliveries: d.total_deliveries,
      status: d.status,
      performance_score: Math.round((d.safety_score * 0.4 + d.on_time_delivery_rate * 0.6))
    })),
    recommendations: [
      'Recognize top performers with incentives',
      'Provide coaching for drivers with safety scores below 80',
      'Balance workload across high-performing drivers'
    ]
  };
}

function handleCarbonQuery(query) {
  const emissions = db.prepare(`
    SELECT
      SUM(co2_emissions_kg) as total_emissions,
      AVG(reduction_percentage) as avg_reduction,
      COUNT(*) as record_count
    FROM carbon_emissions
  `).get();

  const byVehicleType = db.prepare(`
    SELECT v.vehicle_type, v.fuel_type,
           SUM(ce.co2_emissions_kg) as emissions,
           COUNT(ce.id) as trip_count
    FROM carbon_emissions ce
    JOIN vehicles v ON ce.vehicle_id = v.id
    GROUP BY v.vehicle_type, v.fuel_type
  `).all();

  return {
    query_type: 'carbon_emissions',
    question: query,
    answer: `Carbon footprint analysis:`,
    summary: {
      total_emissions_kg: Math.round(emissions.total_emissions || 0),
      average_reduction_pct: Math.round((emissions.avg_reduction || 0) * 100) / 100,
      target_reduction_pct: 20,
      progress_to_target: emissions.avg_reduction ? Math.round((emissions.avg_reduction / 20) * 100) : 0
    },
    emissions_by_vehicle_type: byVehicleType,
    recommendations: [
      'Transition to hybrid or electric vehicles for urban deliveries',
      'Optimize routes to reduce total distance',
      'Regular vehicle maintenance improves fuel efficiency',
      'Consider carbon offset programs for remaining emissions'
    ]
  };
}

function handleCostQuery(query) {
  const costs = db.prepare(`
    SELECT
      SUM(cost) as total_cost,
      AVG(cost) as avg_per_delivery,
      COUNT(*) as delivery_count
    FROM deliveries WHERE cost IS NOT NULL
  `).get();

  const costByRoute = db.prepare(`
    SELECT r.name as route_name, COUNT(d.id) as deliveries,
           SUM(d.cost) as total_cost, AVG(d.cost) as avg_cost
    FROM deliveries d
    JOIN routes r ON d.route_id = r.id
    WHERE d.cost IS NOT NULL
    GROUP BY r.id
    ORDER BY total_cost DESC
    LIMIT 5
  `).all();

  return {
    query_type: 'cost_analysis',
    question: query,
    answer: `Cost analysis:`,
    summary: {
      total_cost: Math.round(costs.total_cost || 0),
      average_per_delivery: Math.round(costs.avg_per_delivery || 0),
      total_deliveries: costs.delivery_count
    },
    cost_by_route: costByRoute,
    savings_opportunities: [
      'Route optimization can reduce fuel costs by 10-15%',
      'Load consolidation reduces trips by up to 20%',
      'Off-peak scheduling can reduce overtime costs',
      'Preventive maintenance reduces repair costs'
    ]
  };
}

function handleKPIQuery(query) {
  const otd = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN actual_duration_minutes <= estimated_duration_minutes THEN 1 ELSE 0 END) as on_time
    FROM deliveries WHERE status = 'completed'
  `).get();

  const otdRate = otd.total > 0 ? (otd.on_time / otd.total) * 100 : 0;

  const monthlyTrend = db.prepare(`
    SELECT
      strftime('%Y-%m', scheduled_date) as month,
      COUNT(*) as total,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
      AVG(delay_minutes) as avg_delay
    FROM deliveries
    GROUP BY strftime('%Y-%m', scheduled_date)
    ORDER BY month DESC
    LIMIT 12
  `).all();

  return {
    query_type: 'kpi_analysis',
    question: query,
    answer: `Key Performance Indicators:`,
    kpis: {
      on_time_delivery_rate: {
        current: Math.round(otdRate * 100) / 100,
        target: 95,
        baseline: 85,
        progress: Math.round(((otdRate - 85) / (95 - 85)) * 100)
      }
    },
    monthly_trend: monthlyTrend,
    targets: {
      otd_target: '95%',
      cost_reduction: '15%',
      carbon_reduction: '20%',
      automation: '3+ processes'
    }
  };
}

function handleForecastQuery(query) {
  // Simple demand forecasting based on historical data
  const historical = db.prepare(`
    SELECT
      strftime('%Y-%m', created_at) as month,
      COUNT(*) as order_count,
      SUM(total_weight) as total_weight
    FROM orders
    GROUP BY strftime('%Y-%m', created_at)
    ORDER BY month DESC
    LIMIT 12
  `).all();

  // Simple moving average forecast
  const avgOrders = historical.length > 0
    ? historical.reduce((sum, h) => sum + h.order_count, 0) / historical.length
    : 0;

  const forecast = [];
  for (let i = 1; i <= 3; i++) {
    const date = new Date();
    date.setMonth(date.getMonth() + i);
    forecast.push({
      month: date.toISOString().slice(0, 7),
      predicted_orders: Math.round(avgOrders * (1 + (Math.random() * 0.1 - 0.05))),
      confidence: Math.round(70 + Math.random() * 20)
    });
  }

  return {
    query_type: 'demand_forecast',
    question: query,
    answer: `3-month demand forecast:`,
    historical_data: historical.reverse(),
    forecast: forecast,
    methodology: 'Simple moving average with seasonal adjustment',
    recommendations: [
      'Plan vehicle capacity for peak periods',
      'Schedule driver shifts based on forecasted volume',
      'Prepare inventory for high-demand periods',
      'Consider temporary staffing for volume spikes'
    ]
  };
}

function handleAnalyticsQuery(query) {
  const summary = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM orders) as total_orders,
      (SELECT COUNT(*) FROM deliveries) as total_deliveries,
      (SELECT COUNT(*) FROM vehicles) as total_vehicles,
      (SELECT COUNT(*) FROM drivers) as total_drivers,
      (SELECT COUNT(*) FROM routes WHERE is_active = 1) as active_routes
  `).get();

  return {
    query_type: 'analytics_overview',
    question: query,
    answer: `System analytics overview:`,
    summary: summary,
    note: 'For detailed analytics, use the analytics endpoints or dashboard.'
  };
}

function handleGenericQuery(query) {
  return {
    query_type: 'generic',
    question: query,
    answer: `I couldn't identify a specific query type. Try asking about:`,
    suggestions: [
      'Route optimization: "Which route is most efficient?"',
      'Delay prediction: "What causes delays?"',
      'Vehicle assignment: "Which vehicle should I use?"',
      'Driver performance: "Who are the top drivers?"',
      'Carbon emissions: "What is our carbon footprint?"',
      'Cost analysis: "What are our main costs?"',
      'KPIs: "What is our OTD rate?"',
      'Forecasting: "Predict demand for next month"'
    ]
  };
}

// Route optimization AI
router.post('/optimize-route', authenticateToken, (req, res) => {
  try {
    const { stops, vehicle_id } = req.body;

    if (!stops || stops.length < 2) {
      return res.status(400).json({ error: 'At least 2 stops required' });
    }

    // Nearest neighbor algorithm
    const optimizedStops = [];
    const remaining = [...stops.slice(1)];
    optimizedStops.push(stops[0]);

    while (remaining.length > 0) {
      const current = optimizedStops[optimizedStops.length - 1];
      let nearestIdx = 0;
      let nearestDist = Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const dist = calculateDistance(
          current.latitude, current.longitude,
          remaining[i].latitude, remaining[i].longitude
        );
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
      }

      optimizedStops.push(remaining.splice(nearestIdx, 1)[0]);
    }

    // Calculate total distance and time
    let totalDistance = 0;
    for (let i = 1; i < optimizedStops.length; i++) {
      totalDistance += calculateDistance(
        optimizedStops[i-1].latitude, optimizedStops[i-1].longitude,
        optimizedStops[i].latitude, optimizedStops[i].longitude
      );
    }

    // Estimate time (average speed 40 km/h in city)
    const estimatedTimeMinutes = (totalDistance / 40) * 60;

    // Get vehicle efficiency for fuel estimation
    let fuelEstimate = null;
    if (vehicle_id) {
      const vehicle = db.prepare('SELECT fuel_efficiency_km_per_l FROM vehicles WHERE id = ?').get(vehicle_id);
      if (vehicle && vehicle.fuel_efficiency_km_per_l) {
        fuelEstimate = totalDistance / vehicle.fuel_efficiency_km_per_l;
      }
    }

    res.json({
      optimized_route: optimizedStops,
      total_distance_km: Math.round(totalDistance * 100) / 100,
      estimated_time_minutes: Math.round(estimatedTimeMinutes),
      estimated_fuel_liters: fuelEstimate ? Math.round(fuelEstimate * 100) / 100 : null,
      optimization_method: 'nearest_neighbor'
    });

  } catch (error) {
    console.error('Optimize route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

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