const { getDb } = require('../config/database');
const {
  fetchFreelancerSkillsMap,
  fetchProjectSkillsMap,
  fetchProjectsForFreelancers,
  formatAccountStatusLabel,
  formatClientRow,
  formatPrivateFreelancer,
  formatProjectRow,
  resolveCategory,
} = require('../services/freelancerMapper');
const { deleteLocalUpload } = require('../utils/fileHelper');
const { sendError, sendSuccess } = require('../utils/response');
const { getClientPreferredCategories } = require('./clientController');

const ADMIN_FREELANCER_SELECT = `
  SELECT fp.id, fp.user_id, fp.professional_title, fp.category_id, fp.bio,
         fp.years_of_experience, fp.availability_status, fp.cover_image,
         fp.website_url, fp.services_json, fp.created_at, fp.updated_at,
         u.full_name, u.email, u.phone, u.location, u.profile_image, u.account_status,
         c.name AS category_name
  FROM freelancer_profiles fp
  INNER JOIN users u ON u.id = fp.user_id
  INNER JOIN categories c ON c.id = fp.category_id
`;

function getDashboardStats(_req, res, next) {
  try {
    const db = getDb();

    const totalFreelancers = Number(
      db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'freelancer'").get()?.count || 0
    );
    const totalClients = Number(
      db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'client'").get()?.count || 0
    );
    const totalProjects = Number(
      db.prepare('SELECT COUNT(*) AS count FROM portfolio_projects').get()?.count || 0
    );
    const totalCategories = Number(
      db.prepare('SELECT COUNT(*) AS count FROM categories').get()?.count || 0
    );
    const activeFreelancers = Number(
      db
        .prepare(
          "SELECT COUNT(*) AS count FROM users WHERE role = 'freelancer' AND account_status = 'active'"
        )
        .get()?.count || 0
    );
    const blockedAccounts = Number(
      db
        .prepare(
          "SELECT COUNT(*) AS count FROM users WHERE role IN ('freelancer', 'client') AND account_status = 'blocked'"
        )
        .get()?.count || 0
    );
    const unreadMessages = Number(
      db
        .prepare("SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'unread'")
        .get()?.count || 0
    );

    const recentUsersRows = db
      .prepare(
        `SELECT id, full_name, email, role, account_status, created_at
         FROM users
         WHERE role IN ('freelancer', 'client')
         ORDER BY created_at DESC, id DESC
         LIMIT 6`
      )
      .all();

    const recentUsers = recentUsersRows.map((u) => ({
      id: u.id,
      name: u.full_name,
      email: u.email,
      role: u.role === 'freelancer' ? 'Freelancer' : 'Client',
      joinedAt: u.created_at,
      status: formatAccountStatusLabel(u.account_status),
    }));

    const recentProjectRows = db
      .prepare(
        `SELECT p.id, p.freelancer_id, p.category_id, c.name AS category_name,
                p.title, p.description, p.project_image, p.project_url, p.completion_date,
                p.created_at, p.updated_at,
                u.full_name AS freelancer_name, fp.professional_title AS freelancer_title
         FROM portfolio_projects p
         INNER JOIN categories c ON c.id = p.category_id
         INNER JOIN freelancer_profiles fp ON fp.id = p.freelancer_id
         INNER JOIN users u ON u.id = fp.user_id
         ORDER BY p.created_at DESC, p.id DESC
         LIMIT 5`
      )
      .all();

    const projectSkillsMap = fetchProjectSkillsMap(
      db,
      recentProjectRows.map((p) => p.id)
    );
    const recentProjects = recentProjectRows.map((row) =>
      formatProjectRow(row, projectSkillsMap.get(row.id) || [])
    );

    return sendSuccess(res, 200, 'Admin dashboard statistics fetched.', {
      totalFreelancers,
      totalClients,
      totalProjects,
      totalCategories,
      activeFreelancers,
      blockedAccounts,
      unreadMessages,
      recentUsers,
      recentProjects,
    });
  } catch (err) {
    return next(err);
  }
}

function updateAdminProfile(req, res, next) {
  try {
    const db = getDb();
    const existing = db
      .prepare("SELECT id, full_name, email FROM users WHERE id = ? AND role = 'admin'")
      .get(req.user.id);

    if (!existing) {
      return sendError(res, 404, 'Administrator account not found.');
    }

    const fullName = req.body.name !== undefined ? String(req.body.name).trim() : existing.full_name;
    const email = req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : existing.email;

    if (email !== existing.email) {
      const duplicate = db
        .prepare('SELECT id FROM users WHERE email = ? AND id != ?')
        .get(email, req.user.id);
      if (duplicate) {
        return sendError(res, 409, 'Another account with this email already exists.');
      }
    }

    db.prepare(
      "UPDATE users SET full_name = ?, email = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(fullName, email, req.user.id);

    const updated = db
      .prepare(
        'SELECT id, full_name, email, role, account_status, created_at, updated_at FROM users WHERE id = ?'
      )
      .get(req.user.id);

    return sendSuccess(res, 200, 'Administrator account updated.', {
      user: {
        id: updated.id,
        role: updated.role,
        name: updated.full_name,
        email: updated.email,
        accountStatus: updated.account_status,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function listFreelancers(req, res, next) {
  try {
    const db = getDb();
    const { search = '', category = '', status = '' } = req.query;
    const whereClauses = ["u.role = 'freelancer'"];
    const params = [];

    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      whereClauses.push('(u.full_name LIKE ? OR u.email LIKE ? OR fp.professional_title LIKE ?)');
      params.push(q, q, q);
    }

    if (category && String(category).trim()) {
      const cat = resolveCategory(db, category);
      if (!cat) {
        return sendSuccess(res, 200, 'Freelancers fetched.', { freelancers: [] });
      }
      whereClauses.push('fp.category_id = ?');
      params.push(cat.id);
    }

    if (status && String(status).trim()) {
      whereClauses.push('u.account_status = ?');
      params.push(String(status).trim().toLowerCase());
    }

    const rows = db
      .prepare(`${ADMIN_FREELANCER_SELECT} WHERE ${whereClauses.join(' AND ')} ORDER BY fp.created_at DESC, fp.id DESC`)
      .all(...params);

    const ids = rows.map((r) => r.id);
    const skillsMap = fetchFreelancerSkillsMap(db, ids);
    const projectsMap = fetchProjectsForFreelancers(db, ids);

    const freelancers = rows.map((r) =>
      formatPrivateFreelancer(r, skillsMap.get(r.id) || [], projectsMap.get(r.id) || [])
    );

    return sendSuccess(res, 200, 'Freelancers fetched successfully.', { freelancers });
  } catch (err) {
    return next(err);
  }
}

function getFreelancerDetails(req, res, next) {
  try {
    const db = getDb();
    const profileId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return sendError(res, 404, 'Freelancer not found.');
    }

    const row = db.prepare(`${ADMIN_FREELANCER_SELECT} WHERE fp.id = ?`).get(profileId);
    if (!row) {
      return sendError(res, 404, 'Freelancer not found.');
    }

    const skillsMap = fetchFreelancerSkillsMap(db, [row.id]);
    const projectsMap = fetchProjectsForFreelancers(db, [row.id]);
    const freelancer = formatPrivateFreelancer(
      row,
      skillsMap.get(row.id) || [],
      projectsMap.get(row.id) || []
    );

    return sendSuccess(res, 200, 'Freelancer details fetched.', { freelancer });
  } catch (err) {
    return next(err);
  }
}

function updateFreelancerStatus(req, res, next) {
  try {
    const db = getDb();
    const profileId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return sendError(res, 404, 'Freelancer not found.');
    }

    const row = db.prepare(`${ADMIN_FREELANCER_SELECT} WHERE fp.id = ?`).get(profileId);
    if (!row) {
      return sendError(res, 404, 'Freelancer not found.');
    }

    const requestedStatus = req.body?.status ? String(req.body.status).trim().toLowerCase() : null;
    const nextStatus = requestedStatus || (row.account_status === 'blocked' ? 'active' : 'blocked');

    if (nextStatus !== 'active' && nextStatus !== 'blocked') {
      return sendError(res, 400, 'Account status must be "active" or "blocked".');
    }

    db.prepare("UPDATE users SET account_status = ?, updated_at = datetime('now') WHERE id = ?").run(
      nextStatus,
      row.user_id
    );

    const updated = db.prepare(`${ADMIN_FREELANCER_SELECT} WHERE fp.id = ?`).get(profileId);
    const skillsMap = fetchFreelancerSkillsMap(db, [updated.id]);
    const projectsMap = fetchProjectsForFreelancers(db, [updated.id]);

    return sendSuccess(
      res,
      200,
      nextStatus === 'blocked'
        ? `${updated.full_name} has been blocked.`
        : `${updated.full_name} has been unblocked.`,
      {
        freelancer: formatPrivateFreelancer(
          updated,
          skillsMap.get(updated.id) || [],
          projectsMap.get(updated.id) || []
        ),
      }
    );
  } catch (err) {
    return next(err);
  }
}

function deleteFreelancer(req, res, next) {
  try {
    const db = getDb();
    const profileId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return sendError(res, 404, 'Freelancer not found.');
    }

    const row = db.prepare(`${ADMIN_FREELANCER_SELECT} WHERE fp.id = ?`).get(profileId);
    if (!row) {
      return sendError(res, 404, 'Freelancer not found.');
    }

    const projectImages = db
      .prepare('SELECT project_image FROM portfolio_projects WHERE freelancer_id = ?')
      .all(profileId)
      .map((p) => p.project_image)
      .filter(Boolean);

    db.transaction(() => {
      db.prepare('DELETE FROM users WHERE id = ?').run(row.user_id);
    })();

    const filesToRemove = [row.profile_image, row.cover_image, ...projectImages];
    for (const filePath of filesToRemove) {
      deleteLocalUpload(filePath);
    }

    return sendSuccess(res, 200, `Freelancer "${row.full_name}" deleted permanently.`, {});
  } catch (err) {
    return next(err);
  }
}

function listClients(req, res, next) {
  try {
    const db = getDb();
    const { search = '', status = '' } = req.query;
    const whereClauses = ["role = 'client'"];
    const params = [];

    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      whereClauses.push('(full_name LIKE ? OR email LIKE ? OR location LIKE ?)');
      params.push(q, q, q);
    }

    if (status && String(status).trim()) {
      whereClauses.push('account_status = ?');
      params.push(String(status).trim().toLowerCase());
    }

    const rows = db
      .prepare(
        `SELECT id, full_name, email, phone, location, profile_image, account_status, created_at, updated_at
         FROM users
         WHERE ${whereClauses.join(' AND ')}
         ORDER BY created_at DESC, id DESC`
      )
      .all(...params);

    const clients = rows.map((row) =>
      formatClientRow(row, getClientPreferredCategories(db, row.id))
    );

    return sendSuccess(res, 200, 'Clients fetched successfully.', { clients });
  } catch (err) {
    return next(err);
  }
}

function getClientDetails(req, res, next) {
  try {
    const db = getDb();
    const clientId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(clientId) || clientId <= 0) {
      return sendError(res, 404, 'Client not found.');
    }

    const row = db
      .prepare(
        `SELECT id, full_name, email, phone, location, profile_image, account_status, created_at, updated_at
         FROM users WHERE id = ? AND role = 'client'`
      )
      .get(clientId);

    if (!row) {
      return sendError(res, 404, 'Client not found.');
    }

    return sendSuccess(res, 200, 'Client details fetched.', {
      client: formatClientRow(row, getClientPreferredCategories(db, row.id)),
    });
  } catch (err) {
    return next(err);
  }
}

function updateClientStatus(req, res, next) {
  try {
    const db = getDb();
    const clientId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(clientId) || clientId <= 0) {
      return sendError(res, 404, 'Client not found.');
    }

    const row = db
      .prepare(
        `SELECT id, full_name, email, phone, location, profile_image, account_status, created_at, updated_at
         FROM users WHERE id = ? AND role = 'client'`
      )
      .get(clientId);

    if (!row) {
      return sendError(res, 404, 'Client not found.');
    }

    const requestedStatus = req.body?.status ? String(req.body.status).trim().toLowerCase() : null;
    const nextStatus = requestedStatus || (row.account_status === 'blocked' ? 'active' : 'blocked');

    if (nextStatus !== 'active' && nextStatus !== 'blocked') {
      return sendError(res, 400, 'Account status must be "active" or "blocked".');
    }

    db.prepare("UPDATE users SET account_status = ?, updated_at = datetime('now') WHERE id = ?").run(
      nextStatus,
      clientId
    );

    const updated = db
      .prepare(
        `SELECT id, full_name, email, phone, location, profile_image, account_status, created_at, updated_at
         FROM users WHERE id = ?`
      )
      .get(clientId);

    return sendSuccess(
      res,
      200,
      nextStatus === 'blocked'
        ? `${updated.full_name} has been blocked.`
        : `${updated.full_name} has been unblocked.`,
      {
        client: formatClientRow(updated, getClientPreferredCategories(db, updated.id)),
      }
    );
  } catch (err) {
    return next(err);
  }
}

function deleteClient(req, res, next) {
  try {
    const db = getDb();
    const clientId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(clientId) || clientId <= 0) {
      return sendError(res, 404, 'Client not found.');
    }

    const row = db
      .prepare("SELECT id, full_name, profile_image FROM users WHERE id = ? AND role = 'client'")
      .get(clientId);

    if (!row) {
      return sendError(res, 404, 'Client not found.');
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(clientId);

    if (row.profile_image) {
      deleteLocalUpload(row.profile_image);
    }

    return sendSuccess(res, 200, `Client "${row.full_name}" deleted permanently.`, {});
  } catch (err) {
    return next(err);
  }
}

function listPortfolios(req, res, next) {
  try {
    const db = getDb();
    const { search = '', category = '' } = req.query;
    const whereClauses = ['1 = 1'];
    const params = [];

    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      whereClauses.push('(p.title LIKE ? OR u.full_name LIKE ?)');
      params.push(q, q);
    }

    if (category && String(category).trim()) {
      const cat = resolveCategory(db, category);
      if (!cat) {
        return sendSuccess(res, 200, 'Portfolios fetched.', { projects: [] });
      }
      whereClauses.push('p.category_id = ?');
      params.push(cat.id);
    }

    const rows = db
      .prepare(
        `SELECT p.id, p.freelancer_id, p.category_id, c.name AS category_name,
                p.title, p.description, p.project_image, p.project_url, p.completion_date,
                p.created_at, p.updated_at,
                u.full_name AS freelancer_name, fp.professional_title AS freelancer_title
         FROM portfolio_projects p
         INNER JOIN categories c ON c.id = p.category_id
         INNER JOIN freelancer_profiles fp ON fp.id = p.freelancer_id
         INNER JOIN users u ON u.id = fp.user_id
         WHERE ${whereClauses.join(' AND ')}
         ORDER BY p.created_at DESC, p.id DESC`
      )
      .all(...params);

    const skillsMap = fetchProjectSkillsMap(
      db,
      rows.map((r) => r.id)
    );
    const projects = rows.map((row) => formatProjectRow(row, skillsMap.get(row.id) || []));

    return sendSuccess(res, 200, 'Portfolio projects fetched.', { projects });
  } catch (err) {
    return next(err);
  }
}

function getPortfolioDetails(req, res, next) {
  try {
    const db = getDb();
    const projectId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    const row = db
      .prepare(
        `SELECT p.id, p.freelancer_id, p.category_id, c.name AS category_name,
                p.title, p.description, p.project_image, p.project_url, p.completion_date,
                p.created_at, p.updated_at,
                u.full_name AS freelancer_name, fp.professional_title AS freelancer_title
         FROM portfolio_projects p
         INNER JOIN categories c ON c.id = p.category_id
         INNER JOIN freelancer_profiles fp ON fp.id = p.freelancer_id
         INNER JOIN users u ON u.id = fp.user_id
         WHERE p.id = ?`
      )
      .get(projectId);

    if (!row) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    const skillsMap = fetchProjectSkillsMap(db, [row.id]);
    return sendSuccess(res, 200, 'Portfolio project details fetched.', {
      project: formatProjectRow(row, skillsMap.get(row.id) || []),
    });
  } catch (err) {
    return next(err);
  }
}

function deletePortfolio(req, res, next) {
  try {
    const db = getDb();
    const projectId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    const existing = db
      .prepare('SELECT id, title, project_image FROM portfolio_projects WHERE id = ?')
      .get(projectId);

    if (!existing) {
      return sendError(res, 404, 'Portfolio project not found.');
    }

    db.prepare('DELETE FROM portfolio_projects WHERE id = ?').run(projectId);

    if (existing.project_image) {
      deleteLocalUpload(existing.project_image);
    }

    return sendSuccess(res, 200, `Portfolio project "${existing.title}" removed.`, {});
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboardStats,
  updateAdminProfile,
  listFreelancers,
  getFreelancerDetails,
  updateFreelancerStatus,
  deleteFreelancer,
  listClients,
  getClientDetails,
  updateClientStatus,
  deleteClient,
  listPortfolios,
  getPortfolioDetails,
  deletePortfolio,
};
