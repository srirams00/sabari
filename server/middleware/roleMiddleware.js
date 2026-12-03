const { sendError } = require('../utils/response');

/**
 * Restrict endpoint access to users possessing one of the specified roles.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, 'Authentication required.');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(res, 403, 'Access forbidden for your account role.');
    }

    return next();
  };
}

module.exports = {
  authorizeRoles,
};
