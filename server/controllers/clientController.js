const { getDb } = require('../config/database');
const {
  fetchFreelancerSkillsMap,
  fetchProjectsForFreelancers,
  formatClientRow,
  formatPublicFreelancer,
  resolveCategory,
} = require('../services/freelancerMapper');
const { deleteLocalUpload } = require('../utils/fileHelper');
const { sendError, sendSuccess } = require('../utils/response');
const { isValidImageReference } = require('../utils/validators');

function getClientPreferredCategories(db, userId) {
  const rows = db
    .prepare(
      `SELECT c.name
       FROM client_preferred_categories cpc
       INNER JOIN categories c ON c.id = cpc.category_id
       WHERE cpc.user_id = ?
       ORDER BY c.name COLLATE NOCASE ASC`
    )
    .all(userId);
  return rows.map((r) => r.name);
}

function getMyProfile(req, res, next) {
  try {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT id, full_name, email, phone, location, profile_image, account_status, created_at, updated_at
         FROM users WHERE id = ? AND role = 'client'`
      )
      .get(req.user.id);

    if (!row) {
      return sendError(res, 404, 'Client profile not found.');
    }

    const preferred = getClientPreferredCategories(db, row.id);
    return sendSuccess(res, 200, 'Client profile fetched successfully.', {
      profile: formatClientRow(row, preferred),
    });
  } catch (err) {
    return next(err);
  }
}

function updateMyProfile(req, res, next) {
  try {
    const db = getDb();
    const existing = db
      .prepare(
        `SELECT id, full_name, email, phone, location, profile_image, account_status, created_at, updated_at
         FROM users WHERE id = ? AND role = 'client'`
      )
      .get(req.user.id);

    if (!existing) {
      return sendError(res, 404, 'Client profile not found.');
    }

    const fullName = req.body.name !== undefined ? String(req.body.name).trim() : existing.full_name;
    const email = req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : existing.email;
    const phone = req.body.phone !== undefined ? String(req.body.phone).trim() : existing.phone;
    const location = req.body.location !== undefined ? String(req.body.location).trim() : existing.location;
    const avatar =
      req.body.avatar !== undefined ? String(req.body.avatar).trim() : existing.profile_image;

    if (!isValidImageReference(avatar)) {
      return sendError(res, 400, 'Avatar must be an uploaded image path or valid HTTP/HTTPS URL.');
    }

    if (email !== existing.email) {
      const duplicate = db
        .prepare('SELECT id FROM users WHERE email = ? AND id != ?')
        .get(email, req.user.id);
      if (duplicate) {
        return sendError(res, 409, 'Another account with this email already exists.');
      }
    }

    const hasPreferred = Array.isArray(req.body.preferredCategories);

    db.transaction(() => {
      db.prepare(
        `UPDATE users
         SET full_name = ?, email = ?, phone = ?, location = ?, profile_image = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(fullName, email, phone, location, avatar, req.user.id);

      if (hasPreferred) {
        db.prepare('DELETE FROM client_preferred_categories WHERE user_id = ?').run(req.user.id);
        const insertPref = db.prepare(
          'INSERT OR IGNORE INTO client_preferred_categories (user_id, category_id) VALUES (?, ?)'
        );
        for (const catInput of req.body.preferredCategories) {
          const cat = resolveCategory(db, catInput);
          if (cat) {
            insertPref.run(req.user.id, cat.id);
          }
        }
      }
    })();

    if (existing.profile_image && existing.profile_image !== avatar) {
      deleteLocalUpload(existing.profile_image);
    }

    const updated = db
      .prepare(
        `SELECT id, full_name, email, phone, location, profile_image, account_status, created_at, updated_at
         FROM users WHERE id = ?`
      )
      .get(req.user.id);
    const preferred = getClientPreferredCategories(db, updated.id);

    return sendSuccess(res, 200, 'Client profile updated successfully.', {
      profile: formatClientRow(updated, preferred),
    });
  } catch (err) {
    return next(err);
  }
}

function uploadMyProfileImage(req, res, next) {
  try {
    if (!req.uploadedImagePath) {
      return sendError(res, 400, 'Please select a valid image file to upload.');
    }

    const db = getDb();
    const existing = db
      .prepare('SELECT profile_image FROM users WHERE id = ?')
      .get(req.user.id);

    db.prepare(
      "UPDATE users SET profile_image = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(req.uploadedImagePath, req.user.id);

    if (existing?.profile_image && existing.profile_image !== req.uploadedImagePath) {
      deleteLocalUpload(existing.profile_image);
    }

    return sendSuccess(res, 200, 'Profile photograph uploaded successfully.', {
      imageUrl: req.uploadedImagePath,
    });
  } catch (err) {
    return next(err);
  }
}

function getMyDashboard(req, res, next) {
  try {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT id, full_name, email, phone, location, profile_image, account_status, created_at, updated_at
         FROM users WHERE id = ? AND role = 'client'`
      )
      .get(req.user.id);

    if (!row) {
      return sendError(res, 404, 'Client profile not found.');
    }

    const preferredCategories = getClientPreferredCategories(db, row.id);
    const profile = formatClientRow(row, preferredCategories);

    const activeRows = db
      .prepare(
        `SELECT fp.id, fp.user_id, fp.professional_title, fp.category_id, fp.bio,
                fp.years_of_experience, fp.availability_status, fp.cover_image,
                fp.website_url, fp.services_json, fp.created_at, fp.updated_at,
                u.full_name, u.location, u.profile_image,
                c.name AS category_name
         FROM freelancer_profiles fp
         INNER JOIN users u ON u.id = fp.user_id
         INNER JOIN categories c ON c.id = fp.category_id
         WHERE u.role = 'freelancer' AND u.account_status = 'active'
         ORDER BY fp.created_at DESC, fp.id DESC`
      )
      .all();

    const prioritized = preferredCategories.length
      ? [
          ...activeRows.filter((r) => preferredCategories.includes(r.category_name)),
          ...activeRows.filter((r) => !preferredCategories.includes(r.category_name)),
        ].slice(0, 6)
      : activeRows.slice(0, 6);

    const ids = prioritized.map((r) => r.id);
    const skillsMap = fetchFreelancerSkillsMap(db, ids);
    const projectsMap = fetchProjectsForFreelancers(db, ids);

    const recommendedFreelancers = prioritized.map((r) =>
      formatPublicFreelancer(r, skillsMap.get(r.id) || [], projectsMap.get(r.id) || [])
    );

    return sendSuccess(res, 200, 'Client dashboard data fetched.', {
      profile,
      preferredCategories,
      recommendedFreelancers,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getClientPreferredCategories,
  getMyProfile,
  updateMyProfile,
  uploadMyProfileImage,
  getMyDashboard,
};
