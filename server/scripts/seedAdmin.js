require('dotenv').config();
const { closeDb } = require('../config/database');
const { initializeDatabase, seedAdminFromEnv } = require('../database/initialize');

function run() {
  const db = initializeDatabase({ seedAdmin: false });
  const result = seedAdminFromEnv(db);

  if (result.created) {
    console.log(`Admin account created successfully for ${result.email} (id: ${result.id}).`);
  } else if (result.reason === 'missing_env') {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be configured in .env.');
    process.exitCode = 1;
  } else {
    console.log('Admin account already exists; existing credentials preserved.');
  }

  closeDb();
}

run();
