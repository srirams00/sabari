const { after, before, describe, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const jwt = require('jsonwebtoken');

// Configure isolated test environment BEFORE loading app/db modules
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-test-'));
const tempDbPath = path.join(tempDir, 'test-freelanceconnect.db');

process.env.NODE_ENV = 'test';
process.env.DATABASE_PATH = tempDbPath;
process.env.JWT_SECRET = 'test_jwt_secret_key_for_automated_suite_123456';
process.env.JWT_EXPIRE = '1d';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.ADMIN_NAME = 'Test Admin';
process.env.ADMIN_EMAIL = 'admin-test@example.com';
process.env.ADMIN_PASSWORD = 'AdminTestPassword@123';

const { createApp } = require('../app');
const { closeDb, SERVER_ROOT } = require('../config/database');
const { initializeDatabase, seedAdminFromEnv } = require('../database/initialize');

// Minimal valid 1x1 PNG binary
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

// Minimal valid JPEG header + EOI
const VALID_JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9,
]);

function createCookieJar() {
  const store = new Map();
  return {
    capture(res) {
      const setCookies =
        typeof res.headers.getSetCookie === 'function'
          ? res.headers.getSetCookie()
          : [];
      for (const raw of setCookies) {
        const [pair] = raw.split(';');
        const eqIdx = pair.indexOf('=');
        if (eqIdx === -1) continue;
        const name = pair.slice(0, eqIdx).trim();
        const val = pair.slice(eqIdx + 1).trim();
        if (!val) store.delete(name);
        else store.set(name, val);
      }
    },
    header() {
      return Array.from(store.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join('; ');
    },
    get(name) {
      return store.get(name) || '';
    },
    set(name, val) {
      store.set(name, val);
    },
  };
}

async function apiCall(baseUrl, jar, urlPath, { method = 'GET', body, headers = {}, includeCsrf = true } = {}) {
  const reqHeaders = { ...headers };
  if (jar) {
    const cookieStr = jar.header();
    if (cookieStr) reqHeaders.Cookie = cookieStr;
    if (includeCsrf && !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) {
      const csrf = jar.get('fc_csrf_token');
      if (csrf) reqHeaders['X-CSRF-Token'] = csrf;
    }
  }

  let fetchBody;
  if (body instanceof FormData) {
    fetchBody = body;
  } else if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json';
    fetchBody = JSON.stringify(body);
  }

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: reqHeaders,
    body: fetchBody,
  });

  if (jar) jar.capture(res);
  const json = await res.json().catch(() => null);
  return { status: res.status, headers: res.headers, json };
}

describe('FreelanceConnect Full Backend & Security Test Suite', () => {
  let server;
  let baseUrl;
  const uploadedFilesToCleanup = [];

  before(async () => {
    initializeDatabase({ dbPath: tempDbPath, seedAdmin: true });
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    closeDb();
    for (const rel of uploadedFilesToCleanup) {
      const full = path.join(SERVER_ROOT, rel.replace(/^\/+/, ''));
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test('Health check and idempotent category/admin seeding', async () => {
    const res = await apiCall(baseUrl, null, '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.database, 'connected');

    const catRes = await apiCall(baseUrl, null, '/api/categories');
    assert.equal(catRes.status, 200);
    assert.equal(catRes.json.data.categories.length, 10);

    // Re-running init and seedAdmin must not duplicate categories or admin
    const db = initializeDatabase({ dbPath: tempDbPath, seedAdmin: true });
    const secondSeed = seedAdminFromEnv(db);
    assert.equal(secondSeed.created, false);

    const catRes2 = await apiCall(baseUrl, null, '/api/categories');
    assert.equal(catRes2.json.data.categories.length, 10);
  });

  test('Freelancer registration, duplicate prevention, profile, skills, images, and portfolio lifecycle', async () => {
    const flJar = createCookieJar();

    // Register Freelancer A
    const reg = await apiCall(baseUrl, flJar, '/api/auth/register/freelancer', {
      method: 'POST',
      body: {
        name: 'Aarav Tester',
        email: 'aarav.tester@example.com',
        phone: '+1 (555) 111-2233',
        location: 'Bengaluru, India',
        category: 'Web Development',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.json.data.user.role, 'freelancer');
    const freelancerProfileId = reg.json.data.user.freelancerId;
    assert.ok(freelancerProfileId > 0);

    // Duplicate email prevention
    const dup = await apiCall(baseUrl, createCookieJar(), '/api/auth/register/freelancer', {
      method: 'POST',
      body: {
        name: 'Aarav Duplicate',
        email: 'aarav.tester@example.com',
        phone: '+1 (555) 111-2299',
        location: 'Pune, India',
        category: 'Web Development',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      },
    });
    assert.equal(dup.status, 409);

    // Mass-assignment attempt on profile update (attempting to elevate role)
    const updateProf = await apiCall(baseUrl, flJar, '/api/freelancers/me', {
      method: 'PUT',
      body: {
        title: 'Senior Full-Stack Engineer',
        about: 'Building high-reliability React and Node.js applications for clients worldwide.',
        experienceYears: 5,
        availability: 'Available',
        website: 'https://aaravtester.example.com',
        services: ['React Apps', 'Express APIs'],
        role: 'admin',
        account_status: 'blocked',
      },
    });
    assert.equal(updateProf.status, 200);
    assert.equal(updateProf.json.data.profile.title, 'Senior Full-Stack Engineer');

    // Verify role was NOT modified
    const meCheck = await apiCall(baseUrl, flJar, '/api/auth/me');
    assert.equal(meCheck.status, 200);
    assert.equal(meCheck.json.data.user.role, 'freelancer');

    // Add skills and verify duplicate skill prevention (case-insensitive)
    const addSk1 = await apiCall(baseUrl, flJar, '/api/freelancers/me/skills', {
      method: 'POST',
      body: { name: 'React.js', level: 'Expert' },
    });
    assert.equal(addSk1.status, 201);
    assert.equal(addSk1.json.data.skills.length, 1);

    const dupSk = await apiCall(baseUrl, flJar, '/api/freelancers/me/skills', {
      method: 'POST',
      body: { name: '  react.js ', level: 'Intermediate' },
    });
    assert.equal(dupSk.status, 409);

    const addSk2 = await apiCall(baseUrl, flJar, '/api/freelancers/me/skills', {
      method: 'POST',
      body: { name: 'Node.js', level: 'Advanced' },
    });
    assert.equal(addSk2.status, 201);
    const nodeSkillId = addSk2.json.data.skills.find((s) => s.name === 'Node.js').id;

    const updSk = await apiCall(baseUrl, flJar, `/api/freelancers/me/skills/${nodeSkillId}`, {
      method: 'PUT',
      body: { name: 'Node.js', level: 'Expert' },
    });
    assert.equal(updSk.status, 200);
    assert.equal(updSk.json.data.skills.find((s) => s.id === nodeSkillId).level, 'Expert');

    // Upload profile image (PNG)
    const profForm = new FormData();
    profForm.append('image', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'avatar.png');
    const profImgRes = await apiCall(baseUrl, flJar, '/api/freelancers/me/profile-image', {
      method: 'POST',
      body: profForm,
    });
    assert.equal(profImgRes.status, 200);
    const uploadedProfileImg = profImgRes.json.data.imageUrl;
    assert.ok(uploadedProfileImg.startsWith('/uploads/profiles/'));
    uploadedFilesToCleanup.push(uploadedProfileImg);

    // Verify uploaded image is served statically
    const imgFetch = await fetch(`${baseUrl}${uploadedProfileImg}`);
    assert.equal(imgFetch.status, 200);

    // Reject invalid/spoofed executable upload
    const badForm = new FormData();
    badForm.append(
      'image',
      new Blob([Buffer.from('MZ_FAKE_EXE_PAYLOAD_NOT_AN_IMAGE')], { type: 'image/png' }),
      'malware.png'
    );
    const badUploadRes = await apiCall(baseUrl, flJar, '/api/freelancers/me/cover-image', {
      method: 'POST',
      body: badForm,
    });
    assert.equal(badUploadRes.status, 400);

    // Create portfolio project with PNG image
    const projForm = new FormData();
    projForm.append('title', 'Editorial Storefront Platform');
    projForm.append('category', 'Web Development');
    projForm.append(
      'description',
      'Designed and built a high-speed editorial storefront with SQLite and React.'
    );
    projForm.append('skills', JSON.stringify(['React.js', 'SQLite']));
    projForm.append('projectUrl', 'https://storefront.example.com');
    projForm.append('completionDate', '2026-06-01');
    projForm.append('image', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'project.png');

    const createProj = await apiCall(baseUrl, flJar, '/api/portfolios', {
      method: 'POST',
      body: projForm,
    });
    assert.equal(createProj.status, 201);
    const projectId = createProj.json.data.project.id;
    const firstProjImage = createProj.json.data.project.image;
    assert.ok(firstProjImage.startsWith('/uploads/portfolios/'));

    // Replace project image with JPEG and verify old image is deleted from disk
    const editForm = new FormData();
    editForm.append('title', 'Editorial Storefront v2');
    editForm.append('image', new Blob([VALID_JPEG_BUFFER], { type: 'image/jpeg' }), 'project2.jpg');
    const editProj = await apiCall(baseUrl, flJar, `/api/portfolios/${projectId}`, {
      method: 'PUT',
      body: editForm,
    });
    assert.equal(editProj.status, 200);
    const secondProjImage = editProj.json.data.project.image;
    assert.notEqual(secondProjImage, firstProjImage);
    assert.equal(
      fs.existsSync(path.join(SERVER_ROOT, firstProjImage.replace(/^\/+/, ''))),
      false
    );
    uploadedFilesToCleanup.push(secondProjImage);

    // Dashboard stats check
    const dash = await apiCall(baseUrl, flJar, '/api/freelancers/me/dashboard');
    assert.equal(dash.status, 200);
    assert.equal(dash.json.data.projectCount, 1);
    assert.equal(dash.json.data.skillCount, 2);
    assert.ok(dash.json.data.profileCompletion >= 80);

    // Delete skill
    const delSk = await apiCall(baseUrl, flJar, `/api/freelancers/me/skills/${nodeSkillId}`, {
      method: 'DELETE',
    });
    assert.equal(delSk.status, 200);
    assert.equal(delSk.json.data.skills.length, 1);

    // Security: Freelancer B cannot edit or delete Freelancer A's project
    const flBJar = createCookieJar();
    const regB = await apiCall(baseUrl, flBJar, '/api/auth/register/freelancer', {
      method: 'POST',
      body: {
        name: 'Other Freelancer',
        email: 'other.fl@example.com',
        phone: '+1 (555) 222-3344',
        location: 'Delhi, India',
        category: 'UI/UX Design',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      },
    });
    assert.equal(regB.status, 201);

    const unauthEdit = await apiCall(baseUrl, flBJar, `/api/portfolios/${projectId}`, {
      method: 'PUT',
      body: { title: 'Hacked Title' },
    });
    assert.equal(unauthEdit.status, 403);

    const unauthDel = await apiCall(baseUrl, flBJar, `/api/portfolios/${projectId}`, {
      method: 'DELETE',
    });
    assert.equal(unauthDel.status, 403);
  });

  test('Client discovery, privacy protection, direct contact access, and security checks', async () => {
    const publicList = await apiCall(
      baseUrl,
      null,
      '/api/freelancers?search=Aarav&category=Web+Development&availability=Available&page=1&limit=12'
    );
    assert.equal(publicList.status, 200);
    assert.equal(publicList.json.data.items.length, 1);
    const listed = publicList.json.data.items[0];

    // Public endpoints must NEVER expose email, phone, or password_hash
    assert.equal(listed.email, undefined);
    assert.equal(listed.phone, undefined);
    assert.equal(listed.password_hash, undefined);

    const publicSingle = await apiCall(baseUrl, null, `/api/freelancers/${listed.id}`);
    assert.equal(publicSingle.status, 200);
    assert.equal(publicSingle.json.data.freelancer.email, undefined);
    assert.equal(publicSingle.json.data.freelancer.phone, undefined);

    // SQL injection attempt in search param should safely return 0 results without error
    const sqliRes = await apiCall(
      baseUrl,
      null,
      `/api/freelancers?search=${encodeURIComponent("' OR 1=1 --")}`
    );
    assert.equal(sqliRes.status, 200);
    assert.equal(sqliRes.json.data.items.length, 0);

    // Unauthenticated access to protected contact endpoint -> 401
    const unauthContact = await apiCall(baseUrl, null, `/api/freelancers/${listed.id}/contact`);
    assert.equal(unauthContact.status, 401);

    // Register Client
    const clJar = createCookieJar();
    const clReg = await apiCall(baseUrl, clJar, '/api/auth/register/client', {
      method: 'POST',
      body: {
        name: 'Nadia Client',
        email: 'nadia.client@example.com',
        phone: '+1 (555) 888-9900',
        location: 'Mumbai, India',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      },
    });
    assert.equal(clReg.status, 201);

    // Client CSRF failure check (cookie auth without X-CSRF-Token) -> 403
    const csrfFail = await apiCall(baseUrl, clJar, '/api/clients/me', {
      method: 'PUT',
      body: { location: 'Hack Attempt' },
      includeCsrf: false,
    });
    assert.equal(csrfFail.status, 403);

    // Valid Client profile update with preferred categories
    const clUpdate = await apiCall(baseUrl, clJar, '/api/clients/me', {
      method: 'PUT',
      body: {
        location: 'Hyderabad, India',
        preferredCategories: ['Web Development'],
      },
    });
    assert.equal(clUpdate.status, 200);
    assert.deepEqual(clUpdate.json.data.profile.preferredCategories, ['Web Development']);

    // Client accesses protected direct contact endpoint -> 200 with Cache-Control: no-store
    const contactRes = await apiCall(baseUrl, clJar, `/api/freelancers/${listed.id}/contact`);
    assert.equal(contactRes.status, 200);
    assert.equal(contactRes.json.data.email, 'aarav.tester@example.com');
    assert.equal(contactRes.json.data.phone, '+1 (555) 111-2233');
    assert.match(contactRes.headers.get('cache-control') || '', /no-store/);

    // Client cannot access admin endpoints -> 403
    const clientToAdmin = await apiCall(baseUrl, clJar, '/api/admin/dashboard');
    assert.equal(clientToAdmin.status, 403);

    // Expired JWT token rejected -> 401
    const expiredJar = createCookieJar();
    const expiredJwt = jwt.sign({ id: clReg.json.data.user.id, role: 'client' }, process.env.JWT_SECRET, {
      expiresIn: '-10s',
    });
    expiredJar.set('fc_token', expiredJwt);
    const expiredCheck = await apiCall(baseUrl, expiredJar, '/api/auth/me');
    assert.equal(expiredCheck.status, 401);
  });

  test('Admin moderation, blocking enforcement, categories, contact messages, and persistence', async () => {
    // Public contact submission
    const contactSubmit = await apiCall(baseUrl, null, '/api/contact', {
      method: 'POST',
      body: {
        name: 'Visitor One',
        email: 'visitor@example.com',
        subject: 'Partnership Inquiry',
        message: 'We would love to collaborate with freelancers on FreelanceConnect.',
      },
    });
    assert.equal(contactSubmit.status, 201);

    // Invalid admin login -> 401
    const badAdmin = await apiCall(baseUrl, createCookieJar(), '/api/auth/admin/login', {
      method: 'POST',
      body: { email: process.env.ADMIN_EMAIL, password: 'WrongPassword!' },
    });
    assert.equal(badAdmin.status, 401);

    // Valid admin login
    const adminJar = createCookieJar();
    const adminLogin = await apiCall(baseUrl, adminJar, '/api/auth/admin/login', {
      method: 'POST',
      body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.json.data.user.role, 'admin');

    // Dashboard stats
    const stats = await apiCall(baseUrl, adminJar, '/api/admin/dashboard');
    assert.equal(stats.status, 200);
    assert.equal(stats.json.data.totalFreelancers, 2);
    assert.equal(stats.json.data.totalClients, 1);
    assert.equal(stats.json.data.totalProjects, 1);
    assert.equal(stats.json.data.unreadMessages, 1);

    // Contact message management
    const msgs = await apiCall(baseUrl, adminJar, '/api/admin/contact-messages');
    assert.equal(msgs.status, 200);
    assert.equal(msgs.json.data.messages.length, 1);
    const msgId = msgs.json.data.messages[0].id;

    const markRead = await apiCall(baseUrl, adminJar, `/api/admin/contact-messages/${msgId}/status`, {
      method: 'PATCH',
      body: { status: 'read' },
    });
    assert.equal(markRead.status, 200);
    assert.equal(markRead.json.data.contactMessage.status, 'read');

    // Category protection: cannot delete "Web Development" while freelancers/projects use it
    const cats = await apiCall(baseUrl, adminJar, '/api/categories');
    const webDevCat = cats.json.data.categories.find((c) => c.name === 'Web Development');
    const delUsedCat = await apiCall(baseUrl, adminJar, `/api/admin/categories/${webDevCat.id}`, {
      method: 'DELETE',
    });
    assert.equal(delUsedCat.status, 409);

    // Create and delete an unused category
    const addCat = await apiCall(baseUrl, adminJar, '/api/admin/categories', {
      method: 'POST',
      body: { name: '3D Modeling', description: 'Product and architectural 3D assets.' },
    });
    assert.equal(addCat.status, 201);
    const newCatId = addCat.json.data.category.id;

    const delUnusedCat = await apiCall(baseUrl, adminJar, `/api/admin/categories/${newCatId}`, {
      method: 'DELETE',
    });
    assert.equal(delUnusedCat.status, 200);

    // Block Freelancer A and verify enforcement across login, /me, public discovery, and contact
    const flList = await apiCall(baseUrl, adminJar, '/api/admin/freelancers?search=Aarav');
    const aaravId = flList.json.data.freelancers[0].id;

    // Log in as Aarav before blocking
    const aaravJar = createCookieJar();
    const aaravLogin = await apiCall(baseUrl, aaravJar, '/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav.tester@example.com', password: 'Password@123', role: 'freelancer' },
    });
    assert.equal(aaravLogin.status, 200);

    // Admin blocks Aarav
    const blockRes = await apiCall(baseUrl, adminJar, `/api/admin/freelancers/${aaravId}/status`, {
      method: 'PATCH',
      body: { status: 'blocked' },
    });
    assert.equal(blockRes.status, 200);
    assert.equal(blockRes.json.data.freelancer.status, 'Blocked');

    // Blocked freelancer fails subsequent protected request
    const blockedMe = await apiCall(baseUrl, aaravJar, '/api/auth/me');
    assert.equal(blockedMe.status, 403);

    // Blocked freelancer cannot login
    const blockedLogin = await apiCall(baseUrl, createCookieJar(), '/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav.tester@example.com', password: 'Password@123' },
    });
    assert.equal(blockedLogin.status, 403);

    // Blocked freelancer hidden from public discovery & profile
    const hiddenPublic = await apiCall(baseUrl, null, `/api/freelancers/${aaravId}`);
    assert.equal(hiddenPublic.status, 404);

    // Unblock Aarav and verify restoration
    const unblockRes = await apiCall(baseUrl, adminJar, `/api/admin/freelancers/${aaravId}/status`, {
      method: 'PATCH',
      body: { status: 'active' },
    });
    assert.equal(unblockRes.status, 200);
    const restoredPublic = await apiCall(baseUrl, null, `/api/freelancers/${aaravId}`);
    assert.equal(restoredPublic.status, 200);

    // Persistence across DB close and server restart
    await new Promise((resolve) => server.close(resolve));
    closeDb();

    initializeDatabase({ dbPath: tempDbPath, seedAdmin: true });
    const restartedApp = createApp();
    await new Promise((resolve) => {
      server = restartedApp.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const afterRestart = await apiCall(baseUrl, null, `/api/freelancers/${aaravId}`);
    assert.equal(afterRestart.status, 200);
    assert.equal(afterRestart.json.data.freelancer.name, 'Aarav Tester');
    assert.equal(afterRestart.json.data.freelancer.projects.length, 1);

    // Admin deletes portfolio project and verifies image file is removed
    const projImageRel = afterRestart.json.data.freelancer.projects[0].image;
    const projId = afterRestart.json.data.freelancer.projects[0].id;

    // Re-authenticate admin on restarted server (same JWT still valid!)
    const delProjAdmin = await apiCall(baseUrl, adminJar, `/api/admin/portfolios/${projId}`, {
      method: 'DELETE',
    });
    assert.equal(delProjAdmin.status, 200);
    assert.equal(
      fs.existsSync(path.join(SERVER_ROOT, projImageRel.replace(/^\/+/, ''))),
      false
    );
  });
});
