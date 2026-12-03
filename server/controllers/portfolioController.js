const { getDb } = require('../config/database');
const {
  fetchProjectSkillsMap,
  fetchProjectsForFreelancers,
  formatProjectRow,
  getOrCreateSkillId,
  resolveCategory,
} = require('../services/freelancerMapper');
const { deleteLocalUpload } = require('../utils/fileHelper');
const { sendError, sendSuccess } = require('../utils/response');
const {
  isValidExternalUrl,
  isValidImageReference,
  normalizeSkillName,
} = require('../utils/validators');

function parseProjectSkills(rawSkills) {
  if (!rawSkills) return [];
  let arr = [];
  if (Array.isArray(rawSkills)) {
    arr = rawSkills;
  } else if (typeof rawSkills === 'string') {
    const trimmed = rawSkills.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) arr = parsed;
      } catch {
        arr = trimmed.split(',');
      }
    } else {
      arr = trimmed.split(',');
    }
  }

  const seen = new Set();
  const result = [];
  for (const item of arr) {
    const clean = normalizeSkillName(item);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

function loadProjectById(db, projectId) {
  const row = db
    .prepare(
      `SELECT p.id, p.freelancer_id, p.category_id, c.name AS category_name,
              p.title, p.description, p.project_image, p.project_url, p.completion_date,
              p.created_at, p.updated_at,
              u.full_name AS freelancer_name, fp.professional_title AS freelancer_title,
              u.account_status AS freelancer_account_status
       FROM portfolio_projects p
       INNER JOIN categories c ON c.id = p.category_id
       INNER JOIN freelancer_profiles fp ON fp.id = p.freelancer_id
       INNER JOIN users u ON u.id = fp.user_id
       WHERE p.id = ?`
    )
    .get(projectId);

  if (!row) return null;
  const skillsMap = fetchProjectSkillsMap(db, [row.id]);
  return {
    raw: row,
    formatted: formatProjectRow(row, skillsMap.get(row.id) || []),
  };
}

function getMyPortfolios(req, res, next) {
  try {
    const db = getDb();
    const freelancerId = req.user.freelancerId;
    if (!freelancerId) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const projects = fetchProjectsForFreelancers(db, [freelancerId]).get(freelancerId) || [];
    return sendSuccess(res, 200, 'Portfolio projects fetched successfully.', { projects });
  } catch (err) {
    return next(err);
  }
}

function getPortfolioById(req, res, next) {
  try {
    const db = getDb();
    const projectId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    const loaded = loadProjectById(db, projectId);
    if (!loaded) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    const isOwner = req.user && req.user.freelancerId === loaded.raw.freelancer_id;
    const isAdmin = req.user && req.user.role === 'admin';
    if (loaded.raw.freelancer_account_status !== 'active' && !isOwner && !isAdmin) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    return sendSuccess(res, 200, 'Portfolio project fetched successfully.', {
      project: loaded.formatted,
    });
  } catch (err) {
    return next(err);
  }
}

function createPortfolio(req, res, next) {
  try {
    const db = getDb();
    const freelancerId = req.user.freelancerId;
    if (!freelancerId) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const categoryInput = req.body.categoryId || req.body.category;
    const projectUrl = String(req.body.projectUrl || req.body.project_url || '').trim();
    const completionDate = String(req.body.completionDate || req.body.completion_date || '').trim();
    const imageInput = req.uploadedImagePath || String(req.body.image || req.body.project_image || '').trim();
    const skillsList = parseProjectSkills(req.body.skills);

    const category = resolveCategory(db, categoryInput);
    if (!category) {
      if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
      return sendError(res, 400, 'Please select a valid project category.');
    }

    if (!isValidExternalUrl(projectUrl)) {
      if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
      return sendError(res, 400, 'Project URL must start with http:// or https://.');
    }

    if (!isValidImageReference(imageInput)) {
      if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
      return sendError(res, 400, 'Project image must be an uploaded image or valid HTTP/HTTPS URL.');
    }

    const projectId = db.transaction(() => {
      const insertRes = db
        .prepare(
          `INSERT INTO portfolio_projects
           (freelancer_id, category_id, title, description, project_image, project_url, completion_date)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          freelancerId,
          category.id,
          title,
          description,
          imageInput,
          projectUrl,
          completionDate
        );

      const id = Number(insertRes.lastInsertRowid);
      const linkStmt = db.prepare(
        'INSERT OR IGNORE INTO portfolio_project_skills (project_id, skill_id) VALUES (?, ?)'
      );
      for (const skillName of skillsList) {
        const skillId = getOrCreateSkillId(db, skillName);
        if (skillId) linkStmt.run(id, skillId);
      }

      return id;
    })();

    const loaded = loadProjectById(db, projectId);
    return sendSuccess(res, 201, 'Portfolio project published successfully.', {
      project: loaded.formatted,
    });
  } catch (err) {
    if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
    return next(err);
  }
}

function updatePortfolio(req, res, next) {
  try {
    const db = getDb();
    const freelancerId = req.user.freelancerId;
    const projectId = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
      return sendError(res, 404, 'Portfolio project not found.');
    }

    const existing = db
      .prepare('SELECT * FROM portfolio_projects WHERE id = ?')
      .get(projectId);

    if (!existing) {
      if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
      return sendError(res, 404, 'Portfolio project not found.');
    }

    if (existing.freelancer_id !== freelancerId) {
      if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
      return sendError(res, 403, 'You do not have permission to edit this portfolio project.');
    }

    const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
    const description =
      req.body.description !== undefined ? String(req.body.description).trim() : existing.description;
    const projectUrl =
      req.body.projectUrl !== undefined || req.body.project_url !== undefined
        ? String(req.body.projectUrl ?? req.body.project_url ?? '').trim()
        : existing.project_url;
    const completionDate =
      req.body.completionDate !== undefined || req.body.completion_date !== undefined
        ? String(req.body.completionDate ?? req.body.completion_date ?? '').trim()
        : existing.completion_date;

    let categoryId = existing.category_id;
    if (req.body.categoryId !== undefined || req.body.category !== undefined) {
      const cat = resolveCategory(db, req.body.categoryId || req.body.category);
      if (!cat) {
        if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
        return sendError(res, 400, 'Please select a valid project category.');
      }
      categoryId = cat.id;
    }

    if (!isValidExternalUrl(projectUrl)) {
      if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
      return sendError(res, 400, 'Project URL must start with http:// or https://.');
    }

    let nextImage = existing.project_image;
    if (req.uploadedImagePath) {
      nextImage = req.uploadedImagePath;
    } else if (req.body.image !== undefined || req.body.project_image !== undefined) {
      nextImage = String(req.body.image ?? req.body.project_image ?? '').trim();
    }

    if (!isValidImageReference(nextImage)) {
      if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
      return sendError(res, 400, 'Project image must be an uploaded image or valid HTTP/HTTPS URL.');
    }

    const hasSkillsUpdate = req.body.skills !== undefined;
    const skillsList = hasSkillsUpdate ? parseProjectSkills(req.body.skills) : null;

    db.transaction(() => {
      db.prepare(
        `UPDATE portfolio_projects
         SET category_id = ?, title = ?, description = ?, project_image = ?,
             project_url = ?, completion_date = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(categoryId, title, description, nextImage, projectUrl, completionDate, projectId);

      if (hasSkillsUpdate) {
        db.prepare('DELETE FROM portfolio_project_skills WHERE project_id = ?').run(projectId);
        const linkStmt = db.prepare(
          'INSERT OR IGNORE INTO portfolio_project_skills (project_id, skill_id) VALUES (?, ?)'
        );
        for (const skillName of skillsList) {
          const skillId = getOrCreateSkillId(db, skillName);
          if (skillId) linkStmt.run(projectId, skillId);
        }
      }
    })();

    if (existing.project_image && existing.project_image !== nextImage) {
      deleteLocalUpload(existing.project_image);
    }

    const loaded = loadProjectById(db, projectId);
    return sendSuccess(res, 200, 'Portfolio project updated successfully.', {
      project: loaded.formatted,
    });
  } catch (err) {
    if (req.uploadedImagePath) deleteLocalUpload(req.uploadedImagePath);
    return next(err);
  }
}

function deletePortfolio(req, res, next) {
  try {
    const db = getDb();
    const freelancerId = req.user.freelancerId;
    const projectId = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    const existing = db
      .prepare('SELECT id, freelancer_id, project_image FROM portfolio_projects WHERE id = ?')
      .get(projectId);

    if (!existing) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    if (existing.freelancer_id !== freelancerId) {
      return sendError(res, 403, 'You do not have permission to delete this portfolio project.');
    }

    db.prepare('DELETE FROM portfolio_projects WHERE id = ?').run(projectId);

    if (existing.project_image) {
      deleteLocalUpload(existing.project_image);
    }

    return sendSuccess(res, 200, 'Portfolio project deleted successfully.', {});
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMyPortfolios,
  getPortfolioById,
  createPortfolio,
  updatePortfolio,
  deletePortfolio,
};
