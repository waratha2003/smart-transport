/**
 * CSV Validation Engine
 * Comprehensive validation for CSV imports
 */

const { db } = require('../config/database');

// Validation rules by entity type
const VALIDATION_RULES = {
  orders: {
    table: 'orders',
    columns: {
      order_number: { type: 'string', unique: true },
      customer_id: { type: 'integer', foreignKey: { table: 'customers', column: 'id' } },
      origin_dc_id: { type: 'integer', foreignKey: { table: 'distribution_centers', column: 'id' }, required: true },
      destination_address: { type: 'string', required: true },
      destination_city: { type: 'string' },
      destination_latitude: { type: 'float', min: -90, max: 90 },
      destination_longitude: { type: 'float', min: -180, max: 180 },
      order_type: { type: 'enum', values: ['standard', 'express', 'same_day'], default: 'standard' },
      priority: { type: 'integer', min: 1, max: 5, default: 1 },
      total_weight: { type: 'float', min: 0 },
      total_volume: { type: 'float', min: 0 },
      total_items: { type: 'integer', min: 1 },
      requested_delivery_date: { type: 'date' },
      special_instructions: { type: 'string' }
    }
  },
  vehicles: {
    table: 'vehicles',
    columns: {
      vehicle_code: { type: 'string', unique: true, required: true, pattern: /^[A-Z0-9-]+$/ },
      plate_number: { type: 'string', unique: true, required: true },
      vehicle_type: { type: 'enum', values: ['truck', 'van', 'motorcycle', 'container'], required: true },
      brand: { type: 'string' },
      model: { type: 'string' },
      year: { type: 'integer', min: 1990, max: new Date().getFullYear() + 1 },
      capacity_volume: { type: 'float', min: 0 },
      capacity_weight: { type: 'float', min: 0 },
      fuel_type: { type: 'enum', values: ['diesel', 'petrol', 'electric', 'hybrid'] },
      fuel_efficiency_km_per_l: { type: 'float', min: 0, max: 50 },
      current_dc_id: { type: 'integer', foreignKey: { table: 'distribution_centers', column: 'id' } },
      status: { type: 'enum', values: ['available', 'in_use', 'maintenance', 'inactive'], default: 'available' }
    }
  },
  drivers: {
    table: 'drivers',
    columns: {
      employee_id: { type: 'string', unique: true, required: true, pattern: /^EMP[0-9]+$/i },
      first_name: { type: 'string', required: true, maxLength: 50 },
      last_name: { type: 'string', required: true, maxLength: 50 },
      phone: { type: 'string', pattern: /^[0-9+\-\s()]+$/ },
      email: { type: 'string', format: 'email' },
      license_number: { type: 'string' },
      license_expiry: { type: 'date' },
      status: { type: 'enum', values: ['available', 'driving', 'off_duty', 'inactive'], default: 'available' },
      current_dc_id: { type: 'integer', foreignKey: { table: 'distribution_centers', column: 'id' } }
    }
  },
  deliveries: {
    table: 'deliveries',
    columns: {
      delivery_code: { type: 'string', unique: true },
      order_id: { type: 'integer', foreignKey: { table: 'orders', column: 'id' }, required: true },
      route_id: { type: 'integer', foreignKey: { table: 'routes', column: 'id' } },
      vehicle_id: { type: 'integer', foreignKey: { table: 'vehicles', column: 'id' }, required: true },
      driver_id: { type: 'integer', foreignKey: { table: 'drivers', column: 'id' }, required: true },
      scheduled_date: { type: 'date', required: true },
      scheduled_time: { type: 'time' },
      distance_km: { type: 'float', min: 0 },
      estimated_duration_minutes: { type: 'integer', min: 1 },
      status: { type: 'enum', values: ['scheduled', 'loading', 'in_progress', 'completed', 'failed', 'returned'], default: 'scheduled' }
    }
  },
  fuel_logs: {
    table: 'fuel_logs',
    columns: {
      vehicle_id: { type: 'integer', foreignKey: { table: 'vehicles', column: 'id' }, required: true },
      driver_id: { type: 'integer', foreignKey: { table: 'drivers', column: 'id' } },
      dc_id: { type: 'integer', foreignKey: { table: 'distribution_centers', column: 'id' } },
      fuel_type: { type: 'enum', values: ['diesel', 'petrol', 'electric', 'hybrid'] },
      quantity_liters: { type: 'float', min: 0, required: true },
      price_per_liter: { type: 'float', min: 0 },
      odometer_reading: { type: 'float', min: 0 },
      filled_at: { type: 'datetime', default: 'CURRENT_TIMESTAMP' }
    }
  },
  gps_logs: {
    table: 'gps_logs',
    columns: {
      delivery_id: { type: 'integer', foreignKey: { table: 'deliveries', column: 'id' }, required: true },
      vehicle_id: { type: 'integer', foreignKey: { table: 'vehicles', column: 'id' }, required: true },
      latitude: { type: 'float', min: -90, max: 90, required: true },
      longitude: { type: 'float', min: -180, max: 180, required: true },
      speed_kmh: { type: 'float', min: 0, max: 200 },
      heading: { type: 'float', min: 0, max: 360 },
      timestamp: { type: 'datetime', default: 'CURRENT_TIMESTAMP' }
    }
  }
};

/**
 * Validate a single value against its schema
 */
function validateValue(value, schema, columnName) {
  const errors = [];

  // Handle null/undefined
  if (value === null || value === undefined || value === '') {
    if (schema.required) {
      errors.push(`Required field is missing`);
    }
    return { valid: errors.length === 0, errors, value: schema.default || null };
  }

  let parsedValue = value;

  // Type validation
  switch (schema.type) {
    case 'integer':
      const intVal = parseInt(value, 10);
      if (isNaN(intVal)) {
        errors.push(`Must be an integer, got "${value}"`);
      } else if (schema.min !== undefined && intVal < schema.min) {
        errors.push(`Value ${intVal} is below minimum ${schema.min}`);
      } else if (schema.max !== undefined && intVal > schema.max) {
        errors.push(`Value ${intVal} is above maximum ${schema.max}`);
      } else {
        parsedValue = intVal;
      }
      break;

    case 'float':
      const floatVal = parseFloat(value);
      if (isNaN(floatVal)) {
        errors.push(`Must be a number, got "${value}"`);
      } else if (schema.min !== undefined && floatVal < schema.min) {
        errors.push(`Value ${floatVal} is below minimum ${schema.min}`);
      } else if (schema.max !== undefined && floatVal > schema.max) {
        errors.push(`Value ${floatVal} is above maximum ${schema.max}`);
      } else {
        parsedValue = floatVal;
      }
      break;

    case 'string':
      if (typeof value !== 'string') {
        parsedValue = String(value);
      }
      if (schema.maxLength && parsedValue.length > schema.maxLength) {
        errors.push(`String exceeds maximum length of ${schema.maxLength}`);
      }
      if (schema.pattern && !schema.pattern.test(parsedValue)) {
        errors.push(`Value "${parsedValue}" does not match required pattern`);
      }
      break;

    case 'enum':
      if (!schema.values.includes(value)) {
        errors.push(`Value "${value}" is not one of: ${schema.values.join(', ')}`);
      }
      break;

    case 'date':
      const dateVal = new Date(value);
      if (isNaN(dateVal.getTime())) {
        errors.push(`Invalid date format: "${value}"`);
      } else {
        parsedValue = value.slice(0, 10); // YYYY-MM-DD
      }
      break;

    case 'time':
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;
      if (!timeRegex.test(value)) {
        errors.push(`Invalid time format: "${value}" (expected HH:MM)`);
      }
      break;

    case 'datetime':
      const datetimeVal = new Date(value);
      if (isNaN(datetimeVal.getTime())) {
        errors.push(`Invalid datetime format: "${value}"`);
      }
      break;
  }

  // Email format validation
  if (schema.format === 'email') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      errors.push(`Invalid email format: "${value}"`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    value: parsedValue
  };
}

/**
 * Validate foreign key references
 */
async function validateForeignKey(value, foreignKey, existingCache = {}) {
  if (value === null || value === undefined || value === '') {
    return { valid: true, value };
  }

  const key = `${foreignKey.table}.${foreignKey.column}`;

  // Check cache first
  if (!existingCache[key]) {
    const results = db.prepare(`SELECT ${foreignKey.column} FROM ${foreignKey.table}`).all();
    existingCache[key] = new Set(results.map(r => r[foreignKey.column]));
  }

  const exists = existingCache[key].has(Number(value));

  if (!exists) {
    return {
      valid: false,
      errors: [`Foreign key violation: ${value} not found in ${foreignKey.table}.${foreignKey.column}`],
      value
    };
  }

  return { valid: true, errors: [], value: Number(value) };
}

/**
 * Check for duplicates in a batch
 */
function checkDuplicates(rows, uniqueColumns) {
  const duplicates = [];
  const seen = new Map();

  for (const col of uniqueColumns) {
    seen.set(col, new Map());
  }

  rows.forEach((row, index) => {
    for (const col of uniqueColumns) {
      const value = row[col];
      if (value !== null && value !== undefined && value !== '') {
        const colSeen = seen.get(col);
        if (colSeen.has(value)) {
          duplicates.push({
            row: index + 1,
            column: col,
            value,
            firstSeenAtRow: colSeen.get(value) + 1
          });
        } else {
          colSeen.set(value, index);
        }
      }
    }
  });

  return duplicates;
}

/**
 * Main validation function
 */
async function validateCSV(rows, type) {
  const rules = VALIDATION_RULES[type];

  if (!rules) {
    return {
      valid: false,
      errors: [`Unknown CSV type: ${type}`],
      validatedRows: [],
      statistics: {}
    };
  }

  const errors = [];
  const validatedRows = [];
  const statistics = {
    totalRows: rows.length,
    validRows: 0,
    invalidRows: 0,
    columnErrors: {},
    typeErrors: 0,
    requiredErrors: 0,
    foreignKeyErrors: 0,
    duplicateErrors: 0
  };

  // Cache for foreign key lookups
  const fkCache = {};

  // Check for duplicates first
  const uniqueCols = Object.entries(rules.columns)
    .filter(([_, schema]) => schema.unique)
    .map(([col, _]) => col);

  const duplicates = checkDuplicates(rows, uniqueCols);
  if (duplicates.length > 0) {
    statistics.duplicateErrors = duplicates.length;
    duplicates.forEach(dup => {
      errors.push(`Row ${dup.row}: Duplicate value "${dup.value}" in column "${dup.column}" (first seen in row ${dup.firstSeenAtRow})`);
    });
  }

  // Validate each row
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowErrors = [];
    const validatedRow = {};

    // Validate each column
    for (const [columnName, schema] of Object.entries(rules.columns)) {
      const rawValue = row[columnName] || row[columnName.toLowerCase()] || row[columnName.toUpperCase()] || null;

      // Type validation
      const typeResult = validateValue(rawValue, schema, columnName);

      if (!typeResult.valid) {
        typeResult.errors.forEach(err => {
          rowErrors.push(`${columnName}: ${err}`);

          // Categorize error
          if (err.includes('Required')) {
            statistics.requiredErrors++;
          } else if (err.includes('integer') || err.includes('number') || err.includes('date') || err.includes('format')) {
            statistics.typeErrors++;
          }
        });

        // Track column error frequency
        if (!statistics.columnErrors[columnName]) {
          statistics.columnErrors[columnName] = 0;
        }
        statistics.columnErrors[columnName]++;
      }

      validatedRow[columnName] = typeResult.value;

      // Foreign key validation (only if value passed type validation)
      if (typeResult.valid && schema.foreignKey && typeResult.value !== null) {
        const fkResult = await validateForeignKey(typeResult.value, schema.foreignKey, fkCache);

        if (!fkResult.valid) {
          rowErrors.push(`${columnName}: ${fkResult.errors[0]}`);
          statistics.foreignKeyErrors++;
          validatedRow[columnName] = null; // Invalidate this field
        } else {
          validatedRow[columnName] = fkResult.value;
        }
      }
    }

    if (rowErrors.length === 0) {
      statistics.validRows++;
      validatedRows.push(validatedRow);
    } else {
      statistics.invalidRows++;
      errors.push(`Row ${i + 1}: ${rowErrors.join('; ')}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors: errors.slice(0, 100), // Limit error messages
    validatedRows,
    statistics
  };
}

/**
 * Get schema info for a CSV type
 */
function getSchemaInfo(type) {
  const rules = VALIDATION_RULES[type];

  if (!rules) {
    return null;
  }

  return {
    type,
    table: rules.table,
    columns: Object.entries(rules.columns).map(([name, schema]) => ({
      name,
      type: schema.type,
      required: schema.required || false,
      unique: schema.unique || false,
      hasForeignKey: !!schema.foreignKey,
      foreignKeyTable: schema.foreignKey?.table,
      enumValues: schema.values,
      min: schema.min,
      max: schema.max,
      pattern: schema.pattern?.toString(),
      default: schema.default
    }))
  };
}

module.exports = {
  VALIDATION_RULES,
  validateCSV,
  getSchemaInfo,
  validateValue
};
