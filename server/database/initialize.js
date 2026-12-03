const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { getDb, SERVER_ROOT } = require('../config/database');

const DEFAULT_CATEGORIES = [
  {
    name: 'Web Development',
    description: 'Modern web applications, storefronts, and full-stack digital products.',
    image_url: '',
  },
  {
    name: 'Graphic Design',
    description: 'Brand identity systems, editorial print, packaging, and visual direction.',
    image_url: '',
  },
  {
    name: 'UI/UX Design',
    description: 'Product interfaces, design systems, wireframes, and usability research.',
    image_url: '',
  },
  {
    name: 'Video Editing',
    description: 'Commercial reels, documentary post-production, and color grading.',
    image_url: '',
  },
  {
    name: 'Photography',
    description: 'Editorial portraits, product lookbooks, and architectural shoots.',
    image_url: '',
  },
  {
    name: 'Digital Marketing',
    description: 'Search strategy, performance campaigns, and organic growth frameworks.',
    image_url: '',
  },
  {
    name: 'Content Writing',
    description: 'Brand storytelling, technical documentation, and long-form editorial copy.',
    image_url: '',
  },
  {
    name: 'Mobile App Development',
    description: 'Native iOS, Android, and cross-platform React Native applications.',
    image_url: '',
  },
  {
    name: 'Animation',
    description: '2D/3D motion graphics, product explainers, and title sequences.',
    image_url: '',
  },
  {
    name: 'Software Development',
    description: 'Desktop tools, APIs, cloud architecture, and enterprise automation.',
    image_url: '',
  },
];

/**
 * Ensure required upload and database directories exist.
 */
function ensureDirectories() {
  const dirs = [
    path.join(SERVER_ROOT, 'database'),
    path.join(SERVER_ROOT, 'uploads'),
    path.join(SERVER_ROOT, 'uploads', 'profiles'),
    path.join(SERVER_ROOT, 'uploads', 'covers'),
    path.join(SERVER_ROOT, 'uploads', 'portfolios'),
  ];
  for (const dir of dirs) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Seed default service categories idempotently without creating duplicates.
 */
function seedDefaultCategories(db) {
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO categories (name, description, image_url)
    VALUES (?, ?, ?)
  `);

  const insertMany = db.transaction((categories) => {
    for (const cat of categories) {
      insertStmt.run(cat.name, cat.description, cat.image_url);
    }
  });

  insertMany(DEFAULT_CATEGORIES);
}

/**
 * Seed the initial administrator account from environment variables without overwriting existing records.
 */
function seedAdminFromEnv(db) {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminName = (process.env.ADMIN_NAME || 'System Administrator').trim();

  if (!adminEmail || !adminPassword) {
    return { created: false, reason: 'missing_env' };
  }

  const existingByEmail = db
    .prepare('SELECT id, role FROM users WHERE email = ?')
    .get(adminEmail);

  if (existingByEmail) {
    return { created: false, reason: 'already_exists', id: existingByEmail.id };
  }

  const existingAnyAdmin = db
    .prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    .get();

  if (existingAnyAdmin) {
    return { created: false, reason: 'admin_exists', id: existingAnyAdmin.id };
  }

  const passwordHash = bcrypt.hashSync(adminPassword, 12);
  const result = db
    .prepare(
      `INSERT INTO users (full_name, email, phone, password_hash, role, location, account_status)
       VALUES (?, ?, '', ?, 'admin', 'Headquarters', 'active')`
    )
    .run(adminName, adminEmail, passwordHash);

  return { created: true, id: Number(result.lastInsertRowid), email: adminEmail };
}

/**
 * Initialize directories, SQLite schema, indexes, default categories, and optional admin seed.
 */
function initializeDatabase({ dbPath, seedAdmin = true } = {}) {
  ensureDirectories();
  const db = getDb(dbPath);

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  seedDefaultCategories(db);

  if (seedAdmin) {
    seedAdminFromEnv(db);
  }

  return db;
}

module.exports = {
  DEFAULT_CATEGORIES,
  ensureDirectories,
  seedDefaultCategories,
  seedAdminFromEnv,
  initializeDatabase,
};
