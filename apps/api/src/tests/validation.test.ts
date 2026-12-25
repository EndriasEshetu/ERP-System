import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { prisma } from '../database/prisma.service.js';

const app = createApp();

describe('P1.6 Request Validation & AppError Handling', () => {
  const createdUserIds: string[] = [];
  const createdOrgIds: string[] = [];

  let cookie = '';
  let orgId = '';
  let uomId = '';
  let productId = '';
  let warehouseId = '';
  let supplierId = '';

  beforeAll(async () => {
    const ts = Date.now();
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Val User', email: `val_${ts}@example.com`, password: 'TestPassword123' });
    expect(reg.status).toBe(201);
    createdUserIds.push(reg.body.data.user.id);
    const setCookie = reg.headers['set-cookie'];
    cookie = (Array.isArray(setCookie) ? setCookie[0] : String(setCookie)).split(';')[0] ?? '';

    const orgRes = await request(app)
      .post('/api/v1/organizations')
      .set('Cookie', cookie)
      .send({ name: 'Val Org', slug: `val-org-${ts}` });
    expect(orgRes.status).toBe(201);
    orgId = orgRes.body.data.organization.id;
    createdOrgIds.push(orgId);
  });

  afterAll(async () => {
    for (const id of createdOrgIds) {
      await prisma.goodsReceipt.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.purchaseOrder.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.stockMovement.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.stockLevel.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.product.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.category.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.unitOfMeasurement.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.warehouse.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.supplier.deleteMany({ where: { organizationId: id } }).catch(() => {});
      await prisma.organization.delete({ where: { id } }).catch(() => {});
    }
    for (const uid of createdUserIds) {
      await prisma.user.delete({ where: { id: uid } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it('returns 422 with errors[] for invalid payloads and params across all 8 modules', async () => {
    const checks = [
      request(app).post('/api/v1/uom').set('Cookie', cookie).send({ name: '' }),
      request(app).get('/api/v1/uom/not-a-uuid').set('Cookie', cookie),
      request(app)
        .post('/api/v1/categories')
        .set('Cookie', cookie)
        .send({ name: 'Cat', parentId: 'bad-uuid' }),
      request(app)
        .post('/api/v1/products')
        .set('Cookie', cookie)
        .send({ sku: 'S1', name: 'P1', uomId: 'bad', costPrice: -5 }),
      request(app).post('/api/v1/warehouses').set('Cookie', cookie).send({ name: 'WH' }),
      request(app)
        .post('/api/v1/inventory/movements')
        .set('Cookie', cookie)
        .send({ productId: 'bad', quantity: -1, type: 'INVALID' }),
      request(app)
        .post('/api/v1/inventory/adjust')
        .set('Cookie', cookie)
        .send({ productId: 'bad', warehouseId: 'bad', actualQuantity: -2 }),
      request(app)
        .post('/api/v1/suppliers')
        .set('Cookie', cookie)
        .send({ name: 'Sup', code: 'S1', email: 'not-an-email' }),
      request(app)
        .post('/api/v1/purchases')
        .set('Cookie', cookie)
        .send({ supplierId: 'bad', items: [] }),
      request(app)
        .post('/api/v1/purchases/receive')
        .set('Cookie', cookie)
        .send({ purchaseOrderId: 'bad', warehouseId: 'bad', items: [] }),
      request(app).patch('/api/v1/notifications/not-a-uuid/read').set('Cookie', cookie),
    ];

    const results = await Promise.all(checks);
    for (const res of results) {
      expect(res.status, `Expected 422, got ${res.status}: ${JSON.stringify(res.body)}`).toBe(422);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
      expect(res.body.errors.length).toBeGreaterThan(0);
    }
  });

  it('handles empty optional strings, numeric strings, partial updates, and ignores client organizationId/createdBy', async () => {
    const fakeOrgId = '99999999-9999-9999-9999-999999999999';

    // 1. UoM with empty category string + injected organizationId
    const uomRes = await request(app)
      .post('/api/v1/uom')
      .set('Cookie', cookie)
      .send({ name: 'Kilogram', symbol: 'kg', category: '', organizationId: fakeOrgId });
    expect(uomRes.status).toBe(201);
    expect(uomRes.body.success).toBe(true);
    expect(uomRes.body.data.organizationId).toBe(orgId);
    uomId = uomRes.body.data.id;

    // 2. Category with empty code & parentId
    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Cookie', cookie)
      .send({ name: 'Hardware', code: '', parentId: '' });
    expect(catRes.status).toBe(201);

    // 3. Product with numeric strings and empty optional fields
    const prodRes = await request(app).post('/api/v1/products').set('Cookie', cookie).send({
      sku: 'VAL-001',
      name: 'Steel Bolt',
      uomId,
      categoryId: '',
      description: '',
      costPrice: '12.50',
      salePrice: '20',
      reorderPoint: '5',
    });
    expect(prodRes.status).toBe(201);
    expect(prodRes.body.data.costPrice).toBe(12.5);
    expect(prodRes.body.data.salePrice).toBe(20);
    productId = prodRes.body.data.id;

    // Partial update must NOT overwrite omitted fields (e.g. costPrice, salePrice, isActive)
    const prodUpd = await request(app)
      .put(`/api/v1/products/${productId}`)
      .set('Cookie', cookie)
      .send({ name: 'Steel Bolt v2' });
    expect(prodUpd.status).toBe(200);
    expect(prodUpd.body.data.name).toBe('Steel Bolt v2');
    expect(prodUpd.body.data.costPrice).toBe(12.5);
    expect(prodUpd.body.data.isActive).toBe(true);

    // 4. Warehouse with empty address
    const whRes = await request(app)
      .post('/api/v1/warehouses')
      .set('Cookie', cookie)
      .send({ name: 'Main WH', code: 'MWH', address: '' });
    expect(whRes.status).toBe(201);
    warehouseId = whRes.body.data.id;

    // 5. Supplier with empty optional email/phone/address/taxId
    const supRes = await request(app)
      .post('/api/v1/suppliers')
      .set('Cookie', cookie)
      .send({ name: 'Vendor Co', code: 'VND1', email: '', phone: '', address: '', taxId: '' });
    expect(supRes.status).toBe(201);
    supplierId = supRes.body.data.id;

    // 6. Stock movement with numeric string quantity
    const movRes = await request(app)
      .post('/api/v1/inventory/movements')
      .set('Cookie', cookie)
      .send({
        productId,
        destWarehouseId: warehouseId,
        quantity: '10',
        type: 'RECEIPT',
        referenceNumber: '',
        notes: '',
        createdBy: 'spoofed-user',
      });
    expect(movRes.status).toBe(201);
    expect(movRes.body.data.quantity).toBe(10);
    expect(movRes.body.data.createdBy).toBe(createdUserIds[0]);

    // 7. Purchase order with numeric string qty/price & empty expectedDate/notes
    const poRes = await request(app)
      .post('/api/v1/purchases')
      .set('Cookie', cookie)
      .send({
        supplierId,
        expectedDate: '',
        notes: '',
        items: [{ productId, orderedQty: '4', unitPrice: '12.5' }],
      });
    expect(poRes.status).toBe(201);
    expect(poRes.body.data.totalAmount).toBe(50);
  });
});
