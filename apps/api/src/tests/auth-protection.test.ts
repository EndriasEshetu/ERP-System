import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { prisma } from '../database/prisma.service.js';

const app = createApp();

const BUSINESS_ROUTES: Array<{ method: 'get'; path: string }> = [
  { method: 'get', path: '/api/v1/uom' },
  { method: 'get', path: '/api/v1/categories' },
  { method: 'get', path: '/api/v1/products' },
  { method: 'get', path: '/api/v1/warehouses' },
  { method: 'get', path: '/api/v1/inventory/levels' },
  { method: 'get', path: '/api/v1/suppliers' },
  { method: 'get', path: '/api/v1/purchases' },
  { method: 'get', path: '/api/v1/notifications' },
  { method: 'get', path: '/api/v1/dashboard/operations' },
];

describe('Authentication & Route Protection', () => {
  const createdUserIds: string[] = [];
  const createdOrgIds: string[] = [];

  afterAll(async () => {
    for (const orgId of createdOrgIds) {
      await prisma.organization.delete({ where: { id: orgId } }).catch(() => {});
    }
    for (const userId of createdUserIds) {
      await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it('keeps /health public and returns 404 for unknown routes', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);

    const missing = await request(app).get('/api/v1/nonexistent-route');
    expect(missing.status).toBe(404);
  });

  it('rejects unauthenticated requests to all 9 business routers with 401', async () => {
    for (const route of BUSINESS_ROUTES) {
      const res = await request(app)[route.method](route.path);
      expect(res.status, `Expected 401 for ${route.path}`).toBe(401);
    }
  });

  it('returns 403 ORGANIZATION_REQUIRED for authenticated user without membership, then 200 after org creation', async () => {
    const ts = Date.now();
    const email = `auth_test_${ts}@example.com`;
    const password = 'TestPassword123';

    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Auth Test User', email, password });
    expect(reg.status).toBe(201);
    const userId = reg.body.data.user.id as string;
    createdUserIds.push(userId);

    const setCookie = reg.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    const cookie = Array.isArray(setCookie)
      ? setCookie[0].split(';')[0]
      : String(setCookie).split(';')[0];

    // Spoofed x-organization-id must be ignored
    const noOrg = await request(app)
      .get('/api/v1/products')
      .set('Cookie', cookie)
      .set('x-organization-id', '00000000-0000-0000-0000-000000000001');
    expect(noOrg.status).toBe(403);
    expect(noOrg.body.errors?.[0]?.code).toBe('ORGANIZATION_REQUIRED');

    // Login endpoint remains public and issues session cookie
    const login = await request(app).post('/api/v1/auth/login').send({ email, password });
    expect(login.status).toBe(200);

    // Create organization for user
    const orgRes = await request(app)
      .post('/api/v1/organizations')
      .set('Cookie', cookie)
      .send({ name: `Auth Org ${ts}`, slug: `auth-org-${ts}` });
    expect(orgRes.status).toBe(201);
    createdOrgIds.push(orgRes.body.data.organization.id);

    // All 9 business routes now succeed
    for (const route of BUSINESS_ROUTES) {
      const res = await request(app)[route.method](route.path).set('Cookie', cookie);
      expect(res.status, `Expected 200 for ${route.path}`).toBe(200);
    }
  });
});
