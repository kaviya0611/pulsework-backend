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

});
