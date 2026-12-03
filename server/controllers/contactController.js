const { getDb } = require('../config/database');
const { sendError, sendSuccess } = require('../utils/response');

function submitContactMessage(req, res, next) {
  try {
    const db = getDb();
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const subject = String(req.body.subject || '').trim();
    const message = String(req.body.message || '').trim();

    const result = db
      .prepare(
        `INSERT INTO contact_messages (name, email, subject, message, status)
         VALUES (?, ?, ?, ?, 'unread')`
      )
      .run(name, email, subject, message);

    const created = db
      .prepare('SELECT id, name, email, subject, message, status, created_at FROM contact_messages WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    return sendSuccess(res, 201, 'Your message has been received. Thank you for contacting us.', {
      contactMessage: {
        id: created.id,
        name: created.name,
        email: created.email,
        subject: created.subject,
        message: created.message,
        status: created.status,
        createdAt: created.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function listContactMessages(req, res, next) {
  try {
    const db = getDb();
    const statusFilter = req.query.status ? String(req.query.status).trim().toLowerCase() : '';

    let rows;
    if (statusFilter === 'unread' || statusFilter === 'read') {
      rows = db
        .prepare(
          `SELECT id, name, email, subject, message, status, created_at
           FROM contact_messages
           WHERE status = ?
           ORDER BY created_at DESC, id DESC`
        )
        .all(statusFilter);
    } else {
      rows = db
        .prepare(
          `SELECT id, name, email, subject, message, status, created_at
           FROM contact_messages
           ORDER BY created_at DESC, id DESC`
        )
        .all();
    }

    const unreadCount = Number(
      db.prepare("SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'unread'").get()
        ?.count || 0
    );

    const messages = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      subject: row.subject,
      message: row.message,
      status: row.status,
      createdAt: row.created_at,
    }));

    return sendSuccess(res, 200, 'Contact messages fetched successfully.', {
      messages,
      unreadCount,
    });
  } catch (err) {
    return next(err);
  }
}

function updateContactMessageStatus(req, res, next) {
  try {
    const db = getDb();
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendError(res, 404, 'Contact message not found.');
    }

    const existing = db
      .prepare('SELECT id, status FROM contact_messages WHERE id = ?')
      .get(id);
    if (!existing) {
      return sendError(res, 404, 'Contact message not found.');
    }

    const nextStatus = req.body.status
      ? String(req.body.status).trim().toLowerCase()
      : existing.status === 'unread'
        ? 'read'
        : 'unread';

    if (nextStatus !== 'read' && nextStatus !== 'unread') {
      return sendError(res, 400, 'Status must be either "read" or "unread".');
    }

    db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(nextStatus, id);

    const updated = db
      .prepare('SELECT id, name, email, subject, message, status, created_at FROM contact_messages WHERE id = ?')
      .get(id);

    return sendSuccess(res, 200, `Message marked as ${nextStatus}.`, {
      contactMessage: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        subject: updated.subject,
        message: updated.message,
        status: updated.status,
        createdAt: updated.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function deleteContactMessage(req, res, next) {
  try {
    const db = getDb();
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendError(res, 404, 'Contact message not found.');
    }

    const result = db.prepare('DELETE FROM contact_messages WHERE id = ?').run(id);
    if (result.changes === 0) {
      return sendError(res, 404, 'Contact message not found.');
    }

    return sendSuccess(res, 200, 'Contact message deleted successfully.', {});
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  submitContactMessage,
  listContactMessages,
  updateContactMessageStatus,
  deleteContactMessage,
};
