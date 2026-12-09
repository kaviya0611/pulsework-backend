import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function createInitialDb() {
  return {
    workspaceName: 'PulseWorks AI',
    users: [
      {
        id: 'u-1',
        name: 'Kavya Sharma',
        email: 'name@college.edu',
        password: 'password123',
        role: 'Admin',
        initials: 'KS',
      },
      {
        id: 'u-2',
        name: 'Alex Rivera',
        email: 'alex@college.edu',
        password: 'password123',
        role: 'Member',
        initials: 'AR',
      },
      {
        id: 'u-3',
        name: 'Sarah Chen',
        email: 'sarah@college.edu',
        password: 'password123',
        role: 'Member',
        initials: 'SC',
      },
    ],
    tasks: [
      {
        id: 't-1',
        title: 'Prepare Q4 report',
        description: 'Compile Q4 departmental KPIs and revenue variance analysis.',
        status: 'Doing',
        priority: 'High',
        dueDate: '2026-12-05',
        assignee: 'Kavya Sharma',
      },
      {
        id: 't-2',
        title: 'Audit onboarding flow',
        description: 'Review signup friction points and email validation messages.',
        status: 'To do',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Alex Rivera',
      },
      {
        id: 't-3',
        title: 'Finalize sprint roadmap',
        description: 'Align engineering and design milestones for the upcoming cycle.',
        status: 'Done',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Sarah Chen',
      },
      {
        id: 't-4',
        title: 'Update API rate limits',
        description: 'Configure workspace-level throttling policies.',
        status: 'Doing',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Alex Rivera',
      },
      {
        id: 't-5',
        title: 'Publish release notes',
        description: 'Draft customer-facing changelog for v2.4.',
        status: 'Done',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Sarah Chen',
      },
      {
        id: 't-6',
        title: 'Schedule user interviews',
        description: 'Coordinate five 30-minute feedback sessions.',
        status: 'To do',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Kavya Sharma',
      },
    ],
    activities: [
      {
        id: 'act-1',
        actor: 'Kavya Sharma',
        initials: 'KS',
        text: 'uploaded chart.jpg to Prepare Q4 report',
        time: '12 mins ago',
      },
      {
        id: 'act-2',
        actor: 'Alex Rivera',
        initials: 'AR',
        text: 'moved Update API rate limits to Doing',
        time: '38 mins ago',
      },
    ],
    sessions: new Map(),
  };
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getInitials(name) {
  return (name || 'PW')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function sanitizeUser(user) {
  const { password: _pw, ...safe } = user;
  return safe;
}

export function createAppServer() {
  let db = createInitialDb();

  const authenticate = (req) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const userId = db.sessions.get(token);
    if (!userId) return null;
    return db.users.find((u) => u.id === userId) || null;
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const reqPath = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    // API Routes
    if (reqPath === '/api/register' && method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const workspaceName = String(body.workspaceName || '').trim();
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!workspaceName || !name || !email.includes('@') || password.length < 4) {
          return sendJson(res, 400, {
            error: 'workspaceName, name, valid email, and password (min 4 chars) are required',
          });
        }

        if (db.users.some((u) => u.email.toLowerCase() === email)) {
          return sendJson(res, 409, { error: 'An account with this email already exists' });
        }

        const newUser = {
          id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          email,
          password,
          role: 'Admin',
          initials: getInitials(name),
        };
        db.workspaceName = workspaceName;
        db.users.push(newUser);
        const token = crypto.randomBytes(24).toString('hex');
        db.sessions.set(token, newUser.id);
        db.activities.unshift({
          id: `act-${Date.now()}`,
          actor: newUser.name,
          initials: newUser.initials,
          text: `created workspace "${workspaceName}"`,
          time: 'Just now',
        });

        return sendJson(res, 201, {
          user: sanitizeUser(newUser),
          workspaceName: db.workspaceName,
          token,
        });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (reqPath === '/api/login' && method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!email || !password) {
          return sendJson(res, 400, { error: 'Email and password are required' });
        }

        const matched = db.users.find(
          (u) => u.email.toLowerCase() === email && u.password === password
        );

        if (!matched) {
          return sendJson(res, 401, { error: 'Invalid email or password' });
        }

        const token = crypto.randomBytes(24).toString('hex');
        db.sessions.set(token, matched.id);

        return sendJson(res, 200, {
          user: sanitizeUser(matched),
          workspaceName: db.workspaceName,
          token,
        });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (reqPath === '/api/dashboard' && method === 'GET') {
      const user = authenticate(req);
      if (!user) {
        return sendJson(res, 401, { error: 'Unauthorized' });
      }

      const status = url.searchParams.get('status') || 'All';
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();

      const tasks = db.tasks.filter((t) => {
        const matchStatus = status === 'All' || t.status === status;
        const matchQ =
          !q ||
          t.title.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q);
        return matchStatus && matchQ;
      });

      return sendJson(res, 200, {
        workspaceName: db.workspaceName,
        tasks,
        activities: db.activities,
      });
    }

    if (reqPath === '/api/analytics' && method === 'GET') {
      const user = authenticate(req);
      if (!user) {
        return sendJson(res, 401, { error: 'Unauthorized' });
      }

      const totalTasks = db.tasks.length;
      const todo = db.tasks.filter((t) => t.status === 'To do').length;
      const doing = db.tasks.filter((t) => t.status === 'Doing').length;
      const done = db.tasks.filter((t) => t.status === 'Done').length;
      const highPriority = db.tasks.filter((t) => t.priority === 'High').length;
      const completionRate = totalTasks > 0 ? Math.round((done / totalTasks) * 100) : 0;

      return sendJson(res, 200, {
        totalTasks,
        completionRate,
        inProgress: doing,
        highPriority,
        byStatus: {
          'To do': todo,
          Doing: doing,
          Done: done,
        },
      });
    }

    if (reqPath.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API endpoint not found' });
    }

    // Static file serving
    const relPath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const frontendDir = path.resolve(__dirname, '../frontend');
    const fullPath = path.resolve(frontendDir, relPath);

    if (fullPath !== frontendDir && !fullPath.startsWith(`${frontendDir}${path.sep}`)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    fs.readFile(fullPath, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    });
  });

  server.resetDb = () => {
    db = createInitialDb();
  };

  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const server = createAppServer();
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`PulseWorks AI running at http://127.0.0.1:${PORT}`);
  });
}
