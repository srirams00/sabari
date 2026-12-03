const { getDb } = require('../config/database');
const { sendError, sendSuccess } = require('../utils/response');

function listCategories(_req, res, next) {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT c.id, c.name, c.description, c.image_url, c.created_at, c.updated_at,
                COUNT(DISTINCT CASE WHEN u.account_status = 'active' THEN fp.id END) AS active_freelancers,
                COUNT(DISTINCT fp.id) AS total_freelancers,
                COUNT(DISTINCT p.id) AS total_projects
         FROM categories c
         LEFT JOIN freelancer_profiles fp ON fp.category_id = c.id
         LEFT JOIN users u ON u.id = fp.user_id
         LEFT JOIN portfolio_projects p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY c.id ASC`
      )
      .all();

    const categories = rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description || '',
      imageUrl: row.image_url || '',
      freelancerCount: Number(row.active_freelancers || 0),
      totalFreelancers: Number(row.total_freelancers || 0),
      projectCount: Number(row.total_projects || 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    return sendSuccess(res, 200, 'Categories fetched successfully.', { categories });
  } catch (err) {
    return next(err);
  }
}

function createCategory(req, res, next) {
  try {
    const db = getDb();
    const name = String(req.body.name || '').trim();
    const description =
      String(req.body.description || '').trim() ||
      'Independent specialists in this domain.';
    const imageUrl = String(req.body.imageUrl || req.body.image_url || '').trim();

    const existing = db
      .prepare('SELECT id FROM categories WHERE name = ? COLLATE NOCASE')
      .get(name);
    if (existing) {
      return sendError(res, 409, 'A category with this name already exists.');
    }

    const resInsert = db
      .prepare('INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)')
      .run(name, description, imageUrl);

    const created = db
      .prepare('SELECT id, name, description, image_url, created_at, updated_at FROM categories WHERE id = ?')
      .get(Number(resInsert.lastInsertRowid));

    return sendSuccess(res, 201, 'Category created successfully.', {
      category: {
        id: created.id,
        name: created.name,
        description: created.description,
        imageUrl: created.image_url,
        freelancerCount: 0,
        totalFreelancers: 0,
        projectCount: 0,
        createdAt: created.created_at,
        updatedAt: created.updated_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function updateCategory(req, res, next) {
  try {
    const db = getDb();
    const categoryId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return sendError(res, 404, 'Category not found.');
    }

    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(categoryId);
    if (!existing) {
      return sendError(res, 404, 'Category not found.');
    }

    const nextName = req.body.name !== undefined ? String(req.body.name).trim() : existing.name;
    const nextDescription =
      req.body.description !== undefined
        ? String(req.body.description).trim()
        : existing.description;
    const nextImageUrl =
      req.body.imageUrl !== undefined || req.body.image_url !== undefined
        ? String(req.body.imageUrl ?? req.body.image_url ?? '').trim()
        : existing.image_url;

    const duplicate = db
      .prepare('SELECT id FROM categories WHERE name = ? COLLATE NOCASE AND id != ?')
      .get(nextName, categoryId);
    if (duplicate) {
      return sendError(res, 409, 'Another category with this name already exists.');
    }

    db.prepare(
      `UPDATE categories
       SET name = ?, description = ?, image_url = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(nextName, nextDescription, nextImageUrl, categoryId);

    const updated = db
      .prepare('SELECT id, name, description, image_url, created_at, updated_at FROM categories WHERE id = ?')
      .get(categoryId);

    return sendSuccess(res, 200, 'Category updated successfully.', {
      category: {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        imageUrl: updated.image_url,
        createdAt: updated.created_at,
        updatedAt: updated.updated_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function deleteCategory(req, res, next) {
  try {
    const db = getDb();
    const categoryId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return sendError(res, 404, 'Category not found.');
    }

    const existing = db.prepare('SELECT id, name FROM categories WHERE id = ?').get(categoryId);
    if (!existing) {
      return sendError(res, 404, 'Category not found.');
    }

    const freelancerCount = Number(
      db.prepare('SELECT COUNT(*) AS count FROM freelancer_profiles WHERE category_id = ?').get(categoryId)?.count || 0
    );
    const projectCount = Number(
      db.prepare('SELECT COUNT(*) AS count FROM portfolio_projects WHERE category_id = ?').get(categoryId)?.count || 0
    );

    const reassignToId = req.body?.reassignToCategoryId || req.query?.reassignToCategoryId;

    if ((freelancerCount > 0 || projectCount > 0) && !reassignToId) {
      return sendError(
        res,
        409,
        `Cannot delete "${existing.name}" because ${freelancerCount} freelancer(s) and ${projectCount} project(s) are currently assigned to it.`
      );
    }

    db.transaction(() => {
      if (reassignToId) {
        const targetId = Number.parseInt(reassignToId, 10);
        if (!Number.isInteger(targetId) || targetId <= 0 || targetId === categoryId) {
          throw Object.assign(new Error('Invalid target category for reassignment.'), {
            statusCode: 400,
            isOperational: true,
          });
        }
        const targetCat = db.prepare('SELECT id FROM categories WHERE id = ?').get(targetId);
        if (!targetCat) {
          throw Object.assign(new Error('Target reassignment category not found.'), {
            statusCode: 404,
            isOperational: true,
          });
        }
        db.prepare('UPDATE freelancer_profiles SET category_id = ? WHERE category_id = ?').run(
          targetId,
          categoryId
        );
        db.prepare('UPDATE portfolio_projects SET category_id = ? WHERE category_id = ?').run(
          targetId,
          categoryId
        );
      }

      db.prepare('DELETE FROM categories WHERE id = ?').run(categoryId);
    })();

    return sendSuccess(res, 200, `Category "${existing.name}" deleted successfully.`, {});
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
