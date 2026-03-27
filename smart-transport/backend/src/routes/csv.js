const express = require('express');
const router = express.Router();
const multer = require('multer');
const csv = require('csv-parser');
const { db } = require('../config/database');
const { authenticateToken, requirePermission } = require('../middleware/auth');
const { validateCSV, getSchemaInfo, VALIDATION_RULES } = require('../utils/csvValidator');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Configure multer for file upload
const upload = multer({
  dest: 'uploads/csv/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads/csv');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Schema mapping for different CSV types
const SCHEMA_MAPPINGS = VALIDATION_RULES;

// Parse CSV file to array
function parseCSVFile(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    let headers = null;

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('headers', (hdrs) => {
        headers = hdrs.map(h => h.toLowerCase().trim().replace(/\s+/g, '_'));
      })
      .on('data', (row) => {
        // Normalize row keys
        const normalizedRow = {};
        Object.keys(row).forEach((key, index) => {
          const normalizedKey = headers[index];
          const value = row[key]?.trim();
          normalizedRow[normalizedKey] = value === '' ? null : value;
        });
        results.push(normalizedRow);
      })
      .on('end', () => resolve({ headers, rows: results }))
      .on('error', reject);
  });
}

// Upload and preview CSV
router.post('/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { type } = req.body;

    if (!SCHEMA_MAPPINGS[type]) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        error: 'Invalid CSV type',
        valid_types: Object.keys(SCHEMA_MAPPINGS)
      });
    }

    // Parse CSV
    const { headers, rows } = await parseCSVFile(req.file.path);

    // Validate
    const validationResult = await validateCSV(rows, type);

    // Get schema info for frontend
    const schemaInfo = getSchemaInfo(type);

    res.json({
      file_id: req.file.filename,
      original_filename: req.file.originalname,
      type,
      total_rows: rows.length,
      preview: rows.slice(0, 10),
      headers,
      validation: {
        valid: validationResult.valid,
        valid_rows: validationResult.validatedRows.length,
        invalid_rows: validationResult.statistics.invalidRows,
        errors: validationResult.errors.slice(0, 20), // First 20 errors
        statistics: validationResult.statistics
      },
      schema: schemaInfo,
      ready_for_import: validationResult.validatedRows.length > 0
    });

  } catch (error) {
    console.error('Upload error:', error);
    if (req.file?.path) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Import validated CSV to database
router.post('/import', authenticateToken, requirePermission('create_orders'), async (req, res) => {
  try {
    const { file_id, type, skip_invalid = false } = req.body;

    if (!SCHEMA_MAPPINGS[type]) {
      return res.status(400).json({ error: 'Invalid CSV type' });
    }

    const mapping = SCHEMA_MAPPINGS[type];
    const filePath = path.join(uploadDir, file_id);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found. Please upload again.' });
    }

    // Parse CSV
    const { rows } = await parseCSVFile(filePath);

    // Validate
    const validationResult = await validateCSV(rows, type);

    if (!validationResult.valid && !skip_invalid) {
      return res.status(400).json({
        error: 'Validation failed',
        errors: validationResult.errors,
        statistics: validationResult.statistics
      });
    }

    // Begin transaction
    const transaction = db.transaction((validatedRows) => {
      let imported = 0;
      let skipped = 0;
      const errors = [];

      for (const row of validatedRows) {
        try {
          // Filter to only valid columns
          const validColumns = mapping.columns.filter(col => col in row);
          const values = validColumns.map(col => row[col]);

          const placeholders = validColumns.map(() => '?').join(', ');
          const sql = `INSERT INTO ${mapping.table} (${validColumns.join(', ')}) VALUES (${placeholders})`;

          db.prepare(sql).run(...values);
          imported++;
        } catch (error) {
          if (error.code === 'SQLITE_CONSTRAINT_UNIQUE' || error.message.includes('UNIQUE constraint failed')) {
            errors.push(`Duplicate entry skipped`);
            skipped++;
          } else if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            errors.push(`Foreign key constraint failed`);
            skipped++;
          } else {
            errors.push(error.message);
            skipped++;
          }
        }
      }

      return { imported, skipped, errors };
    });

    const result = transaction(validationResult.validatedRows);

    // Clean up file
    fs.unlinkSync(filePath);

    // Create audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, new_values)
      VALUES (?, 'CSV_IMPORT', ?, ?)
    `).run(req.user.id, type, JSON.stringify({
      file_id,
      imported: result.imported,
      skipped: result.skipped,
      errors: result.errors
    }));

    res.json({
      message: 'Import completed',
      imported: result.imported,
      skipped: result.skipped,
      errors: result.errors.length > 0 ? result.errors.slice(0, 10) : undefined,
      total_rows: rows.length,
      valid_rows: validationResult.validatedRows.length
    });

  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Get supported CSV types with schema info
router.get('/types', authenticateToken, (req, res) => {
  const types = Object.keys(SCHEMA_MAPPINGS).map(type => {
    const schema = getSchemaInfo(type);
    return {
      type,
      table: schema.table,
      columns: schema.columns,
      required_fields: schema.columns.filter(c => c.required).map(c => c.name),
      unique_fields: schema.columns.filter(c => c.unique).map(c => c.name)
    };
  });

  res.json({ supported_types: types });
});

// Get detailed schema for a type
router.get('/schema/:type', authenticateToken, (req, res) => {
  const schema = getSchemaInfo(req.params.type);

  if (!schema) {
    return res.status(404).json({ error: 'Unknown type' });
  }

  res.json(schema);
});

// Export data as CSV
router.get('/export', authenticateToken, (req, res) => {
  try {
    const { type, date_from, date_to, format = 'download' } = req.query;

    if (!SCHEMA_MAPPINGS[type]) {
      return res.status(400).json({ error: 'Invalid type' });
    }

    const table = SCHEMA_MAPPINGS[type].table;
    let query = `SELECT * FROM ${table}`;
    const params = [];

    if (date_from && date_to) {
      query += ' WHERE created_at BETWEEN ? AND ?';
      params.push(date_from, date_to);
    } else if (date_from) {
      query += ' WHERE created_at >= ?';
      params.push(date_from);
    }

    query += ' ORDER BY id DESC LIMIT 10000';

    const data = db.prepare(query).all(...params);

    if (data.length === 0) {
      return res.json({ message: 'No data to export', data: [], count: 0 });
    }

    // Convert to CSV
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];

    data.forEach(row => {
      const values = headers.map(h => {
        let val = row[h];
        if (val === null || val === undefined) val = '';
        if (typeof val === 'string') {
          // Escape quotes and wrap in quotes if contains comma
          val = val.replace(/"/g, '""');
          if (val.includes(',') || val.includes('\n')) {
            val = `"${val}"`;
          }
        }
        return val;
      });
      csvRows.push(values.join(','));
    });

    const csvContent = csvRows.join('\n');

    if (format === 'json') {
      res.json({
        headers,
        count: data.length,
        csv: csvContent
      });
    } else {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${type}_export_${new Date().toISOString().slice(0, 10)}.csv"`);
      res.send(csvContent);
    }

  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Get import history
router.get('/history', authenticateToken, (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const history = db.prepare(`
      SELECT id, user_id, action, entity_type as type, new_values as details, created_at
      FROM audit_logs
      WHERE action = 'CSV_IMPORT'
      ORDER BY created_at DESC
      LIMIT ?
    `).all(parseInt(limit));

    res.json({
      history: history.map(h => ({
        id: h.id,
        type: h.type,
        details: JSON.parse(h.details),
        created_at: h.created_at
      }))
    });
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Download CSV template
router.get('/template/:type', authenticateToken, (req, res) => {
  try {
    const type = req.params.type;
    const schema = getSchemaInfo(type);

    if (!schema) {
      return res.status(404).json({ error: 'Unknown type' });
    }

    // Generate sample data based on schema
    const sampleData = {
      orders: {
        order_number: 'ORD-20260327-0001',
        customer_id: 1,
        origin_dc_id: 1,
        destination_address: '123 Customer Street',
        destination_city: 'Bangkok',
        destination_latitude: 13.7563,
        destination_longitude: 100.5018,
        order_type: 'standard',
        priority: 1,
        total_weight: 100.5,
        total_volume: 2.5,
        total_items: 5,
        requested_delivery_date: '2026-04-01',
        special_instructions: 'Handle with care'
      },
      vehicles: {
        vehicle_code: 'VH-001',
        plate_number: 'กข 1234',
        vehicle_type: 'truck',
        brand: 'Hino',
        model: '500',
        year: 2024,
        capacity_volume: 50.0,
        capacity_weight: 5000.0,
        fuel_type: 'diesel',
        fuel_efficiency_km_per_l: 8.5,
        current_dc_id: 1,
        status: 'available'
      },
      drivers: {
        employee_id: 'EMP001',
        first_name: 'Somchai',
        last_name: 'Rakdee',
        phone: '081-234-5678',
        email: 'somchai@example.com',
        license_number: 'DL-12345',
        license_expiry: '2027-12-31',
        status: 'available',
        current_dc_id: 1
      },
      deliveries: {
        delivery_code: 'DEL-20260327-0001',
        order_id: 1,
        route_id: 1,
        vehicle_id: 1,
        driver_id: 1,
        scheduled_date: '2026-04-01',
        scheduled_time: '09:00',
        distance_km: 50.5,
        estimated_duration_minutes: 120,
        status: 'scheduled'
      },
      fuel_logs: {
        vehicle_id: 1,
        driver_id: 1,
        dc_id: 1,
        fuel_type: 'diesel',
        quantity_liters: 50.0,
        price_per_liter: 35.5,
        odometer_reading: 15000.0,
        filled_at: '2026-03-27 10:00:00'
      },
      gps_logs: {
        delivery_id: 1,
        vehicle_id: 1,
        latitude: 13.7563,
        longitude: 100.5018,
        speed_kmh: 45.5,
        heading: 90.0
      }
    };

    const sample = sampleData[type] || {};
    const columns = schema.columns.map(c => c.name);
    const headers = columns.join(',');
    const sampleRow = columns.map(col => {
      let val = sample[col];
      if (val === undefined) val = '';
      if (typeof val === 'string' && val.includes(',')) {
        val = `"${val}"`;
      }
      return val;
    }).join(',');

    const csvContent = `${headers}\n${sampleRow}`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${type}_template.csv"`);
    res.send(csvContent);
  } catch (error) {
    console.error('Template error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

module.exports = router;
