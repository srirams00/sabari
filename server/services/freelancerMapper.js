const { normalizeSkillName } = require('../utils/validators');

function parseServices(servicesJson) {
  try {
    const parsed = JSON.parse(servicesJson || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatAccountStatusLabel(accountStatus) {
  return String(accountStatus || '').toLowerCase() === 'blocked' ? 'Blocked' : 'Active';
}

function resolveCategory(db, categoryInput) {
  if (categoryInput === undefined || categoryInput === null || categoryInput === '') {
    return null;
  }
  const asNum = Number(categoryInput);
  if (Number.isInteger(asNum) && asNum > 0 && String(categoryInput).trim() === String(asNum)) {
    return db.prepare('SELECT id, name, description FROM categories WHERE id = ?').get(asNum) || null;
  }
  return (
    db
      .prepare('SELECT id, name, description FROM categories WHERE name = ? COLLATE NOCASE')
      .get(String(categoryInput).trim()) || null
  );
}

function getOrCreateSkillId(db, rawName) {
  const normalized = normalizeSkillName(rawName);
  if (!normalized) return null;

  const existing = db
    .prepare('SELECT id, name FROM skills WHERE name = ? COLLATE NOCASE')
    .get(normalized);
  if (existing) return existing.id;

  const res = db.prepare('INSERT INTO skills (name) VALUES (?)').run(normalized);
  return Number(res.lastInsertRowid);
}

function fetchFreelancerSkillsMap(db, freelancerIds) {
  const map = new Map();
  if (!freelancerIds.length) return map;

  const placeholders = freelancerIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT fs.id, fs.freelancer_id, fs.skill_id, fs.proficiency_level, s.name
       FROM freelancer_skills fs
       INNER JOIN skills s ON s.id = fs.skill_id
       WHERE fs.freelancer_id IN (${placeholders})
       ORDER BY fs.created_at ASC, fs.id ASC`
    )
    .all(...freelancerIds);

  for (const row of rows) {
    if (!map.has(row.freelancer_id)) map.set(row.freelancer_id, []);
    map.get(row.freelancer_id).push({
      id: row.id,
      skillId: row.skill_id,
      name: row.name,
      level: row.proficiency_level,
    });
  }
  return map;
}

function fetchProjectsForFreelancers(db, freelancerIds) {
  const map = new Map();
  if (!freelancerIds.length) return map;

  const placeholders = freelancerIds.map(() => '?').join(', ');
  const projectRows = db
    .prepare(
      `SELECT p.id, p.freelancer_id, p.category_id, c.name AS category_name,
              p.title, p.description, p.project_image, p.project_url, p.completion_date,
              p.created_at, p.updated_at,
              u.full_name AS freelancer_name, fp.professional_title AS freelancer_title
       FROM portfolio_projects p
       INNER JOIN categories c ON c.id = p.category_id
       INNER JOIN freelancer_profiles fp ON fp.id = p.freelancer_id
       INNER JOIN users u ON u.id = fp.user_id
       WHERE p.freelancer_id IN (${placeholders})
       ORDER BY p.created_at DESC, p.id DESC`
    )
    .all(...freelancerIds);

  const projectIds = projectRows.map((p) => p.id);
  const projectSkillsMap = fetchProjectSkillsMap(db, projectIds);

  for (const row of projectRows) {
    if (!map.has(row.freelancer_id)) map.set(row.freelancer_id, []);
    map.get(row.freelancer_id).push(formatProjectRow(row, projectSkillsMap.get(row.id) || []));
  }
  return map;
}

function fetchProjectSkillsMap(db, projectIds) {
  const map = new Map();
  if (!projectIds.length) return map;

  const placeholders = projectIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT pps.project_id, s.id AS skill_id, s.name
       FROM portfolio_project_skills pps
       INNER JOIN skills s ON s.id = pps.skill_id
       WHERE pps.project_id IN (${placeholders})
       ORDER BY pps.id ASC`
    )
    .all(...projectIds);

  for (const row of rows) {
    if (!map.has(row.project_id)) map.set(row.project_id, []);
    map.get(row.project_id).push(row.name);
  }
  return map;
}

function formatProjectRow(row, skills = []) {
  return {
    id: row.id,
    freelancerId: row.freelancer_id,
    freelancerName: row.freelancer_name || undefined,
    freelancerTitle: row.freelancer_title || undefined,
    categoryId: row.category_id,
    category: row.category_name,
    title: row.title,
    description: row.description,
    image: row.project_image || '',
    projectUrl: row.project_url || '',
    completionDate: row.completion_date || '',
    skills,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function formatPublicFreelancer(row, skills = [], projects = []) {
  return {
    id: row.id,
    name: row.full_name,
    title: row.professional_title,
    categoryId: row.category_id,
    category: row.category_name,
    location: row.location || '',
    experienceYears: Number(row.years_of_experience || 0),
    availability: row.availability_status,
    about: row.bio || '',
    services: parseServices(row.services_json),
    avatar: row.profile_image || '',
    coverImage: row.cover_image || '',
    website: row.website_url || '',
    joinedAt: row.created_at,
    skills,
    projects,
  };
}

function formatPrivateFreelancer(row, skills = [], projects = []) {
  return {
    ...formatPublicFreelancer(row, skills, projects),
    userId: row.user_id,
    email: row.email,
    phone: row.phone || '',
    status: formatAccountStatusLabel(row.account_status),
    accountStatus: row.account_status,
    updatedAt: row.updated_at,
  };
}

function formatClientRow(row, preferredCategories = []) {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    phone: row.phone || '',
    location: row.location || '',
    avatar: row.profile_image || '',
    status: formatAccountStatusLabel(row.account_status),
    accountStatus: row.account_status,
    preferredCategories,
    joinedAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = {
  parseServices,
  formatAccountStatusLabel,
  resolveCategory,
  getOrCreateSkillId,
  fetchFreelancerSkillsMap,
  fetchProjectsForFreelancers,
  fetchProjectSkillsMap,
  formatProjectRow,
  formatPublicFreelancer,
  formatPrivateFreelancer,
  formatClientRow,
};
