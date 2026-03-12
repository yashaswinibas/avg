import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import Database from 'better-sqlite3';

const db = new Database('database.sqlite');

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Database
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      aadhar TEXT UNIQUE NOT NULL,
      phone TEXT,
      referral_code TEXT UNIQUE NOT NULL,
      referred_by TEXT,
      parent_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      budget TEXT,
      status TEXT DEFAULT 'Active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS money_tracking (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'INR',
      description TEXT,
      type TEXT NOT NULL, -- 'Income' or 'Expense'
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS client_visits (
      id TEXT PRIMARY KEY,
      so_id TEXT NOT NULL,
      client_id TEXT NOT NULL,
      notes TEXT,
      visit_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (so_id) REFERENCES users(id),
      FOREIGN KEY (client_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      bm_name TEXT NOT NULL,
      total_collection REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed Data
  const seedUsers = [
    { id: 'u1', name: 'Managing Director', email: 'md@avg.com', password: 'password123', role: 'MD', aadhar: '123456789012', phone: '9876543210', referral_code: 'AVG001', referred_by: null, parent_id: null },
    // Directors
    ...Array.from({ length: 10 }).map((_, i) => ({
      id: `dir${i + 1}`, name: `Director ${i + 1}`, email: `director${i + 1}@avg.com`, password: 'password123', role: 'Director', aadhar: `10000000000${i}`, phone: `900000000${i}`, referral_code: `DIR${100 + i}`, referred_by: 'AVG001', parent_id: 'u1'
    })),
    // GMs
    ...Array.from({ length: 7 }).map((_, i) => ({
      id: `gm${i + 1}`, name: `GM ${i + 1}`, email: `gm${i + 1}@avg.com`, password: 'password123', role: 'GM', aadhar: `20000000000${i}`, phone: `800000000${i}`, referral_code: `GM${100 + i}`, referred_by: 'DIR100', parent_id: 'dir1'
    })),
    // BMs
    ...Array.from({ length: 5 }).map((_, i) => ({
      id: `bm${i + 1}`, name: `BM ${i + 1}`, email: `bm${i + 1}@avg.com`, password: 'password123', role: 'Branch Manager', aadhar: `30000000000${i}`, phone: `700000000${i}`, referral_code: `BM${100 + i}`, referred_by: 'GM100', parent_id: 'gm1'
    })),
    // ABMs
    ...Array.from({ length: 6 }).map((_, i) => ({
      id: `abm${i + 1}`, name: `ABM ${i + 1}`, email: `abm${i + 1}@avg.com`, password: 'password123', role: 'ABM', aadhar: `40000000000${i}`, phone: `600000000${i}`, referral_code: `ABM${100 + i}`, referred_by: 'BM100', parent_id: 'bm1'
    })),
    // SOs
    ...Array.from({ length: 7 }).map((_, i) => ({
      id: `so${i + 1}`, name: `SO ${i + 1}`, email: `so${i + 1}@avg.com`, password: 'password123', role: 'Sales Officer', aadhar: `50000000000${i}`, phone: `500000000${i}`, referral_code: `SO${100 + i}`, referred_by: 'ABM100', parent_id: 'abm1'
    })),
    // Clients
    ...Array.from({ length: 19 }).map((_, i) => ({
      id: `c${i + 1}`, name: `Client ${i + 1}`, email: `client${i + 1}@avg.com`, password: 'password123', role: 'Client', aadhar: `60000000000${i}`, phone: `400000000${i}`, referral_code: `CL${100 + i}`, referred_by: 'SO100', parent_id: 'so1'
    })),
  ];

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password, role, aadhar, phone, referral_code, referred_by, parent_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  seedUsers.forEach(u => insertUser.run(u.id, u.name, u.email, u.password, u.role, u.aadhar, u.phone, u.referral_code, u.referred_by, u.parent_id));

  const seedProjects = [
    { id: 'p1', title: 'Agila Vetri Jewellers', description: 'Premium gold and diamond jewellery collections.', category: 'Jewellery', budget: '50 Cr' },
    { id: 'p2', title: 'Agila Vetri Builders', description: 'Luxury residential and commercial construction.', category: 'Construction', budget: '100 Cr' },
    { id: 'p3', title: 'Agila Vetri Promoters', description: 'Land development and real estate marketing.', category: 'Real Estate', budget: '75 Cr' },
    { id: 'p4', title: 'Agila Vetri Resort', description: 'Eco-friendly luxury resorts in Kodaikanal.', category: 'Hospitality', budget: '30 Cr' },
    { id: 'p5', title: 'Agila Vetri Trading Academy', description: 'Professional stock and crypto trading education.', category: 'Education', budget: '10 Cr' },
  ];

  const insertProject = db.prepare(`
    INSERT OR IGNORE INTO projects (id, title, description, category, budget)
    VALUES (?, ?, ?, ?, ?)
  `);

  seedProjects.forEach(p => insertProject.run(p.id, p.title, p.description, p.category, p.budget));

  const seedBranches = [
    { id: 'b1', name: 'VEPPUR', bm_name: 'SELVI', total_collection: 8875500 },
    { id: 'b2', name: 'KALLAKURICHI', bm_name: 'ISMAIL', total_collection: 4385500 },
    { id: 'b3', name: 'THIRUPATHI', bm_name: 'SADASIVAM', total_collection: 3821000 },
    { id: 'b4', name: 'ULUNDURPET', bm_name: 'SUBRAMANI', total_collection: 2367500 },
    { id: 'b5', name: 'AVALURPET', bm_name: 'PAVITHRA', total_collection: 1965500 },
    { id: 'b6', name: 'POLUR', bm_name: 'NADHIYA', total_collection: 1482000 },
    { id: 'b7', name: 'VILLUPURAM', bm_name: 'MURUGAN', total_collection: 1478000 },
  ];

  const insertBranch = db.prepare(`
    INSERT OR IGNORE INTO branches (id, name, bm_name, total_collection)
    VALUES (?, ?, ?, ?)
  `);

  seedBranches.forEach(b => insertBranch.run(b.id, b.name, b.bm_name, b.total_collection));

  // API Routes
  app.post('/api/auth/login', (req, res) => {
    const { email, password, aadhar } = req.body;
    let user;
    
    if (aadhar && aadhar.trim() !== '') {
      user = db.prepare('SELECT * FROM users WHERE aadhar = ? AND password = ?').get(aadhar.trim(), password);
    } else if (email && email.trim() !== '') {
      user = db.prepare('SELECT * FROM users WHERE email = ? AND password = ?').get(email.trim(), password);
    }

    if (user) {
      res.json(user);
    } else {
      res.status(401).json({ error: 'Invalid credentials. Please check your details.' });
    }
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role, aadhar, phone, referredBy } = req.body;

    const existing = db.prepare('SELECT * FROM users WHERE aadhar = ? OR email = ?').get(aadhar, email);
    if (existing) {
      return res.status(400).json({ error: 'Malpractice detected: Account already exists with this Aadhar or Email.' });
    }

    const id = Math.random().toString(36).substr(2, 9);
    const referral_code = 'AVG' + Math.floor(1000 + Math.random() * 9000);
    const parent = db.prepare('SELECT * FROM users WHERE referral_code = ?').get(referredBy);

    try {
      db.prepare(`
        INSERT INTO users (id, name, email, password, role, aadhar, phone, referral_code, referred_by, parent_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, name, email, password, role, aadhar, phone, referral_code, referredBy, parent?.id || null);

      const newUser = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      res.json(newUser);
    } catch (err) {
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  app.get('/api/users', (req, res) => {
    const users = db.prepare('SELECT * FROM users').all();
    res.json(users);
  });

  app.post('/api/users', (req, res) => {
    const { name, email, password, role, aadhar, phone, referred_by, parent_id } = req.body;
    const existing = db.prepare('SELECT * FROM users WHERE aadhar = ? OR email = ?').get(aadhar, email);
    if (existing) {
      return res.status(400).json({ error: 'Malpractice detected: Account already exists with this Aadhar or Email.' });
    }
    const id = Math.random().toString(36).substr(2, 9);
    const referral_code = 'AVG' + Math.floor(1000 + Math.random() * 9000);
    try {
      db.prepare(`
        INSERT INTO users (id, name, email, password, role, aadhar, phone, referral_code, referred_by, parent_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, name, email, password, role, aadhar, phone, referral_code, referred_by || null, parent_id || null);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: 'Failed to add user' });
    }
  });

  app.put('/api/users/:id', (req, res) => {
    const { name, email, role, aadhar, phone } = req.body;
    db.prepare('UPDATE users SET name = ?, email = ?, role = ?, aadhar = ?, phone = ? WHERE id = ?')
      .run(name, email, role, aadhar, phone, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/users/:id', (req, res) => {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  app.get('/api/projects', (req, res) => {
    const projects = db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all();
    res.json(projects);
  });

  app.post('/api/projects', (req, res) => {
    const { title, description, category, budget } = req.body;
    const id = 'p' + Math.random().toString(36).substr(2, 5);
    db.prepare('INSERT INTO projects (id, title, description, category, budget) VALUES (?, ?, ?, ?, ?)').run(id, title, description, category, budget);
    res.json({ success: true, id });
  });

  app.put('/api/projects/:id', (req, res) => {
    const { title, description, category, budget } = req.body;
    db.prepare('UPDATE projects SET title = ?, description = ?, category = ?, budget = ? WHERE id = ?').run(title, description, category, budget, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/projects/:id', (req, res) => {
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  app.get('/api/money-tracking', (req, res) => {
    const data = db.prepare(`
      SELECT mt.*, u.name as user_name 
      FROM money_tracking mt 
      JOIN users u ON mt.user_id = u.id 
      ORDER BY mt.date DESC
    `).all();
    res.json(data);
  });

  app.post('/api/money-tracking', (req, res) => {
    const { user_id, amount, currency, description, type } = req.body;
    const id = 'mt' + Math.random().toString(36).substr(2, 5);
    db.prepare('INSERT INTO money_tracking (id, user_id, amount, currency, description, type) VALUES (?, ?, ?, ?, ?, ?)').run(id, user_id, amount, currency, description, type);
    res.json({ success: true, id });
  });

  app.put('/api/money-tracking/:id', (req, res) => {
    const { amount, currency, description, type } = req.body;
    db.prepare('UPDATE money_tracking SET amount = ?, currency = ?, description = ?, type = ? WHERE id = ?').run(amount, currency, description, type, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/money-tracking/:id', (req, res) => {
    db.prepare('DELETE FROM money_tracking WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  app.get('/api/visits', (req, res) => {
    const visits = db.prepare(`
      SELECT cv.*, u_so.name as so_name, u_client.name as client_name 
      FROM client_visits cv
      JOIN users u_so ON cv.so_id = u_so.id
      JOIN users u_client ON cv.client_id = u_client.id
      ORDER BY cv.visit_date DESC
    `).all();
    res.json(visits);
  });

  app.get('/api/branches', (req, res) => {
    const branches = db.prepare('SELECT * FROM branches ORDER BY total_collection DESC').all();
    res.json(branches);
  });

  app.post('/api/branches', (req, res) => {
    const { name, bm_name, total_collection } = req.body;
    const id = 'b' + Math.random().toString(36).substr(2, 5);
    db.prepare('INSERT INTO branches (id, name, bm_name, total_collection) VALUES (?, ?, ?, ?)').run(id, name, bm_name, total_collection);
    res.json({ success: true, id });
  });

  app.put('/api/branches/:id', (req, res) => {
    const { name, bm_name, total_collection } = req.body;
    db.prepare('UPDATE branches SET name = ?, bm_name = ?, total_collection = ? WHERE id = ?').run(name, bm_name, total_collection, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/branches/:id', (req, res) => {
    db.prepare('DELETE FROM branches WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  app.post('/api/visits', (req, res) => {
    const { so_id, client_id, notes } = req.body;
    const id = 'v' + Math.random().toString(36).substr(2, 5);
    db.prepare('INSERT INTO client_visits (id, so_id, client_id, notes) VALUES (?, ?, ?, ?)').run(id, so_id, client_id, notes);
    res.json({ success: true, id });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
