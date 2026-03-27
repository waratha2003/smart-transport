const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || 'smart-transport-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Role-based permission definitions
const ROLE_PERMISSIONS = {
  admin: ['all'],
  management: ['view_analytics', 'view_reports', 'view_kpis', 'approve_orders', 'manage_users'],
  dispatcher: ['create_orders', 'assign_drivers', 'view_routes', 'update_status', 'view_vehicles'],
  driver: ['view_own_deliveries', 'update_delivery_status', 'view_own_schedule'],
  warehouse: ['create_orders', 'view_orders', 'update_order_status', 'manage_inventory'],
  analyst: ['view_analytics', 'view_reports', 'export_data', 'run_queries']
};

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Role-based authorization middleware
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.user.role;
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required: allowedRoles,
        current: userRole
      });
    }
    next();
  };
}

// Permission check middleware
function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.user.role;
    const permissions = ROLE_PERMISSIONS[userRole] || [];

    if (!permissions.includes('all') && !permissions.includes(permission)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required_permission: permission
      });
    }
    next();
  };
}

// Generate JWT token
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// Hash password
async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

// Compare password
async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

module.exports = {
  authenticateToken,
  requireRole,
  requirePermission,
  generateToken,
  hashPassword,
  comparePassword,
  ROLE_PERMISSIONS
};