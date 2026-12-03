require('dotenv').config();
const bcrypt = require('bcryptjs');
const { closeDb } = require('../config/database');
const { initializeDatabase } = require('../database/initialize');

/**
 * Optional demo seed script.
 * Inserts sample freelancer and client accounts only if they do not already exist.
 * Never invoked automatically by server startup.
 */
function run() {
  const db = initializeDatabase({ seedAdmin: true });
  const demoPasswordHash = bcrypt.hashSync('Demo@1234', 12);

  const getCategoryId = db.prepare('SELECT id FROM categories WHERE name = ?');
  const findUser = db.prepare('SELECT id FROM users WHERE email = ?');
  const insertUser = db.prepare(`
    INSERT INTO users (full_name, email, phone, password_hash, role, location, profile_image, account_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
  `);
  const insertProfile = db.prepare(`
    INSERT INTO freelancer_profiles (user_id, professional_title, category_id, bio, years_of_experience, availability_status, cover_image, website_url, services_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSkill = db.prepare('INSERT OR IGNORE INTO skills (name) VALUES (?)');
  const getSkillId = db.prepare('SELECT id FROM skills WHERE name = ?');
  const linkSkill = db.prepare(`
    INSERT OR IGNORE INTO freelancer_skills (freelancer_id, skill_id, proficiency_level)
    VALUES (?, ?, ?)
  `);
  const insertProject = db.prepare(`
    INSERT INTO portfolio_projects (freelancer_id, category_id, title, description, project_image, project_url, completion_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const linkProjectSkill = db.prepare(`
    INSERT OR IGNORE INTO portfolio_project_skills (project_id, skill_id)
    VALUES (?, ?)
  `);

  const demoFreelancers = [
    {
      name: 'Aarav Kulkarni',
      email: 'aarav.kulkarni@example.com',
      phone: '+1 (555) 010-2401',
      location: 'Bengaluru, India',
      title: 'Senior Frontend Architect',
      category: 'Web Development',
      years: 6,
      availability: 'Available',
      website: 'https://aaravkulkarni.example.com',
      bio: 'I build fast, accessible web platforms and editorial commerce interfaces with React, TypeScript, and clean design systems.',
      services: ['Custom React Web Applications', 'Design System Engineering', 'Frontend Performance Audits'],
      skills: [
        { name: 'React.js', level: 'Expert' },
        { name: 'JavaScript (ES6+)', level: 'Expert' },
        { name: 'CSS Architecture', level: 'Advanced' },
      ],
      projects: [
        {
          title: 'Kala Minimalist Furniture Storefront',
          description: 'Editorial e-commerce showcase with instant category filtering, lookbook grids, and sub-second page transitions.',
          projectUrl: 'https://kala-demo.example.com',
          completionDate: '2026-02-14',
          skills: ['React.js', 'CSS Grid', 'REST API'],
        },
      ],
    },
    {
      name: 'Meera Nair',
      email: 'meera.nair@example.com',
      phone: '+1 (555) 010-2402',
      location: 'Mumbai, India',
      title: 'Product Designer & Design Systems Lead',
      category: 'UI/UX Design',
      years: 5,
      availability: 'Available',
      website: 'https://meeranair.example.com',
      bio: 'Crafting calm, intuitive digital products and research-backed interfaces for SaaS and editorial brands.',
      services: ['Product UI/UX Design', 'Figma Design Systems', 'Usability Testing'],
      skills: [
        { name: 'Figma', level: 'Expert' },
        { name: 'Design Systems', level: 'Expert' },
        { name: 'User Research', level: 'Advanced' },
      ],
      projects: [
        {
          title: 'Veda Health Patient Portal',
          description: 'End-to-end appointment discovery and medical record interface focused on clarity and accessibility.',
          projectUrl: 'https://veda-demo.example.com',
          completionDate: '2026-01-20',
          skills: ['Figma', 'Design Systems', 'Prototyping'],
        },
      ],
    },
  ];

  const seedTx = db.transaction(() => {
    for (const f of demoFreelancers) {
      if (findUser.get(f.email)) continue;
      const cat = getCategoryId.get(f.category);
      if (!cat) continue;

      const uRes = insertUser.run(f.name, f.email, f.phone, demoPasswordHash, 'freelancer', f.location, '');
      const userId = Number(uRes.lastInsertRowid);
      const pRes = insertProfile.run(
        userId,
        f.title,
        cat.id,
        f.bio,
        f.years,
        f.availability,
        '',
        f.website,
        JSON.stringify(f.services)
      );
      const freelancerId = Number(pRes.lastInsertRowid);

      for (const sk of f.skills) {
        insertSkill.run(sk.name);
        const skRow = getSkillId.get(sk.name);
        if (skRow) linkSkill.run(freelancerId, skRow.id, sk.level);
      }

      for (const proj of f.projects) {
        const projRes = insertProject.run(
          freelancerId,
          cat.id,
          proj.title,
          proj.description,
          '',
          proj.projectUrl,
          proj.completionDate
        );
        const projectId = Number(projRes.lastInsertRowid);
        for (const tech of proj.skills) {
          insertSkill.run(tech);
          const skRow = getSkillId.get(tech);
          if (skRow) linkProjectSkill.run(projectId, skRow.id);
        }
      }
    }

    if (!findUser.get('nadia.kapoor@example.com')) {
      const cRes = insertUser.run(
        'Nadia Kapoor',
        'nadia.kapoor@example.com',
        '+1 (555) 018-9001',
        demoPasswordHash,
        'client',
        'New Delhi, India',
        ''
      );
      const clientId = Number(cRes.lastInsertRowid);
      const webCat = getCategoryId.get('Web Development');
      const uiCat = getCategoryId.get('UI/UX Design');
      const insertPref = db.prepare('INSERT OR IGNORE INTO client_preferred_categories (user_id, category_id) VALUES (?, ?)');
      if (webCat) insertPref.run(clientId, webCat.id);
      if (uiCat) insertPref.run(clientId, uiCat.id);
    }
  });

  seedTx();
  console.log('Optional demo accounts seeded (if not already present).');
  closeDb();
}

run();
