require('dotenv').config();
const { createApp } = require('./app');
const { closeDb } = require('./config/database');
const { initializeDatabase } = require('./database/initialize');

const PORT = Number(process.env.PORT) || 5000;

function startServer() {
  if (!process.env.JWT_SECRET) {
    console.error('FATAL: JWT_SECRET environment variable is required.');
    process.exit(1);
  }

  // Initialize SQLite database, tables, indexes, categories, and initial admin before serving requests
  initializeDatabase({ seedAdmin: true });

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`FreelanceConnect server listening on http://localhost:${PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(() => {
      closeDb();
      console.log('HTTP server and SQLite database connection closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

startServer();
