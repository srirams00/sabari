const fs = require('fs');
const { validationResult } = require('express-validator');
const { sendError } = require('../utils/response');

/**
 * Format express-validator errors into the standardized API error structure.
 */
function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  // Clean up any file uploaded before validation failed
  if (req.file && req.file.path && fs.existsSync(req.file.path)) {
    try {
      fs.unlinkSync(req.file.path);
    } catch {
      // Ignore cleanup error
    }
  }

  const fieldErrors = {};
  const list = result.array({ onlyFirstError: true });
  for (const err of list) {
    if (err.path && !fieldErrors[err.path]) {
      fieldErrors[err.path] = err.msg;
    }
  }

  const primaryMessage = list[0]?.msg || 'Invalid request input.';
  return sendError(res, 400, primaryMessage, fieldErrors);
}

module.exports = {
  handleValidationErrors,
};
