const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { getDb } = require('../config/database');
const { sendError } = require('../utils/response');

const AUTH_COOKIE_NAME = 'fc_token';
const CSRF_COOKIE_NAME = 'fc_csrf_token';

function parseDurationMs(expireStr) {
  const str = String(expireStr || '1d').trim();
  const match = str.match(/^(\d+)([smhd])$/i);
  if (!match) return 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * (multipliers[unit] || 24 * 60 * 60 * 1000);
}

function getAuthCookieOptions(remember = true) {
  const isProd = process.env.NODE_ENV === 'production';
  const options = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  };
  if (remember) {
    options.maxAge = parseDurationMs(process.env.JWT_EXPIRE || '1d');
  }
  return options;
}

function getCsrfCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function clearAuthCookies(res) {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  });
}

function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

function ensureCsrfCookie(req, res) {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (existing && typeof existing === 'string' && existing.length >= 32) {
    return existing;
  }
  const token = generateCsrfToken();
  res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  return token;
}

function signAuthToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    secret,
    { expiresIn: process.env.JWT_EXPIRE || '1d' }
  );
}

function fetchFreshUser(userId) {
  const db = getDb();
  const user = db
    .prepare(
      `SELECT id, full_name, email, phone, role, location, profile_image, account_status, created_at, updated_at
       FROM users
       WHERE id = ?`
    )
    .get(userId);

  if (!user) return null;

  let freelancerId = null;
  if (user.role === 'freelancer') {
    const profile = db
      .prepare('SELECT id FROM freelancer_profiles WHERE user_id = ?')
      .get(user.id);
    freelancerId = profile ? profile.id : null;
  }

  return {
    ...user,
    freelancerId,
  };
}

/**
 * Require a valid JWT cookie and an active user account in SQLite.
 */
function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return sendError(res, 401, 'Authentication required. Please sign in.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = fetchFreshUser(decoded.id);

    if (!user) {
      clearAuthCookies(res);
      return sendError(res, 401, 'Session is no longer valid. Please sign in again.');
    }

    if (user.account_status !== 'active') {
      clearAuthCookies(res);
      return sendError(res, 403, 'Your account has been blocked by an administrator.');
    }

    req.user = user;
    return next();
  } catch (err) {
    clearAuthCookies(res);
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 401, 'Your session has expired. Please sign in again.');
    }
    return sendError(res, 401, 'Invalid authentication token.');
  }
}

/**
 * Populate req.user when a valid active session cookie is present; otherwise continue anonymously.
 */
function optionalAuthenticate(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      req.user = null;
      return next();
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = fetchFreshUser(decoded.id);
    if (user && user.account_status === 'active') {
      req.user = user;
    } else {
      req.user = null;
    }
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

/**
 * Enforce double-submit CSRF validation on cookie-authenticated state-changing requests.
 */
function verifyCsrf(req, res, next) {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) {
    return next();
  }

  const hasAuthCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
  if (!hasAuthCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken) {
    return sendError(res, 403, 'CSRF verification failed: missing CSRF token.');
  }

  const cookieBuf = Buffer.from(String(cookieToken));
  const headerBuf = Buffer.from(String(headerToken));

  if (
    cookieBuf.length !== headerBuf.length ||
    !crypto.timingSafeEqual(cookieBuf, headerBuf)
  ) {
    return sendError(res, 403, 'CSRF verification failed: invalid CSRF token.');
  }

  return next();
}

module.exports = {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  getAuthCookieOptions,
  getCsrfCookieOptions,
  clearAuthCookies,
  ensureCsrfCookie,
  signAuthToken,
  authenticate,
  optionalAuthenticate,
  verifyCsrf,
};
