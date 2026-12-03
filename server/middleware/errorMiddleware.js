const fs = require('fs');
const multer = require('multer');
const { sendError } = require('../utils/response');

function notFoundHandler(req, res) {
  return sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

function errorHandler(err, req, res, _next) {
  // Clean up orphaned uploaded file if a downstream error occurred
  if (req.file && req.file.path && fs.existsSync(req.file.path)) {
    try {
      fs.unlinkSync(req.file.path);
    } catch {
      // Ignore cleanup error
    }
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 400, 'Image size must not exceed 5 MB.');
    }
    return sendError(res, 400, `Upload error: ${err.message}`);
  }

  if (err && err.isOperational) {
    return sendError(res, err.statusCode || 400, err.message);
  }

  if (err && err.code && String(err.code).startsWith('SQLITE_CONSTRAINT')) {
    if (String(err.message).includes('UNIQUE')) {
      return sendError(res, 409, 'A record with this unique value already exists.');
    }
    if (String(err.message).includes('FOREIGN KEY')) {
      return sendError(res, 409, 'Operation blocked because related records depend on this item.');
    }
    return sendError(res, 400, 'Database constraint violation.');
  }

  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Malformed JSON payload.');
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error('[Server Error]', err);
  }

  return sendError(res, 500, 'An unexpected internal server error occurred.');
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
