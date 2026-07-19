import request from 'supertest';
import app from '../server.js';

describe('GET /health', () => {
  it('returns 200 and ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('Unknown route', () => {
  it('returns 404 with an error message', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});

describe('Protected routes without a token', () => {
  it.each(['/api/resume', '/api/dashboard', '/api/progress', '/api/reports'])(
    '%s returns 401',
    async (path) => {
      const res = await request(app).get(path);
      expect(res.statusCode).toBe(401);
    }
  );
});
