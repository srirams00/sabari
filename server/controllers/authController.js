const bcrypt = require('bcryptjs');
const { getDb } = require('../config/database');
const {
  AUTH_COOKIE_NAME,
  clearAuthCookies,
  ensureCsrfCookie,
  getAuthCookieOptions,
  signAuthToken,
} = require('../middleware/authMiddleware');
const { resolveCategory } = require('../services/freelancerMapper');
const { sendError, sendSuccess } = require('../utils/response');

function formatSessionUser(userRow, freelancerId = null) {
  return {
    id: userRow.id,
    freelancerId: freelancerId || userRow.freelancerId || null,
    role: userRow.role,
    name: userRow.full_name,
    email: userRow.email,
    phone: userRow.phone || '',
    location: userRow.location || '',
    avatar: userRow.profile_image || '',
    accountStatus: userRow.account_status,
  };
}

function issueCsrfToken(req, res) {
  const csrfToken = ensureCsrfCookie(req, res);
  return sendSuccess(res, 200, 'CSRF token issued.', { csrfToken });
}

async function registerFreelancer(req, res, next) {
  try {
    const db = getDb();
    const fullName = String(req.body.name || req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const location = String(req.body.location || '').trim();
    const categoryInput = req.body.categoryId || req.body.category;
    const password = String(req.body.password || '');

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return sendError(res, 409, 'An account with this email already exists.');
    }

    const category = resolveCategory(db, categoryInput);
    if (!category) {
      return sendError(res, 400, 'Please select a valid professional category.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const created = db.transaction(() => {
      const userRes = db
        .prepare(
          `INSERT INTO users (full_name, email, phone, password_hash, role, location, account_status)
           VALUES (?, ?, ?, ?, 'freelancer', ?, 'active')`
        )
        .run(fullName, email, phone, passwordHash, location);

      const userId = Number(userRes.lastInsertRowid);
      const profTitle = `${category.name} Specialist`;

      const profileRes = db
        .prepare(
          `INSERT INTO freelancer_profiles
           (user_id, professional_title, category_id, bio, years_of_experience, availability_status)
           VALUES (?, ?, ?, '', 1, 'Available')`
        )
        .run(userId, profTitle, category.id);

      const freelancerId = Number(profileRes.lastInsertRowid);
      const userRow = db
        .prepare(
          `SELECT id, full_name, email, phone, role, location, profile_image, account_status
           FROM users WHERE id = ?`
        )
        .get(userId);

      return { userRow, freelancerId };
    })();

    const token = signAuthToken(created.userRow);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(true));
    const csrfToken = ensureCsrfCookie(req, res);

    return sendSuccess(res, 201, 'Freelancer account created successfully.', {
      user: formatSessionUser(created.userRow, created.freelancerId),
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

async function registerClient(req, res, next) {
  try {
    const db = getDb();
    const fullName = String(req.body.name || req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const location = String(req.body.location || '').trim();
    const password = String(req.body.password || '');

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return sendError(res, 409, 'A client account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const userRow = db.transaction(() => {
      const userRes = db
        .prepare(
          `INSERT INTO users (full_name, email, phone, password_hash, role, location, account_status)
           VALUES (?, ?, ?, ?, 'client', ?, 'active')`
        )
        .run(fullName, email, phone, passwordHash, location);

      return db
        .prepare(
          `SELECT id, full_name, email, phone, role, location, profile_image, account_status
           FROM users WHERE id = ?`
        )
        .get(Number(userRes.lastInsertRowid));
    })();

    const token = signAuthToken(userRow);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(true));
    const csrfToken = ensureCsrfCookie(req, res);

    return sendSuccess(res, 201, 'Client account created successfully.', {
      user: formatSessionUser(userRow),
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const db = getDb();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const requestedRole = req.body.role ? String(req.body.role).trim().toLowerCase() : null;
    const remember = req.body.remember !== false;

    const userRow = db
      .prepare(
        `SELECT id, full_name, email, phone, password_hash, role, location, profile_image, account_status
         FROM users WHERE email = ?`
      )
      .get(email);

    if (!userRow) {
      return sendError(res, 401, 'Invalid email or password.');
    }

    if (userRow.role === 'admin') {
      return sendError(res, 403, 'Administrator accounts must sign in through the Admin Login page.');
    }

    const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
    if (!passwordMatches) {
      return sendError(res, 401, 'Invalid email or password.');
    }

    if (requestedRole && userRow.role !== requestedRole) {
      return sendError(
        res,
        403,
        `This email is registered as a ${userRow.role}. Please use the ${userRow.role} login portal.`
      );
    }

    if (userRow.account_status !== 'active') {
      return sendError(
        res,
        403,
        `This ${userRow.role} account has been blocked by an administrator.`
      );
    }

    let freelancerId = null;
    if (userRow.role === 'freelancer') {
      const prof = db
        .prepare('SELECT id FROM freelancer_profiles WHERE user_id = ?')
        .get(userRow.id);
      freelancerId = prof ? prof.id : null;
    }

    const token = signAuthToken(userRow);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(remember));
    const csrfToken = ensureCsrfCookie(req, res);

    return sendSuccess(res, 200, 'Signed in successfully.', {
      user: formatSessionUser(userRow, freelancerId),
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

async function adminLogin(req, res, next) {
  try {
    const db = getDb();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const adminRow = db
      .prepare(
        `SELECT id, full_name, email, phone, password_hash, role, location, profile_image, account_status
         FROM users WHERE email = ? AND role = 'admin'`
      )
      .get(email);

    if (!adminRow) {
      return sendError(res, 401, 'Invalid admin credentials.');
    }

    const passwordMatches = await bcrypt.compare(password, adminRow.password_hash);
    if (!passwordMatches) {
      return sendError(res, 401, 'Invalid admin credentials.');
    }

    if (adminRow.account_status !== 'active') {
      return sendError(res, 403, 'Administrator account is blocked.');
    }

    const token = signAuthToken(adminRow);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(true));
    const csrfToken = ensureCsrfCookie(req, res);

    return sendSuccess(res, 200, 'Signed in to Admin Console.', {
      user: formatSessionUser(adminRow),
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

function getMe(req, res) {
  const csrfToken = ensureCsrfCookie(req, res);
  return sendSuccess(res, 200, 'Authenticated session verified.', {
    user: formatSessionUser(req.user, req.user.freelancerId),
    csrfToken,
  });
}

function logout(_req, res) {
  clearAuthCookies(res);
  return sendSuccess(res, 200, 'Logged out successfully.', {});
}

async function changePassword(req, res, next) {
  try {
    const db = getDb();
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    const userRow = db
      .prepare('SELECT id, password_hash FROM users WHERE id = ?')
      .get(req.user.id);

    if (!userRow) {
      return sendError(res, 404, 'Account not found.');
    }

    const matches = await bcrypt.compare(currentPassword, userRow.password_hash);
    if (!matches) {
      return sendError(res, 400, 'Current password is incorrect.');
    }

    const nextHash = await bcrypt.hash(newPassword, 12);
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
      nextHash,
      req.user.id
    );

    return sendSuccess(res, 200, 'Password updated successfully.', {});
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  issueCsrfToken,
  registerFreelancer,
  registerClient,
  login,
  adminLogin,
  getMe,
  logout,
  changePassword,
};
