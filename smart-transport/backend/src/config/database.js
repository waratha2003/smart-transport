const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../database/smart_transport.db');

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize database from schema
function initDatabase() {
  const fs = require('fs');
  const schemaPath = path.join(__dirname, '../../database/schema.sql');

  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema);
    console.log('Database initialized successfully');
  } else {
    console.error('Schema file not found:', schemaPath);
    throw new Error('Database schema file not found');
  }
}

module.exports = {
  db,
  initDatabase
};