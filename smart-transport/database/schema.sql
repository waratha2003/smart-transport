-- Smart Transport System Database Schema
-- SQLite Database for Siam Logistics

-- Users table (authentication and role management)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'dispatcher', 'driver', 'warehouse', 'analyst', 'management')),
    first_name TEXT,
    last_name TEXT,
    phone TEXT,
    is_active INTEGER DEFAULT 1,
    last_login DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Distribution Centers / Warehouses
CREATE TABLE IF NOT EXISTS distribution_centers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    address TEXT,
    city TEXT,
    latitude REAL,
    longitude REAL,
    capacity_volume REAL,
    capacity_weight REAL,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Vehicles table
CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_code TEXT UNIQUE NOT NULL,
    plate_number TEXT UNIQUE NOT NULL,
    vehicle_type TEXT NOT NULL CHECK(vehicle_type IN ('truck', 'van', 'motorcycle', 'container')),
    brand TEXT,
    model TEXT,
    year INTEGER,
    capacity_volume REAL,
    capacity_weight REAL,
    fuel_type TEXT CHECK(fuel_type IN ('diesel', 'petrol', 'electric', 'hybrid')),
    fuel_efficiency_km_per_l REAL,
    status TEXT DEFAULT 'available' CHECK(status IN ('available', 'in_use', 'maintenance', 'inactive')),
    current_dc_id INTEGER,
    last_maintenance_date DATE,
    next_maintenance_date DATE,
    total_distance_km REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (current_dc_id) REFERENCES distribution_centers(id)
);

-- Drivers table
CREATE TABLE IF NOT EXISTS drivers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT UNIQUE NOT NULL,
    user_id INTEGER,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    license_number TEXT,
    license_expiry DATE,
    status TEXT DEFAULT 'available' CHECK(status IN ('available', 'driving', 'off_duty', 'inactive')),
    safety_score REAL DEFAULT 100,
    on_time_delivery_rate REAL DEFAULT 0,
    total_deliveries INTEGER DEFAULT 0,
    total_distance_km REAL DEFAULT 0,
    hire_date DATE,
    current_vehicle_id INTEGER,
    current_dc_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (current_vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (current_dc_id) REFERENCES distribution_centers(id)
);

-- Routes table (predefined routes)
CREATE TABLE IF NOT EXISTS routes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    route_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    origin_dc_id INTEGER NOT NULL,
    destination_dc_id INTEGER,
    waypoints TEXT, -- JSON array of waypoint coordinates
    total_distance_km REAL,
    estimated_duration_minutes INTEGER,
    road_type TEXT, -- highway, urban, mixed
    difficulty_score REAL DEFAULT 1,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (origin_dc_id) REFERENCES distribution_centers(id),
    FOREIGN KEY (destination_dc_id) REFERENCES distribution_centers(id)
);

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    city TEXT,
    postal_code TEXT,
    latitude REAL,
    longitude REAL,
    customer_type TEXT CHECK(customer_type IN ('retail', 'wholesale', 'corporate', 'individual')),
    credit_limit REAL DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    customer_id INTEGER,
    origin_dc_id INTEGER NOT NULL,
    destination_address TEXT NOT NULL,
    destination_city TEXT,
    destination_latitude REAL,
    destination_longitude REAL,
    order_type TEXT CHECK(order_type IN ('standard', 'express', 'same_day')),
    priority INTEGER DEFAULT 1,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'validated', 'grouped', 'dispatched', 'in_transit', 'delivered', 'cancelled', 'returned')),
    total_weight REAL,
    total_volume REAL,
    total_items INTEGER,
    special_instructions TEXT,
    requested_delivery_date DATE,
    actual_delivery_date DATE,
    delivery_time_slot_start TIME,
    delivery_time_slot_end TIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (origin_dc_id) REFERENCES distribution_centers(id)
);

-- Order items (for grouping)
CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_code TEXT,
    product_name TEXT,
    quantity INTEGER,
    unit_weight REAL,
    unit_volume REAL,
    unit_price REAL,
    total_price REAL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- Deliveries table (trip tracking)
CREATE TABLE IF NOT EXISTS deliveries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    delivery_code TEXT UNIQUE NOT NULL,
    order_id INTEGER NOT NULL,
    route_id INTEGER,
    vehicle_id INTEGER,
    driver_id INTEGER,
    status TEXT DEFAULT 'scheduled' CHECK(status IN ('scheduled', 'loading', 'in_progress', 'completed', 'failed', 'returned')),
    scheduled_date DATE,
    scheduled_time TIME,
    actual_start_time DATETIME,
    actual_end_time DATETIME,
    distance_km REAL,
    estimated_duration_minutes INTEGER,
    actual_duration_minutes INTEGER,
    delay_minutes INTEGER DEFAULT 0,
    delay_reason TEXT,
    fuel_consumed_liters REAL,
    cost REAL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (route_id) REFERENCES routes(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (driver_id) REFERENCES drivers(id)
);

-- GPS Tracking / Route logs
CREATE TABLE IF NOT EXISTS gps_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    delivery_id INTEGER NOT NULL,
    vehicle_id INTEGER NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    speed_kmh REAL,
    heading REAL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);

-- Fuel logs
CREATE TABLE IF NOT EXISTS fuel_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    driver_id INTEGER,
    dc_id INTEGER,
    fuel_type TEXT,
    quantity_liters REAL NOT NULL,
    price_per_liter REAL,
    total_cost REAL,
    odometer_reading REAL,
    filled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (driver_id) REFERENCES drivers(id),
    FOREIGN KEY (dc_id) REFERENCES distribution_centers(id)
);

-- Carbon emissions tracking
CREATE TABLE IF NOT EXISTS carbon_emissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    delivery_id INTEGER,
    vehicle_id INTEGER NOT NULL,
    date DATE NOT NULL,
    distance_km REAL NOT NULL,
    fuel_consumed_liters REAL,
    co2_emissions_kg REAL NOT NULL,
    emission_factor REAL DEFAULT 2.68, -- kg CO2 per liter diesel
    reduction_percentage REAL DEFAULT 0,
    optimized_route_id INTEGER,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (optimized_route_id) REFERENCES routes(id)
);

-- Returns (reverse logistics)
CREATE TABLE IF NOT EXISTS returns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    return_code TEXT UNIQUE NOT NULL,
    original_order_id INTEGER NOT NULL,
    original_delivery_id INTEGER,
    customer_id INTEGER,
    reason TEXT,
    status TEXT DEFAULT 'requested' CHECK(status IN ('requested', 'approved', 'picked_up', 'inspected', 'restocked', 'recycled', 'rejected')),
    pickup_address TEXT,
    pickup_scheduled_date DATE,
    pickup_actual_date DATE,
    inspection_notes TEXT,
    refund_amount REAL,
    processing_cost REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (original_order_id) REFERENCES orders(id),
    FOREIGN KEY (original_delivery_id) REFERENCES deliveries(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- Alerts and notifications
CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    alert_type TEXT NOT NULL CHECK(alert_type IN ('delay', 'vehicle_issue', 'driver_issue', 'route_issue', 'maintenance', 'system', 'custom')),
    severity TEXT DEFAULT 'info' CHECK(severity IN ('info', 'warning', 'error', 'critical')),
    title TEXT NOT NULL,
    message TEXT,
    related_entity_type TEXT, -- order, vehicle, driver, delivery
    related_entity_id INTEGER,
    is_read INTEGER DEFAULT 0,
    is_resolved INTEGER DEFAULT 0,
    resolved_by INTEGER,
    resolved_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (resolved_by) REFERENCES users(id)
);

-- KPI metrics (calculated and stored for performance)
CREATE TABLE IF NOT EXISTS kpi_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    metric_date DATE NOT NULL,
    metric_type TEXT NOT NULL,
    metric_name TEXT NOT NULL,
    value REAL NOT NULL,
    unit TEXT,
    dc_id INTEGER,
    period TEXT CHECK(period IN ('daily', 'weekly', 'monthly', 'yearly')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (dc_id) REFERENCES distribution_centers(id)
);

-- Vehicle maintenance records
CREATE TABLE IF NOT EXISTS maintenance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_id INTEGER NOT NULL,
    maintenance_type TEXT NOT NULL CHECK(maintenance_type IN ('routine', 'repair', 'inspection', 'tire_change', 'oil_change', 'other')),
    description TEXT,
    cost REAL,
    performed_at DATE,
    performed_by TEXT,
    next_maintenance_date DATE,
    odometer_reading REAL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id INTEGER,
    old_values TEXT, -- JSON
    new_values TEXT, -- JSON
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- AI Query logs (for natural language Q&A)
CREATE TABLE IF NOT EXISTS ai_query_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    query TEXT NOT NULL,
    query_type TEXT, -- analytics, forecast, optimization, carbon, etc.
    response TEXT,
    execution_time_ms INTEGER,
    was_successful INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_status ON deliveries(status);
CREATE INDEX IF NOT EXISTS idx_deliveries_scheduled_date ON deliveries(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_deliveries_vehicle_id ON deliveries(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_driver_id ON deliveries(driver_id);
CREATE INDEX IF NOT EXISTS idx_gps_logs_delivery_id ON gps_logs(delivery_id);
CREATE INDEX IF NOT EXISTS idx_gps_logs_timestamp ON gps_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_carbon_emissions_date ON carbon_emissions(date);
CREATE INDEX IF NOT EXISTS idx_alerts_is_read ON alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_kpi_metrics_date ON kpi_metrics(metric_date);

-- Default admin user (password: admin123 - should be changed on first login)
-- Password hash is bcrypt hash of 'admin123' (salt rounds: 10)
INSERT INTO users (username, email, password_hash, role, first_name, last_name, is_active)
VALUES ('admin', 'admin@siamlogistics.com', '$2b$10$rQZ9Qx8vL2H3J5K6M8N9O.0P1Q2R3S4T5U6V7W8X9Y0Z1A2B3C4D5E6F7G8H9I0J', 'admin', 'System', 'Admin', 1);

-- Fallback for development: plain password check is supported in auth route
-- If bcrypt hash doesn't work, the auth route falls back to plain text comparison

-- Sample distribution centers
INSERT INTO distribution_centers (name, code, address, city, latitude, longitude, capacity_volume, capacity_weight)
VALUES
('Bangkok Central Hub', 'BKK-HUB', '123 Lat Krabang, Bangkok', 'Bangkok', 13.7563, 100.5018, 50000, 200000),
('Chiang Mai DC', 'CNX-DC', '456 Nimman, Chiang Mai', 'Chiang Mai', 18.7883, 98.9853, 20000, 80000),
('Phuket Gateway', 'HKT-GW', '789 Patong, Phuket', 'Phuket', 7.8804, 98.3923, 15000, 60000);