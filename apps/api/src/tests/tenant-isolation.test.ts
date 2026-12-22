import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { prisma } from '../database/prisma.service.js';

const app = createApp();

function extractCookie(setCookie: string[] | string | undefined): string {
  const first = Array.isArray(setCookie) ? setCookie[0] : setCookie;
  if (!first) throw new Error('Missing set-cookie header');
  return first.split(';')[0] ?? '';
}

describe('Multi-Tenant Isolation & Cross-Organization References', () => {
  const createdUserIds: string[] = [];
  const createdOrgIds: string[] = [];

  let cookieA = '';
  let cookieB = '';
  let orgAId = '';
  let orgBId = '';

  let uomAId = '';
  let catAId = '';
  let prodAId = '';
  let whAId = '';
  let supAId = '';
  let poAId = '';

  let uomBId = '';
  let prodBId = '';
  let whBId = '';
  let supBId = '';
  let poBId = '';

  beforeAll(async () => {
    const ts = Date.now();

    const regA = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Tenant A', email: `tenanta_${ts}@example.com`, password: 'TestPassword123' });
    expect(regA.status).toBe(201);
    createdUserIds.push(regA.body.data.user.id);
    cookieA = extractCookie(regA.headers['set-cookie']);

    const regB = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Tenant B', email: `tenantb_${ts}@example.com`, password: 'TestPassword123' });
    expect(regB.status).toBe(201);
    createdUserIds.push(regB.body.data.user.id);
    cookieB = extractCookie(regB.headers['set-cookie']);

    const orgA = await request(app)
      .post('/api/v1/organizations')
      .set('Cookie', cookieA)
      .send({ name: 'Org Alpha', slug: `org-alpha-${ts}` });
    expect(orgA.status).toBe(201);
    orgAId = orgA.body.data.organization.id;
    createdOrgIds.push(orgAId);

    // Duplicate slug must return 409
    const dupSlug = await request(app)
      .post('/api/v1/organizations')
      .set('Cookie', cookieB)
      .send({ name: 'Org Alpha Clone', slug: `org-alpha-${ts}` });
    expect(dupSlug.status).toBe(409);

    // Second org for same user must return 409
    const secondOrg = await request(app)
      .post('/api/v1/organizations')
      .set('Cookie', cookieA)
      .send({ name: 'Org Alpha 2', slug: `org-alpha2-${ts}` });
    expect(secondOrg.status).toBe(409);

    const orgB = await request(app)
      .post('/api/v1/organizations')
      .set('Cookie', cookieB)
      .send({ name: 'Org Beta', slug: `org-beta-${ts}` });
    expect(orgB.status).toBe(201);
    orgBId = orgB.body.data.organization.id;
    createdOrgIds.push(orgBId);

    // Seed Org A resources
    uomAId = (
      await request(app)
        .post('/api/v1/uom')
        .set('Cookie', cookieA)
        .send({ name: 'Box', symbol: 'box' })
    ).body.data.id;
    catAId = (
      await request(app).post('/api/v1/categories').set('Cookie', cookieA).send({ name: 'CatA' })
    ).body.data.id;
    prodAId = (
      await request(app)
        .post('/api/v1/products')
        .set('Cookie', cookieA)
        .send({ sku: 'A-1', name: 'Prod A', uomId: uomAId, categoryId: catAId })
    ).body.data.id;
    whAId = (
      await request(app)
        .post('/api/v1/warehouses')
        .set('Cookie', cookieA)
        .send({ name: 'WH A', code: 'WHA' })
    ).body.data.id;
    supAId = (
      await request(app)
        .post('/api/v1/suppliers')
        .set('Cookie', cookieA)
        .send({ name: 'Sup A', code: 'SUPA' })
    ).body.data.id;
    poAId = (
      await request(app)
        .post('/api/v1/purchases')
        .set('Cookie', cookieA)
        .send({ supplierId: supAId, items: [{ productId: prodAId, orderedQty: 5, unitPrice: 10 }] })
    ).body.data.id;

    // Seed Org B resources
    uomBId = (
      await request(app)
        .post('/api/v1/uom')
        .set('Cookie', cookieB)
        .send({ name: 'Piece', symbol: 'pcs' })
    ).body.data.id;
    prodBId = (
      await request(app)
        .post('/api/v1/products')
        .set('Cookie', cookieB)
        .send({ sku: 'B-1', name: 'Prod B', uomId: uomBId })
    ).body.data.id;
    whBId = (
      await request(app)
        .post('/api/v1/warehouses')
        .set('Cookie', cookieB)
        .send({ name: 'WH B', code: 'WHB' })
    ).body.data.id;
    supBId = (
      await request(app)
        .post('/api/v1/suppliers')
        .set('Cookie', cookieB)
        .send({ name: 'Sup B', code: 'SUPB' })
    ).body.data.id;
    poBId = (
      await request(app)
        .post('/api/v1/purchases')
        .set('Cookie', cookieB)
        .send({ supplierId: supBId, items: [{ productId: prodBId, orderedQty: 5, unitPrice: 10 }] })
    ).body.data.id;
  });

  afterAll(async () => {
    for (const orgId of createdOrgIds) {
      await prisma.goodsReceipt.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
      await prisma.purchaseOrder.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
      await prisma.stockMovement.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
      await prisma.stockLevel.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
      await prisma.product.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
      await prisma.category.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
      await prisma.unitOfMeasurement
        .deleteMany({ where: { organizationId: orgId } })
        .catch(() => {});
      await prisma.warehouse.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
      await prisma.supplier.deleteMany({ where: { organizationId: orgId } }).catch(() => {});
      await prisma.organization.delete({ where: { id: orgId } }).catch(() => {});
    }
    for (const userId of createdUserIds) {
      await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it('prevents Org B from reading, updating, or deleting Org A records even with spoofed x-organization-id', async () => {
    const listB = await request(app)
      .get('/api/v1/products')
      .set('Cookie', cookieB)
      .set('x-organization-id', orgAId);
    expect(listB.status).toBe(200);
    expect(
      listB.body.data.items.every((p: { organizationId: string }) => p.organizationId === orgBId)
    ).toBe(true);

    const getProdA = await request(app)
      .get(`/api/v1/products/${prodAId}`)
      .set('Cookie', cookieB)
      .set('x-organization-id', orgAId);
    expect(getProdA.status).toBe(404);

    const updProdA = await request(app)
      .put(`/api/v1/products/${prodAId}`)
      .set('Cookie', cookieB)
      .set('x-organization-id', orgAId)
      .send({ name: 'Hacked' });
    expect([400, 404]).toContain(updProdA.status);

    const delProdA = await request(app)
      .delete(`/api/v1/products/${prodAId}`)
      .set('Cookie', cookieB)
      .set('x-organization-id', orgAId);
    expect([400, 404]).toContain(delProdA.status);
  });

  it('blocks cross-organization foreign references on categories, products, movements, POs, and goods receipts', async () => {
    const crossParentCat = await request(app)
      .post('/api/v1/categories')
      .set('Cookie', cookieB)
      .send({ name: 'CatB', parentId: catAId });
    expect(crossParentCat.status).toBe(400);

    const crossUomProd = await request(app)
      .post('/api/v1/products')
      .set('Cookie', cookieB)
      .send({ sku: 'X1', name: 'X1', uomId: uomAId });
    expect(crossUomProd.status).toBe(400);

    const crossCatProd = await request(app)
      .post('/api/v1/products')
      .set('Cookie', cookieB)
      .send({ sku: 'X2', name: 'X2', uomId: uomBId, categoryId: catAId });
    expect(crossCatProd.status).toBe(400);

    const crossMovProd = await request(app)
      .post('/api/v1/inventory/movements')
      .set('Cookie', cookieB)
      .send({ productId: prodAId, destWarehouseId: whBId, quantity: 1, type: 'RECEIPT' });
    expect(crossMovProd.status).toBe(400);

    const crossMovWh = await request(app)
      .post('/api/v1/inventory/movements')
      .set('Cookie', cookieB)
      .send({ productId: prodBId, destWarehouseId: whAId, quantity: 1, type: 'RECEIPT' });
    expect(crossMovWh.status).toBe(400);

    const crossPoSup = await request(app)
      .post('/api/v1/purchases')
      .set('Cookie', cookieB)
      .send({ supplierId: supAId, items: [{ productId: prodBId, orderedQty: 1, unitPrice: 5 }] });
    expect(crossPoSup.status).toBe(400);

    const crossPoProd = await request(app)
      .post('/api/v1/purchases')
      .set('Cookie', cookieB)
      .send({ supplierId: supBId, items: [{ productId: prodAId, orderedQty: 1, unitPrice: 5 }] });
    expect(crossPoProd.status).toBe(400);

    const crossGrnPo = await request(app)
      .post('/api/v1/purchases/receive')
      .set('Cookie', cookieB)
      .send({
        purchaseOrderId: poAId,
        warehouseId: whBId,
        items: [{ productId: prodAId, quantity: 1 }],
      });
    expect(crossGrnPo.status).toBe(400);

    const crossGrnWh = await request(app)
      .post('/api/v1/purchases/receive')
      .set('Cookie', cookieB)
      .send({
        purchaseOrderId: poBId,
        warehouseId: whAId,
        items: [{ productId: prodBId, quantity: 1 }],
      });
    expect(crossGrnWh.status).toBe(400);

    const crossGrnProd = await request(app)
      .post('/api/v1/purchases/receive')
      .set('Cookie', cookieB)
      .send({
        purchaseOrderId: poBId,
        warehouseId: whBId,
        items: [{ productId: prodAId, quantity: 1 }],
      });
    expect(crossGrnProd.status).toBe(400);
  });
});
