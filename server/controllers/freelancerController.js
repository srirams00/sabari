const { getDb } = require('../config/database');
const {
  fetchFreelancerSkillsMap,
  fetchProjectsForFreelancers,
  formatPrivateFreelancer,
  formatPublicFreelancer,
  resolveCategory,
} = require('../services/freelancerMapper');
const { deleteLocalUpload } = require('../utils/fileHelper');
const { sendError, sendSuccess } = require('../utils/response');
const {
  calculateProfileCompletion,
  isValidExternalUrl,
  isValidImageReference,
  sanitizePhoneForTel,
} = require('../utils/validators');

const FREELANCER_SELECT_SQL = `
  SELECT fp.id, fp.user_id, fp.professional_title, fp.category_id, fp.bio,
         fp.years_of_experience, fp.availability_status, fp.cover_image,
         fp.website_url, fp.services_json, fp.created_at, fp.updated_at,
         u.full_name, u.email, u.phone, u.location, u.profile_image, u.account_status,
         c.name AS category_name
  FROM freelancer_profiles fp
  INNER JOIN users u ON u.id = fp.user_id
  INNER JOIN categories c ON c.id = fp.category_id
`;

function loadFreelancerRowByProfileId(db, profileId) {
  return db.prepare(`${FREELANCER_SELECT_SQL} WHERE fp.id = ?`).get(profileId);
}

function loadFreelancerRowByUserId(db, userId) {
  return db.prepare(`${FREELANCER_SELECT_SQL} WHERE fp.user_id = ?`).get(userId);
}

/**
 * Public discovery endpoint with search, filtering, sorting, and pagination.
 * Excludes blocked accounts and never exposes private contact fields.
 */
function listPublicFreelancers(req, res, next) {
  try {
    const db = getDb();
    const {
      search = '',
      category = '',
      skill = '',
      experience = '',
      location = '',
      availability = '',
      sort = 'recent',
      page = '1',
      limit = '12',
    } = req.query;

    const whereClauses = ["u.role = 'freelancer'", "u.account_status = 'active'"];
    const params = [];

    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      whereClauses.push(
        `(u.full_name LIKE ? OR fp.professional_title LIKE ? OR EXISTS (
            SELECT 1 FROM freelancer_skills fs
            INNER JOIN skills s ON s.id = fs.skill_id
            WHERE fs.freelancer_id = fp.id AND s.name LIKE ?
          ))`
      );
      params.push(q, q, q);
    }

    if (category && String(category).trim()) {
      const cat = resolveCategory(db, category);
      if (!cat) {
        return sendSuccess(res, 200, 'Freelancers fetched successfully.', {
          items: [],
          pagination: { total: 0, page: 1, limit: 12, totalPages: 0 },
        });
      }
      whereClauses.push('fp.category_id = ?');
      params.push(cat.id);
    }

    if (skill && String(skill).trim()) {
      whereClauses.push(
        `EXISTS (
          SELECT 1 FROM freelancer_skills fs
          INNER JOIN skills s ON s.id = fs.skill_id
          WHERE fs.freelancer_id = fp.id AND s.name LIKE ?
        )`
      );
      params.push(`%${String(skill).trim()}%`);
    }

    if (experience && String(experience).trim()) {
      const expStr = String(experience).trim();
      if (expStr === '0-2') {
        whereClauses.push('fp.years_of_experience BETWEEN 0 AND 2');
      } else if (expStr === '3-5') {
        whereClauses.push('fp.years_of_experience BETWEEN 3 AND 5');
      } else if (expStr === '6+') {
        whereClauses.push('fp.years_of_experience >= 6');
      } else if (!Number.isNaN(Number(expStr))) {
        whereClauses.push('fp.years_of_experience >= ?');
        params.push(Number(expStr));
      }
    }

    if (location && String(location).trim()) {
      whereClauses.push('u.location LIKE ?');
      params.push(`%${String(location).trim()}%`);
    }

    if (availability && String(availability).trim()) {
      whereClauses.push('fp.availability_status = ? COLLATE NOCASE');
      params.push(String(availability).trim());
    }

    const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

    let orderSql = 'ORDER BY fp.created_at DESC, fp.id DESC';
    switch (String(sort)) {
      case 'experienced':
        orderSql = 'ORDER BY fp.years_of_experience DESC, fp.id DESC';
        break;
      case 'name-az':
        orderSql = 'ORDER BY u.full_name COLLATE NOCASE ASC';
        break;
      case 'available':
        orderSql = `ORDER BY CASE fp.availability_status
          WHEN 'Available' THEN 0
          WHEN 'Busy' THEN 1
          ELSE 2 END ASC, fp.created_at DESC`;
        break;
      case 'recent':
      default:
        orderSql = 'ORDER BY fp.created_at DESC, fp.id DESC';
        break;
    }

    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * limitNum;

    const totalRow = db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM freelancer_profiles fp
         INNER JOIN users u ON u.id = fp.user_id
         ${whereSql}`
      )
      .get(...params);
    const total = Number(totalRow?.total || 0);

    const rows = db
      .prepare(`${FREELANCER_SELECT_SQL} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`)
      .all(...params, limitNum, offset);

    const ids = rows.map((r) => r.id);
    const skillsMap = fetchFreelancerSkillsMap(db, ids);
    const projectsMap = fetchProjectsForFreelancers(db, ids);

    const items = rows.map((r) =>
      formatPublicFreelancer(r, skillsMap.get(r.id) || [], projectsMap.get(r.id) || [])
    );

    return sendSuccess(res, 200, 'Freelancers fetched successfully.', {
      items,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: total === 0 ? 0 : Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    return next(err);
  }
}

function getFeaturedFreelancers(req, res, next) {
  try {
    const db = getDb();
    const limitNum = Math.min(24, Math.max(1, Number.parseInt(req.query.limit || '6', 10) || 6));

    const rows = db
      .prepare(
        `${FREELANCER_SELECT_SQL}
         WHERE u.role = 'freelancer' AND u.account_status = 'active'
         ORDER BY CASE WHEN fp.availability_status = 'Available' THEN 0 ELSE 1 END ASC,
                  fp.created_at DESC, fp.id DESC
         LIMIT ?`
      )
      .all(limitNum);

    const ids = rows.map((r) => r.id);
    const skillsMap = fetchFreelancerSkillsMap(db, ids);
    const projectsMap = fetchProjectsForFreelancers(db, ids);

    const items = rows.map((r) =>
      formatPublicFreelancer(r, skillsMap.get(r.id) || [], projectsMap.get(r.id) || [])
    );

    return sendSuccess(res, 200, 'Featured freelancers fetched successfully.', { items });
  } catch (err) {
    return next(err);
  }
}

function getPublicFreelancerById(req, res, next) {
  try {
    const db = getDb();
    const profileId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const row = loadFreelancerRowByProfileId(db, profileId);
    if (!row || row.account_status !== 'active') {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const skillsMap = fetchFreelancerSkillsMap(db, [row.id]);
    const projectsMap = fetchProjectsForFreelancers(db, [row.id]);
    const freelancer = formatPublicFreelancer(
      row,
      skillsMap.get(row.id) || [],
      projectsMap.get(row.id) || []
    );

    return sendSuccess(res, 200, 'Freelancer profile fetched successfully.', { freelancer });
  } catch (err) {
    return next(err);
  }
}

function getPublicFreelancerPortfolios(req, res, next) {
  try {
    const db = getDb();
    const profileId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const row = loadFreelancerRowByProfileId(db, profileId);
    if (!row || row.account_status !== 'active') {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const projectsMap = fetchProjectsForFreelancers(db, [row.id]);
    const projects = projectsMap.get(row.id) || [];

    return sendSuccess(res, 200, 'Portfolio projects fetched successfully.', { projects });
  } catch (err) {
    return next(err);
  }
}

/**
 * Protected direct contact endpoint for active authenticated clients only.
 */
function getFreelancerContact(req, res, next) {
  try {
    const db = getDb();
    const profileId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const row = loadFreelancerRowByProfileId(db, profileId);
    if (!row || row.account_status !== 'active') {
      return sendError(res, 404, 'Freelancer contact details are unavailable.');
    }

    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');

    const safePhone = sanitizePhoneForTel(row.phone);

    return sendSuccess(res, 200, 'Direct contact details retrieved.', {
      freelancerId: row.id,
      name: row.full_name,
      email: row.email,
      phone: row.phone,
      mailtoUrl: `mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent(
        'Project Inquiry via FreelanceConnect'
      )}`,
      telUrl: safePhone ? `tel:${safePhone}` : '',
    });
  } catch (err) {
    return next(err);
  }
}

function getMyProfile(req, res, next) {
  try {
    const db = getDb();
    const row = loadFreelancerRowByUserId(db, req.user.id);
    if (!row) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const skillsMap = fetchFreelancerSkillsMap(db, [row.id]);
    const projectsMap = fetchProjectsForFreelancers(db, [row.id]);
    const profile = formatPrivateFreelancer(
      row,
      skillsMap.get(row.id) || [],
      projectsMap.get(row.id) || []
    );

    return sendSuccess(res, 200, 'Freelancer profile fetched successfully.', {
      profile,
      profileCompletion: calculateProfileCompletion(profile),
    });
  } catch (err) {
    return next(err);
  }
}

function updateMyProfile(req, res, next) {
  try {
    const db = getDb();
    const existing = loadFreelancerRowByUserId(db, req.user.id);
    if (!existing) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const fullName = req.body.name !== undefined ? String(req.body.name).trim() : existing.full_name;
    const email = req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : existing.email;
    const phone = req.body.phone !== undefined ? String(req.body.phone).trim() : existing.phone;
    const location = req.body.location !== undefined ? String(req.body.location).trim() : existing.location;
    const title =
      req.body.title !== undefined ? String(req.body.title).trim() : existing.professional_title;
    const bio = req.body.about !== undefined ? String(req.body.about).trim() : existing.bio;
    const experienceYears =
      req.body.experienceYears !== undefined
        ? Number(req.body.experienceYears)
        : existing.years_of_experience;
    const availability =
      req.body.availability !== undefined
        ? String(req.body.availability).trim()
        : existing.availability_status;
    const website =
      req.body.website !== undefined ? String(req.body.website).trim() : existing.website_url;
    const avatar =
      req.body.avatar !== undefined ? String(req.body.avatar).trim() : existing.profile_image;
    const coverImage =
      req.body.coverImage !== undefined ? String(req.body.coverImage).trim() : existing.cover_image;

    if (!isValidExternalUrl(website)) {
      return sendError(res, 400, 'Website URL must start with http:// or https://.');
    }
    if (!isValidImageReference(avatar) || !isValidImageReference(coverImage)) {
      return sendError(res, 400, 'Image references must be valid uploaded paths or HTTP/HTTPS URLs.');
    }

    let categoryId = existing.category_id;
    if (req.body.categoryId !== undefined || req.body.category !== undefined) {
      const resolved = resolveCategory(db, req.body.categoryId || req.body.category);
      if (!resolved) {
        return sendError(res, 400, 'Selected professional category does not exist.');
      }
      categoryId = resolved.id;
    }

    if (email !== existing.email) {
      const duplicate = db
        .prepare('SELECT id FROM users WHERE email = ? AND id != ?')
        .get(email, req.user.id);
      if (duplicate) {
        return sendError(res, 409, 'Another account with this email already exists.');
      }
    }

    let servicesJson = existing.services_json;
    if (Array.isArray(req.body.services)) {
      const cleanServices = req.body.services
        .map((s) => String(s || '').trim())
        .filter(Boolean)
        .slice(0, 20);
      servicesJson = JSON.stringify(cleanServices);
    }

    db.transaction(() => {
      db.prepare(
        `UPDATE users
         SET full_name = ?, email = ?, phone = ?, location = ?, profile_image = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(fullName, email, phone, location, avatar, req.user.id);

      db.prepare(
        `UPDATE freelancer_profiles
         SET professional_title = ?, category_id = ?, bio = ?, years_of_experience = ?,
             availability_status = ?, cover_image = ?, website_url = ?, services_json = ?,
             updated_at = datetime('now')
         WHERE user_id = ?`
      ).run(
        title,
        categoryId,
        bio,
        experienceYears,
        availability,
        coverImage,
        website,
        servicesJson,
        req.user.id
      );
    })();

    if (existing.profile_image && existing.profile_image !== avatar) {
      deleteLocalUpload(existing.profile_image);
    }
    if (existing.cover_image && existing.cover_image !== coverImage) {
      deleteLocalUpload(existing.cover_image);
    }

    const updated = loadFreelancerRowByUserId(db, req.user.id);
    const skillsMap = fetchFreelancerSkillsMap(db, [updated.id]);
    const projectsMap = fetchProjectsForFreelancers(db, [updated.id]);
    const profile = formatPrivateFreelancer(
      updated,
      skillsMap.get(updated.id) || [],
      projectsMap.get(updated.id) || []
    );

    return sendSuccess(res, 200, 'Freelancer profile updated successfully.', {
      profile,
      profileCompletion: calculateProfileCompletion(profile),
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

function uploadMyCoverImage(req, res, next) {
  try {
    if (!req.uploadedImagePath) {
      return sendError(res, 400, 'Please select a valid cover image file to upload.');
    }

    const db = getDb();
    const existing = db
      .prepare('SELECT cover_image FROM freelancer_profiles WHERE user_id = ?')
      .get(req.user.id);

    db.prepare(
      "UPDATE freelancer_profiles SET cover_image = ?, updated_at = datetime('now') WHERE user_id = ?"
    ).run(req.uploadedImagePath, req.user.id);

    if (existing?.cover_image && existing.cover_image !== req.uploadedImagePath) {
      deleteLocalUpload(existing.cover_image);
    }

    return sendSuccess(res, 200, 'Cover image uploaded successfully.', {
      imageUrl: req.uploadedImagePath,
    });
  } catch (err) {
    return next(err);
  }
}

function getMyDashboard(req, res, next) {
  try {
    const db = getDb();
    const row = loadFreelancerRowByUserId(db, req.user.id);
    if (!row) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const skillsMap = fetchFreelancerSkillsMap(db, [row.id]);
    const projectsMap = fetchProjectsForFreelancers(db, [row.id]);
    const skills = skillsMap.get(row.id) || [];
    const projects = projectsMap.get(row.id) || [];
    const profile = formatPrivateFreelancer(row, skills, projects);

    return sendSuccess(res, 200, 'Freelancer dashboard statistics fetched.', {
      projectCount: projects.length,
      skillCount: skills.length,
      profileCompletion: calculateProfileCompletion(profile),
      availabilityStatus: profile.availability,
      accountStatus: profile.status,
      profile,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPublicFreelancers,
  getFeaturedFreelancers,
  getPublicFreelancerById,
  getPublicFreelancerPortfolios,
  getFreelancerContact,
  getMyProfile,
  updateMyProfile,
  uploadMyProfileImage,
  uploadMyCoverImage,
  getMyDashboard,
};
