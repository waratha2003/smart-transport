const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Emission factors (kg CO2 per liter)
const EMISSION_FACTORS = {
  diesel: 2.68,
  petrol: 2.31,
  hybrid: 1.45,
  electric: 0.05
};

// Get carbon emissions summary
router.get('/summary', authenticateToken, (req, res) => {
  try {
    const { date_from, date_to, dc_id } = req.query;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (date_from && date_to) {
      whereClause += ' AND date BETWEEN ? AND ?';
      params.push(date_from, date_to);
    } else if (date_from) {
      whereClause += ' AND date >= ?';
      params.push(date_from);
    }

    if (dc_id) {
      whereClause += ' AND v.current_dc_id = ?';
      params.push(dc_id);
    }

    const summary = db.prepare(`
      SELECT
        COUNT(*) as total_records,
        SUM(ce.distance_km) as total_distance_km,
        SUM(ce.fuel_consumed_liters) as total_fuel_liters,
        SUM(ce.co2_emissions_kg) as total_co2_kg,
        AVG(ce.reduction_percentage) as avg_reduction_pct,
        v.fuel_type,
        COUNT(DISTINCT ce.vehicle_id) as vehicle_count
      FROM carbon_emissions ce
      LEFT JOIN vehicles v ON ce.vehicle_id = v.id
      ${whereClause}
      GROUP BY v.fuel_type
    `).all(...params);

    const totals = db.prepare(`
      SELECT
        SUM(co2_emissions_kg) as total_co2_kg,
        AVG(reduction_percentage) as avg_reduction_pct
      FROM carbon_emissions ce
      ${whereClause.replace('v.current_dc_id', 'ce.vehicle_id IN (SELECT id FROM vehicles WHERE current_dc_id = ?')}
    `).get(...params);

    // Calculate target vs actual
    const targetReduction = 20; // 20% reduction target
    const currentReduction = totals.avg_reduction_pct || 0;
    const progressToTarget = (currentReduction / targetReduction) * 100;

    res.json({
      summary_by_fuel_type: summary,
      totals: {
        total_co2_emissions_kg: Math.round(totals.total_co2_kg) || 0,
        avg_reduction_percentage: Math.round(totals.avg_reduction_pct * 100) / 100 || 0,
        progress_to_target_pct: Math.round(progressToTarget * 100) / 100
      },
      targets: {
        co2_reduction_target_pct: targetReduction,
        current_reduction_pct: Math.round(currentReduction * 100) / 100
      }
    });
  } catch (error) {
    console.error('Carbon summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Calculate carbon emission for a trip
router.post('/calculate', authenticateToken, (req, res) => {
  try {
    const { vehicle_id, distance_km, fuel_consumed_liters } = req.body;

    // Get vehicle info
    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    const fuelType = vehicle.fuel_type || 'diesel';
    const emissionFactor = EMISSION_FACTORS[fuelType] || EMISSION_FACTORS.diesel;

    // Calculate emissions
    let co2Emissions;
    if (fuel_consumed_liters) {
      co2Emissions = fuel_consumed_liters * emissionFactor;
    } else {
      // Estimate fuel consumption from distance and efficiency
      const estimatedFuel = distance_km / (vehicle.fuel_efficiency_km_per_l || 10);
      co2Emissions = estimatedFuel * emissionFactor;
    }

    // Calculate potential reduction (using optimized route)
    const optimizedReduction = 0.15; // Assume 15% reduction from optimization
    const optimizedEmissions = co2Emissions * (1 - optimizedReduction);

    res.json({
      vehicle_id,
      vehicle_type: vehicle.vehicle_type,
      fuel_type: fuelType,
      distance_km,
      fuel_consumed_liters: fuel_consumed_liters || (distance_km / (vehicle.fuel_efficiency_km_per_l || 10)),
      emission_factor: emissionFactor,
      emissions: {
        current_co2_kg: Math.round(co2Emissions * 100) / 100,
        optimized_co2_kg: Math.round(optimizedEmissions * 100) / 100,
        potential_reduction_kg: Math.round((co2Emissions - optimizedEmissions) * 100) / 100,
        potential_reduction_pct: Math.round(optimizedReduction * 100)
      }
    });
  } catch (error) {
    console.error('Calculate carbon error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Log carbon emission
router.post('/log', authenticateToken, (req, res) => {
  try {
    const { delivery_id, vehicle_id, date, distance_km, fuel_consumed_liters, optimized_route_id, notes } = req.body;

    // Get vehicle
    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    const fuelType = vehicle.fuel_type || 'diesel';
    const emissionFactor = EMISSION_FACTORS[fuelType] || EMISSION_FACTORS.diesel;
    const co2Emissions = (fuel_consumed_liters || (distance_km / (vehicle.fuel_efficiency_km_per_l || 10))) * emissionFactor;

    // Calculate reduction if using optimized route
    let reductionPercentage = 0;
    if (optimized_route_id) {
      reductionPercentage = 15; // 15% reduction for optimized routes
    }

    const result = db.prepare(`
      INSERT INTO carbon_emissions (
        delivery_id, vehicle_id, date, distance_km, fuel_consumed_liters,
        co2_emissions_kg, emission_factor, reduction_percentage, optimized_route_id, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      delivery_id, vehicle_id, date, distance_km, fuel_consumed_liters,
      co2Emissions, emissionFactor, reductionPercentage, optimized_route_id, notes
    );

    res.status(201).json({
      message: 'Carbon emission logged successfully',
      emission_id: result.lastInsertRowid,
      co2_emissions_kg: Math.round(co2Emissions * 100) / 100
    });
  } catch (error) {
    console.error('Log carbon error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get emissions by vehicle
router.get('/by-vehicle', authenticateToken, (req, res) => {
  try {
    const { date_from, date_to } = req.query;

    let dateFilter = '';
    const params = [];

    if (date_from && date_to) {
      dateFilter = ' AND ce.date BETWEEN ? AND ?';
      params.push(date_from, date_to);
    } else if (date_from) {
      dateFilter = ' AND ce.date >= ?';
      params.push(date_from);
    }

    const vehicleEmissions = db.prepare(`
      SELECT
        v.id, v.vehicle_code, v.plate_number, v.vehicle_type, v.fuel_type,
        COUNT(ce.id) as trip_count,
        SUM(ce.distance_km) as total_distance_km,
        SUM(ce.fuel_consumed_liters) as total_fuel_liters,
        SUM(ce.co2_emissions_kg) as total_co2_kg,
        AVG(ce.reduction_percentage) as avg_reduction_pct,
        v.fuel_efficiency_km_per_l
      FROM vehicles v
      LEFT JOIN carbon_emissions ce ON v.id = ce.vehicle_id ${dateFilter}
      GROUP BY v.id
      ORDER BY total_co2_kg DESC
    `).all(...params);

    res.json(vehicleEmissions);
  } catch (error) {
    console.error('Emissions by vehicle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get emissions by distribution center
router.get('/by-dc', authenticateToken, (req, res) => {
  try {
    const { date_from, date_to } = req.query;

    let dateFilter = '';
    const params = [];

    if (date_from && date_to) {
      dateFilter = ' AND ce.date BETWEEN ? AND ?';
      params.push(date_from, date_to);
    } else if (date_from) {
      dateFilter = ' AND ce.date >= ?';
      params.push(date_from);
    }

    const dcEmissions = db.prepare(`
      SELECT
        dc.id, dc.name, dc.code, dc.city,
        COUNT(ce.id) as trip_count,
        SUM(ce.distance_km) as total_distance_km,
        SUM(ce.co2_emissions_kg) as total_co2_kg,
        AVG(ce.reduction_percentage) as avg_reduction_pct
      FROM distribution_centers dc
      LEFT JOIN vehicles v ON dc.id = v.current_dc_id
      LEFT JOIN carbon_emissions ce ON v.id = ce.vehicle_id ${dateFilter}
      GROUP BY dc.id
      ORDER BY total_co2_kg DESC
    `).all(...params);

    res.json(dcEmissions);
  } catch (error) {
    console.error('Emissions by DC error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Calculate ROI for carbon reduction initiatives
router.get('/roi', authenticateToken, (req, res) => {
  try {
    const { period = 'month' } = req.query;

    // Calculate date range
    const today = new Date();
    let dateFrom;
    switch (period) {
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

    // Get fuel costs
    const fuelData = db.prepare(`
      SELECT SUM(fuel_consumed_liters) as total_fuel
      FROM deliveries
      WHERE scheduled_date >= ? AND fuel_consumed_liters IS NOT NULL
    `).get(dateFrom);

    const avgFuelPrice = 45; // THB per liter (approximate)
    const totalFuelCost = (fuelData.total_fuel || 0) * avgFuelPrice;

    // Get emission data
    const emissionData = db.prepare(`
      SELECT SUM(co2_emissions_kg) as total_emissions, AVG(reduction_percentage) as avg_reduction
      FROM carbon_emissions
      WHERE date >= ?
    `).get(dateFrom);

    const totalEmissions = emissionData.total_emissions || 0;
    const avgReduction = emissionData.avg_reduction || 0;

    // Calculate potential savings
    const fuelSavedLiters = fuelData.total_fuel * (avgReduction / 100) || 0;
    const fuelSavedCost = fuelSavedLiters * avgFuelPrice;
    const co2Saved = totalEmissions * (avgReduction / 100) || 0;

    // Carbon credit value (approximate EU ETS price)
    const carbonCreditPrice = 80; // EUR per ton CO2
    const carbonCreditValue = (co2Saved / 1000) * carbonCreditPrice;

    // Implementation cost (approximate)
    const routeOptimizationCost = 50000; // THB one-time setup
    const monthlyOperationalCost = 5000; // THB per month

    const operationalCost = period === 'year' ? monthlyOperationalCost * 12 :
                           period === 'quarter' ? monthlyOperationalCost * 3 :
                           monthlyOperationalCost;

    const totalInvestment = routeOptimizationCost + operationalCost;
    const annualSavings = (fuelSavedCost + carbonCreditValue) * (period === 'year' ? 1 : period === 'quarter' ? 4 : 12);
    const paybackMonths = totalInvestment / (annualSavings / 12);

    res.json({
      period,
      current_metrics: {
        total_fuel_liters: Math.round(fuelData.total_fuel || 0),
        total_fuel_cost_thb: Math.round(totalFuelCost),
        total_co2_emissions_kg: Math.round(totalEmissions),
        avg_reduction_pct: Math.round(avgReduction * 100) / 100
      },
      potential_savings: {
        fuel_saved_liters: Math.round(fuelSavedLiters),
        fuel_saved_cost_thb: Math.round(fuelSavedCost),
        co2_saved_kg: Math.round(co2Saved),
        carbon_credit_value_eur: Math.round(carbonCreditValue)
      },
      investment: {
        setup_cost_thb: routeOptimizationCost,
        operational_cost_thb: operationalCost,
        total_investment_thb: totalInvestment
      },
      roi: {
        annual_savings_thb: Math.round(annualSavings),
        payback_months: Math.round(paybackMonths),
        annual_roi_pct: Math.round((annualSavings / totalInvestment) * 100)
      }
    });
  } catch (error) {
    console.error('Carbon ROI error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;