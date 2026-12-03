const { getDb } = require('../config/database');
const {
  fetchFreelancerSkillsMap,
  getOrCreateSkillId,
} = require('../services/freelancerMapper');
const { sendError, sendSuccess } = require('../utils/response');
const { normalizeSkillName } = require('../utils/validators');

const VALID_PROFICIENCY = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

function listAllSkills(_req, res, next) {
  try {
    const db = getDb();
    const skills = db
      .prepare('SELECT id, name, created_at FROM skills ORDER BY name COLLATE NOCASE ASC')
      .all();
    return sendSuccess(res, 200, 'Skills fetched successfully.', { skills });
  } catch (err) {
    return next(err);
  }
}

function getMySkills(req, res, next) {
  try {
    const db = getDb();
    const freelancerId = req.user.freelancerId;
    if (!freelancerId) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const map = fetchFreelancerSkillsMap(db, [freelancerId]);
    const skills = map.get(freelancerId) || [];
    return sendSuccess(res, 200, 'Freelancer skills fetched successfully.', { skills });
  } catch (err) {
    return next(err);
  }
}

function addMySkill(req, res, next) {
  try {
    const db = getDb();
    const freelancerId = req.user.freelancerId;
    if (!freelancerId) {
      return sendError(res, 404, 'Freelancer profile not found.');
    }

    const normalizedName = normalizeSkillName(req.body.name);
    const level = String(req.body.level || req.body.proficiency_level || 'Intermediate').trim();

    if (!normalizedName || normalizedName.length < 2) {
      return sendError(res, 400, 'Skill name must be at least 2 characters.');
    }
    if (!VALID_PROFICIENCY.includes(level)) {
      return sendError(
        res,
        400,
        `Proficiency level must be one of: ${VALID_PROFICIENCY.join(', ')}.`
      );
    }

    const createdId = db.transaction(() => {
      const skillId = getOrCreateSkillId(db, normalizedName);
      const duplicate = db
        .prepare('SELECT id FROM freelancer_skills WHERE freelancer_id = ? AND skill_id = ?')
        .get(freelancerId, skillId);

      if (duplicate) {
        return null;
      }

      const resInsert = db
        .prepare(
          `INSERT INTO freelancer_skills (freelancer_id, skill_id, proficiency_level)
           VALUES (?, ?, ?)`
        )
        .run(freelancerId, skillId, level);

      return Number(resInsert.lastInsertRowid);
    })();

    if (!createdId) {
      return sendError(res, 409, 'This skill is already listed on your profile.');
    }

    const skills = fetchFreelancerSkillsMap(db, [freelancerId]).get(freelancerId) || [];
    return sendSuccess(res, 201, 'Skill added to your profile.', { skills });
  } catch (err) {
    return next(err);
  }
}

function updateMySkill(req, res, next) {
  try {
    const db = getDb();
    const freelancerId = req.user.freelancerId;
    const linkId = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(linkId) || linkId <= 0) {
      return sendError(res, 404, 'Skill record not found.');
    }

    const existing = db
      .prepare(
        `SELECT fs.id, fs.freelancer_id, fs.skill_id, fs.proficiency_level, s.name
         FROM freelancer_skills fs
         INNER JOIN skills s ON s.id = fs.skill_id
         WHERE fs.id = ?`
      )
      .get(linkId);

    if (!existing) {
      return sendError(res, 404, 'Skill record not found.');
    }
    if (existing.freelancer_id !== freelancerId) {
      return sendError(res, 403, 'You can only modify your own skills.');
    }

    const normalizedName =
      req.body.name !== undefined ? normalizeSkillName(req.body.name) : existing.name;
    const level =
      req.body.level !== undefined || req.body.proficiency_level !== undefined
        ? String(req.body.level || req.body.proficiency_level).trim()
        : existing.proficiency_level;

    if (!normalizedName || normalizedName.length < 2) {
      return sendError(res, 400, 'Skill name must be at least 2 characters.');
    }
    if (!VALID_PROFICIENCY.includes(level)) {
      return sendError(
        res,
        400,
        `Proficiency level must be one of: ${VALID_PROFICIENCY.join(', ')}.`
      );
    }

    const conflict = db.transaction(() => {
      const targetSkillId = getOrCreateSkillId(db, normalizedName);
      const duplicate = db
        .prepare(
          'SELECT id FROM freelancer_skills WHERE freelancer_id = ? AND skill_id = ? AND id != ?'
        )
        .get(freelancerId, targetSkillId, linkId);

      if (duplicate) {
        return true;
      }

      db.prepare(
        'UPDATE freelancer_skills SET skill_id = ?, proficiency_level = ? WHERE id = ?'
      ).run(targetSkillId, level, linkId);
      return false;
    })();

    if (conflict) {
      return sendError(res, 409, 'This skill is already listed on your profile.');
    }

    const skills = fetchFreelancerSkillsMap(db, [freelancerId]).get(freelancerId) || [];
    return sendSuccess(res, 200, 'Skill updated successfully.', { skills });
  } catch (err) {
    return next(err);
  }
}

function deleteMySkill(req, res, next) {
  try {
    const db = getDb();
    const freelancerId = req.user.freelancerId;
    const linkId = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(linkId) || linkId <= 0) {
      return sendError(res, 404, 'Skill record not found.');
    }

    const existing = db
      .prepare('SELECT id, freelancer_id FROM freelancer_skills WHERE id = ?')
      .get(linkId);

    if (!existing) {
      return sendError(res, 404, 'Skill record not found.');
    }
    if (existing.freelancer_id !== freelancerId) {
      return sendError(res, 403, 'You can only remove your own skills.');
    }

    db.prepare('DELETE FROM freelancer_skills WHERE id = ?').run(linkId);
    const skills = fetchFreelancerSkillsMap(db, [freelancerId]).get(freelancerId) || [];
    return sendSuccess(res, 200, 'Skill removed from your profile.', { skills });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listAllSkills,
  getMySkills,
  addMySkill,
  updateMySkill,
  deleteMySkill,
};
