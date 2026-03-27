# CSV Import/Export Templates

This directory contains CSV template files for bulk data import into the Smart Transport System.

## Available Templates

| Template | Description | Required Fields |
|----------|-------------|-----------------|
| `orders_template.csv` | Customer orders | destination_address |
| `vehicles_template.csv` | Fleet vehicles | vehicle_code, plate_number, vehicle_type |
| `drivers_template.csv` | Driver records | employee_id, first_name, last_name |
| `deliveries_template.csv` | Delivery schedules | order_id, vehicle_id, driver_id, scheduled_date |
| `fuel_logs_template.csv` | Fuel consumption records | vehicle_id, quantity_liters |
| `gps_logs_template.csv` | GPS tracking points | delivery_id, vehicle_id, latitude, longitude |

## How to Use

### Method 1: Via Web Interface (Recommended)

1. **Download a template**: Go to CSV Import page → Download Templates section
2. **Fill in your data**: Use the template as a guide
3. **Upload**: Drag & drop or browse to upload your CSV
4. **Validate**: Review validation results
5. **Import**: Confirm to import validated data

### Method 2: Via API

```bash
# Upload a CSV file
curl -X POST http://localhost:3001/api/csv/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@your_file.csv" \
  -F "type=orders"

# Import after validation
curl -X POST http://localhost:3001/api/csv/import \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"file_id": "uploaded_file_id", "type": "orders"}'
```

## CSV Format Rules

### General Rules
- Use UTF-8 encoding
- First row must be headers
- Use commas as delimiters
- Wrap fields containing commas in double quotes
- Use `NULL` or empty string for missing values

### Field Types

| Type | Format | Example |
|------|--------|---------|
| string | Any text | "Bangkok" |
| integer | Whole numbers | 100 |
| float | Decimal numbers | 150.5 |
| date | YYYY-MM-DD | 2026-04-01 |
| time | HH:MM | 09:00 |
| datetime | YYYY-MM-DD HH:MM:SS | 2026-03-27 10:00:00 |
| enum | Predefined values | standard, express, same_day |

### Enum Values

**order_type**: `standard`, `express`, `same_day`

**vehicle_type**: `truck`, `van`, `motorcycle`, `container`

**fuel_type**: `diesel`, `petrol`, `electric`, `hybrid`

**status (vehicle)**: `available`, `in_use`, `maintenance`, `inactive`

**status (driver)**: `available`, `driving`, `off_duty`, `inactive`

**status (delivery)**: `scheduled`, `loading`, `in_progress`, `completed`, `failed`, `returned`

**status (order)**: `pending`, `validated`, `grouped`, `dispatched`, `in_transit`, `delivered`, `cancelled`, `returned`

## Validation Rules

The system validates:

1. **Required fields**: Must not be empty
2. **Type checking**: Numbers must be numeric, dates must be valid
3. **Unique constraints**: Duplicate values in unique columns rejected
4. **Foreign keys**: Referenced IDs must exist in database
5. **Range validation**: Values must be within min/max bounds
6. **Pattern matching**: Some fields require specific formats (e.g., employee_id)

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "Missing required field" | Required column is empty | Fill in the required value |
| "Invalid integer" | Non-numeric value in number field | Use only digits |
| "Foreign key violation" | Referenced ID doesn't exist | Import referenced data first |
| "Duplicate entry" | Value already exists in unique column | Use unique values |
| "Invalid enum value" | Value not in allowed list | Use one of the allowed values |

## Sample Data

Each template includes sample data demonstrating correct formatting. You can:
- Use samples as-is for testing
- Modify samples for your needs
- Clear samples and start fresh

## Export Data

You can also export existing data:

```bash
# Export all orders
curl -X GET "http://localhost:3001/api/csv/export?type=orders" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o orders_export.csv
```

## Import Order

When importing related data, follow this order:

1. **Distribution Centers** (if custom DCs needed)
2. **Customers** (if custom customers needed)
3. **Vehicles**
4. **Drivers**
5. **Orders**
6. **Routes** (if custom routes needed)
7. **Deliveries**
8. **Fuel Logs**
9. **GPS Logs**

## Troubleshooting

### Import fails with "File not found"
- Re-upload the file; uploads expire after validation

### Validation shows many errors
- Check column headers match exactly
- Verify date formats (YYYY-MM-DD)
- Ensure enum values are spelled correctly

### Foreign key errors
- Import parent records first (e.g., vehicles before deliveries)
- Check ID values match existing records
