const request = require('supertest');
const app = require('../src/app');

// Contract tests — auth walls, validation, and health. No DB writes:
// every request here is rejected before touching Supabase.
describe('API contracts', () => {
  test('GET /api/health reports status + db connectivity', async () => {
    const res = await request(app).get('/api/health');
    expect([200, 503]).toContain(res.status); // 503 = degraded (e.g. CI dummy creds)
    expect(['ok', 'degraded']).toContain(res.body.status);
    expect(res.body).toHaveProperty('db');
  });

  describe('auth walls (401 without token)', () => {
    for (const [method, path] of [
      ['get', '/api/documents/list'],
      ['get', '/api/questions/bookmarked'],
      ['get', '/api/performance'],
      ['post', '/api/questions/submit'],
      ['get', '/api/ai/chat/history'],
      ['get', '/api/tests'],
      ['get', '/api/auth/profile'],
    ]) {
      test(`${method.toUpperCase()} ${path}`, async () => {
        const res = await request(app)[method](path);
        expect(res.status).toBe(401);
      });
    }
  });

  describe('register validation', () => {
    test('missing fields → 400', async () => {
      const res = await request(app).post('/api/auth/register').send({});
      expect(res.status).toBe(400);
    });

    test('short password → 400', async () => {
      const res = await request(app).post('/api/auth/register')
        .send({ name: 'T', email: 't@example.com', password: 'short' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/8/);
    });

    test('bad email → 400', async () => {
      const res = await request(app).post('/api/auth/register')
        .send({ name: 'T', email: 'not-an-email', password: 'longenough123' });
      expect(res.status).toBe(400);
    });
  });

  test('POST /api/auth/login with empty body → 400', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });
});
