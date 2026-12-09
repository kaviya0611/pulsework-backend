import request from 'supertest';
import { createAppServer } from '../server.mjs';

describe('PulseWorks AI API Tests', () => {
  let app;

  beforeEach(() => {
    app = createAppServer();
  });

  afterEach((done) => {
    if (app.listening) {
      app.close(done);
    } else {
      done();
    }
  });

  // Register API
  test('Register a new user', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({
        workspaceName: 'Quantum Lab',
        name: 'Maya Patel',
        email: 'maya@college.edu',
        password: 'securePassword1'
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeTruthy();
  });

  // Login API
  test('Login with valid details', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({
        email: 'name@college.edu',
        password: 'password123'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  // Invalid login
  test('Reject wrong password', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({
        email: 'name@college.edu',
        password: 'wrong'
      });

    expect(res.statusCode).toBe(401);
  });

  // Dashboard API
  test('Access dashboard with valid token', async () => {
    const login = await request(app)
      .post('/api/login')
      .send({
        email: 'name@college.edu',
        password: 'password123'
      });

    const token = login.body.token;

    const res = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.tasks).toBeDefined();
  });

  // Unauthorized dashboard
  test('Reject dashboard access without token', async () => {
    const res = await request(app)
      .get('/api/dashboard');

    expect(res.statusCode).toBe(401);
  });

  // Analytics API
  test('Get task analytics', async () => {
    const login = await request(app)
      .post('/api/login')
      .send({
        email: 'name@college.edu',
        password: 'password123'
      });

    const token = login.body.token;

    const res = await request(app)
      .get('/api/analytics')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.totalTasks).toBe(6);
  });

  // Frontend Auth & Tasks CRUD
  test('Frontend auth/login, auth/me, and tasks CRUD', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'demo@college.edu',
        password: 'pulseworks123'
      });

    expect(login.statusCode).toBe(200);
    expect(login.body.token).toBeTruthy();
    expect(login.body.workspace).toBeDefined();

    const token = login.body.token;

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(me.statusCode).toBe(200);
    expect(me.body.user.email).toBe('demo@college.edu');

    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Verify end-to-end build',
        description: 'Run tests and build frontend',
        status: 'To do',
        priority: 'High',
        dueDate: '2026-12-10'
      });
    expect(createRes.statusCode).toBe(201);
    const taskId = createRes.body.task.id;

    const patchRes = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Doing' });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.task.status).toBe('Doing');

    const delRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.statusCode).toBe(200);
    expect(delRes.body.ok).toBe(true);
  });

  test('Workspace settings, activity, and admin member update', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'demo@college.edu',
        password: 'pulseworks123'
      });
    const token = login.body.token;

    const wsRes = await request(app)
      .patch('/api/workspace')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'PulseWorks Lab', environment: 'staging' });
    expect(wsRes.statusCode).toBe(200);
    expect(wsRes.body.workspace.name).toBe('PulseWorks Lab');

    const actRes = await request(app)
      .get('/api/activity')
      .set('Authorization', `Bearer ${token}`);
    expect(actRes.statusCode).toBe(200);
    expect(actRes.body.activities.length).toBeGreaterThan(0);

    const memberRes = await request(app)
      .patch('/api/admin/members/u-2')
      .set('Authorization', `Bearer ${token}`)
      .send({ role: 'Editor' });
    expect(memberRes.statusCode).toBe(200);
    expect(memberRes.body.member.role).toBe('Editor');
  });

});
