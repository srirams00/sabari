const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const SERVER_ROOT = path.resolve(__dirname, '..');

let dbInstance = null;
let currentDbPath = null;

/**
 * Resolve the SQLite database file path relative to the server root directory.
 */
function resolveDatabasePath(customPath) {
  const configured = customPath || process.env.DATABASE_PATH || './database/freelanceconnect.db';
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(SERVER_ROOT, configured);
}

/**
 * Open or return the active SQLite database connection with WAL mode and foreign keys enabled.
 */
function getDb(customPath) {
  const targetPath = resolveDatabasePath(customPath);

  if (dbInstance && currentDbPath === targetPath && dbInstance.open) {
    return dbInstance;
  }

  if (dbInstance && dbInstance.open) {
    dbInstance.close();
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });

  const db = new Database(targetPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  dbInstance = db;
  currentDbPath = targetPath;
  return dbInstance;
}

/**
 * Close the SQLite database connection gracefully.
 */
function closeDb() {
  if (dbInstance && dbInstance.open) {
    dbInstance.close();
  }
  dbInstance = null;
  currentDbPath = null;
}

module.exports = {
  SERVER_ROOT,
  resolveDatabasePath,
  getDb,
  closeDb,
};
