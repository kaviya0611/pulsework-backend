import 'dotenv/config';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5000);
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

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

function getInitials(name) {
  return (name || 'PW')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function createInitialDb() {
  const now = new Date().toISOString();
  const workspaceId = 'ws-1';
  return {
    workspace: {
      id: workspaceId,
      name: 'PulseWorks AI',
      environment: 'development',
      aiModel: 'Pulse-4o Mini',
      maxUploadMb: 5,
      retentionDays: 30,
    },
    users: [
      {
        id: 'u-1',
        name: 'Kavya Sharma',
        email: 'name@college.edu',
        password: 'password123',
        role: 'Admin',
        initials: 'KS',
        avatarInitials: 'KS',
        workspaceId,
        status: 'Active',
      },
      {
        id: 'u-demo',
        name: 'Demo User',
        email: 'demo@college.edu',
        password: 'pulseworks123',
        role: 'Admin',
        initials: 'DU',
        avatarInitials: 'DU',
        workspaceId,
        status: 'Active',
      },
      {
        id: 'u-2',
        name: 'Alex Rivera',
        email: 'alex@college.edu',
        password: 'password123',
        role: 'Member',
        initials: 'AR',
        avatarInitials: 'AR',
        workspaceId,
        status: 'Active',
      },
      {
        id: 'u-3',
        name: 'Sarah Chen',
        email: 'sarah@college.edu',
        password: 'password123',
        role: 'Member',
        initials: 'SC',
        avatarInitials: 'SC',
        workspaceId,
        status: 'Active',
      },
    ],
    tasks: [
      {
        id: 't-1',
        workspaceId,
        title: 'Prepare Q4 report',
        description: 'Compile Q4 departmental KPIs and revenue variance analysis.',
        status: 'Doing',
        priority: 'High',
        dueDate: '2026-12-05',
        assignee: 'Kavya Sharma',
        createdAt: now,
        updatedAt: now,
        attachments: [],
        aiSummary: null,
      },
      {
        id: 't-2',
        workspaceId,
        title: 'Audit onboarding flow',
        description: 'Review signup friction points and email validation messages.',
        status: 'To do',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Alex Rivera',
        createdAt: now,
        updatedAt: now,
        attachments: [],
        aiSummary: null,
      },
      {
        id: 't-3',
        workspaceId,
        title: 'Finalize sprint roadmap',
        description: 'Align engineering and design milestones for the upcoming cycle.',
        status: 'Done',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Sarah Chen',
        createdAt: now,
        updatedAt: now,
        attachments: [],
        aiSummary: null,
      },
      {
        id: 't-4',
        workspaceId,
        title: 'Update API rate limits',
        description: 'Configure workspace-level throttling policies.',
        status: 'Doing',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Alex Rivera',
        createdAt: now,
        updatedAt: now,
        attachments: [],
        aiSummary: null,
      },
      {
        id: 't-5',
        workspaceId,
        title: 'Publish release notes',
        description: 'Draft customer-facing changelog for v2.4.',
        status: 'Done',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Sarah Chen',
        createdAt: now,
        updatedAt: now,
        attachments: [],
        aiSummary: null,
      },
      {
        id: 't-6',
        workspaceId,
        title: 'Schedule user interviews',
        description: 'Coordinate five 30-minute feedback sessions.',
        status: 'To do',
        priority: 'Medium',
        dueDate: '2026-12-05',
        assignee: 'Kavya Sharma',
        createdAt: now,
        updatedAt: now,
        attachments: [],
        aiSummary: null,
      },
    ],
    activities: [
      {
        id: 'act-1',
        workspaceId,
        actor: 'Kavya Sharma',
        initials: 'KS',
        actorInitials: 'KS',
        text: 'uploaded chart.jpg to Prepare Q4 report',
        action: 'uploaded chart.jpg to Prepare Q4 report',
        time: '12 mins ago',
        timestamp: new Date(Date.now() - 12 * 60000).toISOString(),
      },
      {
        id: 'act-2',
        workspaceId,
        actor: 'Alex Rivera',
        initials: 'AR',
        actorInitials: 'AR',
        text: 'moved Update API rate limits to Doing',
        action: 'moved Update API rate limits to Doing',
        time: '38 mins ago',
        timestamp: new Date(Date.now() - 38 * 60000).toISOString(),
      },
    ],
    uploads: new Map(),
    sessions: new Map(),
  };
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin && (origin === CLIENT_URL || origin.startsWith('http://localhost:'))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', CLIENT_URL);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readRawBody(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  const buf = await readRawBody(req, 1024 * 1024);
  const raw = buf.toString('utf8');
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON');
  }
}

function parseMultipartFile(buffer, contentType) {
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!match) return null;
  const boundary = `--${(match[1] || match[2]).trim()}`;
  const boundaryBuf = Buffer.from(boundary);

  const firstIdx = buffer.indexOf(boundaryBuf);
  if (firstIdx === -1) return null;

  let pos = firstIdx + boundaryBuf.length;
  while (pos < buffer.length) {
    if (buffer[pos] === 45 && buffer[pos + 1] === 45) break; // '--' end
    if (buffer[pos] === 13 && buffer[pos + 1] === 10) pos += 2;

    const headerEnd = buffer.indexOf(Buffer.from('\r\n\r\n'), pos);
    if (headerEnd === -1) break;

    const headerText = buffer.slice(pos, headerEnd).toString('utf8');
    const bodyStart = headerEnd + 4;
    const nextBoundary = buffer.indexOf(boundaryBuf, bodyStart);
    if (nextBoundary === -1) break;

    // Strip trailing \r\n before boundary
    let bodyEnd = nextBoundary;
    if (buffer[bodyEnd - 2] === 13 && buffer[bodyEnd - 1] === 10) {
      bodyEnd -= 2;
    }

    const filenameMatch = headerText.match(/filename="([^"]+)"/i);
    if (filenameMatch) {
      const mimeMatch = headerText.match(/Content-Type:\s*([^\r\n]+)/i);
      return {
        filename: path.basename(filenameMatch[1]),
        mimeType: mimeMatch ? mimeMatch[1].trim().toLowerCase() : 'application/octet-stream',
        data: buffer.slice(bodyStart, bodyEnd),
      };
    }

    pos = nextBoundary + boundaryBuf.length;
  }
  return null;
}

function sanitizeUser(user) {
  const { password: _pw, ...safe } = user;
  return safe;
}

async function generateGeminiText(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof text === 'string' && text.trim() ? text.trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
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

  const recordActivity = (user, actionText) => {
    db.activities.unshift({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      workspaceId: db.workspace.id,
      actor: user.name,
      initials: user.initials,
      actorInitials: user.avatarInitials,
      text: actionText,
      action: actionText,
      time: 'Just now',
      timestamp: new Date().toISOString(),
    });
  };

  const server = http.createServer(async (req, res) => {
    setCorsHeaders(req, res);

    const method = (req.method || 'GET').toUpperCase();
    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const reqPath = url.pathname;

    // --- AUTH ROUTES (supports both /api/register|/api/login and /api/auth/*) ---
    if ((reqPath === '/api/register' || reqPath === '/api/auth/register') && method === 'POST') {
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

        const initials = getInitials(name);
        const newUser = {
          id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          email,
          password,
          role: 'Admin',
          initials,
          avatarInitials: initials,
          workspaceId: db.workspace.id,
          status: 'Active',
        };
        db.workspace.name = workspaceName;
        db.users.push(newUser);
        const token = crypto.randomBytes(24).toString('hex');
        db.sessions.set(token, newUser.id);
        recordActivity(newUser, `created workspace "${workspaceName}"`);

        return sendJson(res, 201, {
          user: sanitizeUser(newUser),
          workspace: db.workspace,
          workspaceName: db.workspace.name,
          token,
        });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if ((reqPath === '/api/login' || reqPath === '/api/auth/login') && method === 'POST') {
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
          workspace: db.workspace,
          workspaceName: db.workspace.name,
          token,
        });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (reqPath === '/api/auth/me' && method === 'GET') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      return sendJson(res, 200, {
        user: sanitizeUser(user),
        workspace: db.workspace,
      });
    }

    // --- LEGACY DASHBOARD & ANALYTICS (used by tests/api.test.js) ---
    if (reqPath === '/api/dashboard' && method === 'GET') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });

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
        workspaceName: db.workspace.name,
        tasks,
        activities: db.activities,
      });
    }

    if (reqPath === '/api/analytics' && method === 'GET') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });

      const totalTasks = db.tasks.length;
      const todo = db.tasks.filter((t) => t.status === 'To do').length;
      const doing = db.tasks.filter((t) => t.status === 'Doing').length;
      const done = db.tasks.filter((t) => t.status === 'Done').length;
      const highPriority = db.tasks.filter((t) => t.priority === 'High' || t.priority === 'Urgent').length;
      const completionRate = totalTasks > 0 ? Math.round((done / totalTasks) * 100) : 0;

      return sendJson(res, 200, {
        totalTasks,
        completionRate,
        inProgress: doing,
        highPriority,
        byStatus: { 'To do': todo, Doing: doing, Done: done },
      });
    }

    // --- TASKS ROUTES ---
    if (reqPath === '/api/tasks' && method === 'GET') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });

      const status = url.searchParams.get('status') || 'All';
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();

      const tasks = db.tasks.filter((t) => {
        const matchStatus = status === 'All' || t.status === status;
        const matchSearch =
          !search ||
          t.title.toLowerCase().includes(search) ||
          (t.description || '').toLowerCase().includes(search);
        return matchStatus && matchSearch;
      });
      return sendJson(res, 200, { tasks });
    }

    if (reqPath === '/api/tasks' && method === 'POST') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });

      try {
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim();
        if (title.length < 3 || title.length > 120) {
          return sendJson(res, 400, { error: 'Title must be 3-120 characters' });
        }
        const now = new Date().toISOString();
        const task = {
          id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          workspaceId: db.workspace.id,
          title,
          description: String(body.description || '').trim(),
          status: ['To do', 'Doing', 'Done'].includes(body.status) ? body.status : 'To do',
          priority: ['Low', 'Medium', 'High', 'Urgent'].includes(body.priority)
            ? body.priority
            : 'Medium',
          dueDate: String(body.dueDate || '2026-12-05'),
          assignee: String(body.assignee || user.name),
          createdAt: now,
          updatedAt: now,
          attachments: [],
          aiSummary: null,
        };
        db.tasks.unshift(task);
        recordActivity(user, `created task "${task.title}"`);
        return sendJson(res, 201, { task });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    const taskMatch = reqPath.match(/^\/api\/tasks\/([^/]+)$/);
    if (taskMatch) {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const taskId = taskMatch[1];
      const taskIdx = db.tasks.findIndex((t) => t.id === taskId);
      if (taskIdx === -1) return sendJson(res, 404, { error: 'Task not found' });

      if (method === 'GET') {
        return sendJson(res, 200, { task: db.tasks[taskIdx] });
      }
      if (method === 'PATCH') {
        try {
          const body = await readJsonBody(req);
          const task = db.tasks[taskIdx];
          if (body.title !== undefined) task.title = String(body.title).trim();
          if (body.description !== undefined) task.description = String(body.description).trim();
          if (body.status !== undefined && ['To do', 'Doing', 'Done'].includes(body.status)) {
            task.status = body.status;
            recordActivity(user, `moved ${task.title} to ${task.status}`);
          }
          if (body.priority !== undefined && ['Low', 'Medium', 'High', 'Urgent'].includes(body.priority)) {
            task.priority = body.priority;
          }
          if (body.dueDate !== undefined) task.dueDate = String(body.dueDate);
          task.updatedAt = new Date().toISOString();
          return sendJson(res, 200, { task });
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }
      if (method === 'DELETE') {
        const [removed] = db.tasks.splice(taskIdx, 1);
        recordActivity(user, `deleted task "${removed.title}"`);
        return sendJson(res, 200, { ok: true });
      }
    }

    // --- ATTACHMENTS ---
    const attUploadMatch = reqPath.match(/^\/api\/tasks\/([^/]+)\/attachments$/);
    if (attUploadMatch && method === 'POST') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const task = db.tasks.find((t) => t.id === attUploadMatch[1]);
      if (!task) return sendJson(res, 404, { error: 'Task not found' });

      try {
        const rawBuf = await readRawBody(req, 6 * 1024 * 1024);
        const contentType = req.headers['content-type'] || '';
        const parsed = parseMultipartFile(rawBuf, contentType);
        if (!parsed) {
          return sendJson(res, 400, { error: 'No file uploaded' });
        }
        const allowed = ['image/png', 'image/jpeg', 'image/jpg'];
        if (!allowed.includes(parsed.mimeType)) {
          return sendJson(res, 400, { error: 'Only PNG / JPG files are allowed.' });
        }
        if (parsed.data.length > 5 * 1024 * 1024) {
          return sendJson(res, 400, { error: 'File exceeds the 5 MB maximum limit.' });
        }

        const attId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const storedKey = `${attId}-${parsed.filename}`;
        db.uploads.set(storedKey, { mimeType: parsed.mimeType, data: parsed.data });

        const attachment = {
          id: attId,
          name: parsed.filename,
          sizeBytes: parsed.data.length,
          mimeType: parsed.mimeType,
          url: `/uploads/${encodeURIComponent(storedKey)}`,
          uploadedAt: new Date().toISOString(),
        };
        task.attachments.push(attachment);
        task.updatedAt = new Date().toISOString();
        recordActivity(user, `uploaded ${parsed.filename} to ${task.title}`);
        return sendJson(res, 201, { attachment, task });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    const attDeleteMatch = reqPath.match(/^\/api\/tasks\/([^/]+)\/attachments\/([^/]+)$/);
    if (attDeleteMatch && method === 'DELETE') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const task = db.tasks.find((t) => t.id === attDeleteMatch[1]);
      if (!task) return sendJson(res, 404, { error: 'Task not found' });

      const idx = task.attachments.findIndex((a) => a.id === attDeleteMatch[2]);
      if (idx === -1) return sendJson(res, 404, { error: 'Attachment not found' });
      task.attachments.splice(idx, 1);
      task.updatedAt = new Date().toISOString();
      return sendJson(res, 200, { ok: true, task });
    }

    // --- AI SUMMARISE & ASK ---
    const summariseMatch = reqPath.match(/^\/api\/tasks\/([^/]+)\/summarise$/);
    if (summariseMatch && method === 'POST') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const task = db.tasks.find((t) => t.id === summariseMatch[1]);
      if (!task) return sendJson(res, 404, { error: 'Task not found' });

      const prompt = `Summarize this task concisely in 1 headline and 3 bullet points:\nTitle: ${task.title}\nStatus: ${task.status}\nPriority: ${task.priority}\nDue: ${task.dueDate}\nDescription: ${task.description}`;
      const aiText = await generateGeminiText(prompt);

      const summary = aiText
        ? {
            headline: `AI Summary for ${task.title}`,
            bullets: aiText
              .split('\n')
              .map((l) => l.replace(/^[-*•\d.]+\s*/, '').trim())
              .filter(Boolean)
              .slice(0, 4),
            generatedAt: new Date().toISOString(),
          }
        : {
            headline: `Executive Brief: ${task.title}`,
            bullets: [
              `Current status is "${task.status}" with ${task.priority} priority (due ${task.dueDate}).`,
              task.description || 'No detailed description provided yet.',
              task.attachments.length > 0
                ? `${task.attachments.length} attachment(s) linked: ${task.attachments.map((a) => a.name).join(', ')}.`
                : 'No attachments uploaded yet; consider adding supporting files.',
            ],
            generatedAt: new Date().toISOString(),
          };

      task.aiSummary = summary;
      task.updatedAt = new Date().toISOString();
      recordActivity(user, `generated AI summary for ${task.title}`);
      return sendJson(res, 200, { summary });
    }

    const askMatch = reqPath.match(/^\/api\/tasks\/([^/]+)\/ask$/);
    if (askMatch && method === 'POST') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const task = db.tasks.find((t) => t.id === askMatch[1]);
      if (!task) return sendJson(res, 404, { error: 'Task not found' });

      try {
        const body = await readJsonBody(req);
        const question = String(body.question || '').trim();
        if (!question) return sendJson(res, 400, { error: 'Question is required' });

        const sources =
          task.attachments.length > 0
            ? task.attachments.map((a, i) => `${a.name}, p.${i + 1}`).join(' · ')
            : `Task description (${task.title})`;

        const prompt = `Answer the question about this task.\nTask: ${task.title}\nDescription: ${task.description}\nStatus: ${task.status}, Priority: ${task.priority}, Due: ${task.dueDate}, Assignee: ${task.assignee}\nAttachments: ${sources}\nQuestion: ${question}`;
        const aiText = await generateGeminiText(prompt);

        const answer =
          aiText ||
          `Based on "${task.title}" (${task.status}, ${task.priority} priority, assigned to ${task.assignee}, due ${task.dueDate}): ${task.description || 'No additional description is recorded.'}`;

        return sendJson(res, 200, { answer, sources });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    // --- ACTIVITY & WORKSPACE & ADMIN ---
    if (reqPath === '/api/activity' && method === 'GET') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      return sendJson(res, 200, { activities: db.activities });
    }

    if (reqPath === '/api/workspace' && method === 'GET') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      return sendJson(res, 200, {
        workspace: db.workspace,
        members: db.users.map(sanitizeUser),
      });
    }

    if (reqPath === '/api/workspace' && method === 'PATCH') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      try {
        const body = await readJsonBody(req);
        if (body.name !== undefined && String(body.name).trim()) {
          db.workspace.name = String(body.name).trim();
        }
        if (body.environment !== undefined) {
          db.workspace.environment = String(body.environment);
        }
        if (body.aiModel !== undefined) {
          db.workspace.aiModel = String(body.aiModel);
        }
        recordActivity(user, 'updated workspace settings');
        return sendJson(res, 200, { workspace: db.workspace });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    const memberMatch = reqPath.match(/^\/api\/admin\/members\/([^/]+)$/);
    if (memberMatch && method === 'PATCH') {
      const user = authenticate(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const member = db.users.find((u) => u.id === memberMatch[1]);
      if (!member) return sendJson(res, 404, { error: 'Member not found' });
      try {
        const body = await readJsonBody(req);
        if (body.role && ['Admin', 'Editor', 'Member'].includes(body.role)) {
          member.role = body.role;
        }
        if (body.status && ['Active', 'Suspended'].includes(body.status)) {
          member.status = body.status;
        }
        return sendJson(res, 200, { member: sanitizeUser(member) });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    // --- UPLOADED FILES ---
    if (reqPath.startsWith('/uploads/') && method === 'GET') {
      const key = decodeURIComponent(reqPath.slice('/uploads/'.length));
      const stored = db.uploads.get(key);
      if (!stored) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': stored.mimeType });
      res.end(stored.data);
      return;
    }

    if (reqPath.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API endpoint not found' });
    }

    // Static file serving (serves built frontend/dist if present, otherwise frontend/)
    const distDir = path.resolve(__dirname, '../frontend/dist');
    const frontendDir = fs.existsSync(distDir) ? distDir : path.resolve(__dirname, '../frontend');
    const relPath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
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

const HOST = process.env.HOST || '0.0.0.0';
const isMain =
  process.argv[1] &&
  fs.realpathSync(path.resolve(process.argv[1])) ===
    fs.realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const server = createAppServer();
  server.on('error', (err) => {
    console.error('Server failed to start:', err);
    process.exit(1);
  });
  server.listen(PORT, HOST, () => {
    console.log(`PulseWorks AI running at http://${HOST}:${PORT}`);
  });
}
