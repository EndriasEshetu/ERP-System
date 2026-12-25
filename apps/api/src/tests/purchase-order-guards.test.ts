import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { prisma } from '../database/prisma.service.js';

const app = createApp();

interface Fixture {
  cookie: string;
  organizationId: string;
  productId: string;
  otherProductId: string;
  warehouseId: string;
  supplierId: string;
}

function extractCookie(setCookie: string[] | string | undefined): string {
  const first = Array.isArray(setCookie) ? setCookie[0] : setCookie;
  if (!first) throw new Error('Missing set-cookie header');
  return first.split(';')[0] ?? '';
}

describe('Purchase order state and receiving guards', () => {
  const createdUserIds: string[] = [];
  const createdOrgIds: string[] = [];
  let fixture: Fixture;

  beforeAll(async () => {
    const ts = Date.now();
    const register = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'PO Guard User',
        email: `po-guards-${ts}@example.com`,
        password: 'TestPassword123',
      });
    expect(register.status).toBe(201);
    createdUserIds.push(register.body.data.user.id);
    const cookie = extractCookie(register.headers['set-cookie']);

    const organization = await request(app)
      .post('/api/v1/organizations')
      .set('Cookie', cookie)
      .send({ name: 'PO Guard Org', slug: `po-guards-${ts}` });
    expect(organization.status).toBe(201);
    const organizationId = organization.body.data.organization.id as string;
    createdOrgIds.push(organizationId);

    const uom = await request(app)
      .post('/api/v1/uom')
      .set('Cookie', cookie)
      .send({ name: 'PO Guard Unit', symbol: `pg${ts}` });
    expect(uom.status).toBe(201);

    const product = await request(app)
      .post('/api/v1/products')
      .set('Cookie', cookie)
      .send({
        sku: `PO-GUARD-${ts}`,
        name: 'PO Guard Product',
        uomId: uom.body.data.id,
      });
    expect(product.status).toBe(201);

    const otherProduct = await request(app)
      .post('/api/v1/products')
      .set('Cookie', cookie)
      .send({
        sku: `PO-GUARD-OTHER-${ts}`,
        name: 'Product Not On PO',
        uomId: uom.body.data.id,
      });
    expect(otherProduct.status).toBe(201);

    const warehouse = await request(app)
      .post('/api/v1/warehouses')
      .set('Cookie', cookie)
      .send({ name: 'PO Guard Warehouse', code: `PGW-${ts}` });
    expect(warehouse.status).toBe(201);

    const supplier = await request(app)
      .post('/api/v1/suppliers')
      .set('Cookie', cookie)
      .send({ name: 'PO Guard Supplier', code: `PGS-${ts}` });
    expect(supplier.status).toBe(201);

    fixture = {
      cookie,
      organizationId,
      productId: product.body.data.id,
      otherProductId: otherProduct.body.data.id,
      warehouseId: warehouse.body.data.id,
      supplierId: supplier.body.data.id,
    };
  });

  afterAll(async () => {
    for (const organizationId of createdOrgIds) {
      await prisma.goodsReceipt.deleteMany({ where: { organizationId } });
      await prisma.purchaseOrder.deleteMany({ where: { organizationId } });
      await prisma.stockMovement.deleteMany({ where: { organizationId } });
      await prisma.stockLevel.deleteMany({ where: { organizationId } });
      await prisma.product.deleteMany({ where: { organizationId } });
      await prisma.unitOfMeasurement.deleteMany({ where: { organizationId } });
      await prisma.warehouse.deleteMany({ where: { organizationId } });
      await prisma.supplier.deleteMany({ where: { organizationId } });
      await prisma.organization.delete({ where: { id: organizationId } });
    }
    for (const userId of createdUserIds) {
      await prisma.user.delete({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  async function createOrder(orderedQty = 5): Promise<string> {
    const response = await request(app)
      .post('/api/v1/purchases')
      .set('Cookie', fixture.cookie)
      .send({
        supplierId: fixture.supplierId,
        items: [{ productId: fixture.productId, orderedQty, unitPrice: 10 }],
      });
    expect(response.status).toBe(201);
    return response.body.data.id as string;
  }

  async function setStatus(purchaseOrderId: string, status: string) {
    return request(app)
      .patch(`/api/v1/purchases/${purchaseOrderId}/status`)
      .set('Cookie', fixture.cookie)
      .send({ status });
  }

  async function receive(
    purchaseOrderId: string,
    items: Array<{ productId: string; quantity: number }>
  ) {
    return request(app).post('/api/v1/purchases/receive').set('Cookie', fixture.cookie).send({
      purchaseOrderId,
      warehouseId: fixture.warehouseId,
      items,
    });
  }

  async function getReceiptState(purchaseOrderId: string) {
    const [order, receiptCount, movementCount, stock] = await Promise.all([
      prisma.purchaseOrder.findUnique({
        where: { id: purchaseOrderId },
        include: { items: true },
      }),
      prisma.goodsReceipt.count({ where: { purchaseOrderId } }),
      prisma.stockMovement.count({
        where: { organizationId: fixture.organizationId, productId: fixture.productId },
      }),
      prisma.stockLevel.findUnique({
        where: {
          organizationId_productId_warehouseId: {
            organizationId: fixture.organizationId,
            productId: fixture.productId,
            warehouseId: fixture.warehouseId,
          },
        },
      }),
    ]);

    return {
      status: order?.status,
      receivedQty: order?.items[0]?.receivedQty.toString(),
      receiptCount,
      movementCount,
      stockQuantity: stock?.quantityOnHand.toString() ?? null,
    };
  }

  async function expectUnchanged(
    purchaseOrderId: string,
    state: Awaited<ReturnType<typeof getReceiptState>>
  ): Promise<void> {
    expect(await getReceiptState(purchaseOrderId)).toEqual(state);
  }

  it('enforces the order lifecycle and rejects invalid receipts without writes', async () => {
    const purchaseOrderId = await createOrder();
    const draftState = await getReceiptState(purchaseOrderId);

    expect(
      (await receive(purchaseOrderId, [{ productId: fixture.productId, quantity: 1 }])).status
    ).toBe(400);
    expect((await setStatus(purchaseOrderId, 'APPROVED')).status).toBe(400);
    expect((await setStatus(purchaseOrderId, 'PARTIALLY_RECEIVED')).status).toBe(400);
    expect((await setStatus(purchaseOrderId, 'COMPLETED')).status).toBe(400);
    await expectUnchanged(purchaseOrderId, draftState);

    expect((await setStatus(purchaseOrderId, 'SUBMITTED')).status).toBe(200);
    expect((await setStatus(purchaseOrderId, 'APPROVED')).status).toBe(200);
    const approvedState = await getReceiptState(purchaseOrderId);

    expect(
      (
        await receive(purchaseOrderId, [
          { productId: fixture.productId, quantity: 3 },
          { productId: fixture.productId, quantity: 3 },
        ])
      ).status
    ).toBe(400);
    expect(
      (await receive(purchaseOrderId, [{ productId: fixture.otherProductId, quantity: 1 }])).status
    ).toBe(400);
    expect(
      (await receive(purchaseOrderId, [{ productId: fixture.productId, quantity: 0 }])).status
    ).toBe(422);
    expect(approvedState.status).toBe('APPROVED');
    expect(approvedState.receivedQty).toBe('0');
    expect(approvedState.receiptCount).toBe(0);
    await expectUnchanged(purchaseOrderId, approvedState);

    expect(
      (await receive(purchaseOrderId, [{ productId: fixture.productId, quantity: 2 }])).status
    ).toBe(201);
    const partial = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: { items: true },
    });
    expect(partial?.status).toBe('PARTIALLY_RECEIVED');
    expect(partial?.items[0]?.receivedQty.toString()).toBe('2');
    const partialState = await getReceiptState(purchaseOrderId);

    expect((await setStatus(purchaseOrderId, 'CANCELLED')).status).toBe(400);
    expect((await setStatus(purchaseOrderId, 'COMPLETED')).status).toBe(400);
    expect(
      (
        await receive(purchaseOrderId, [
          { productId: fixture.productId, quantity: 2 },
          { productId: fixture.productId, quantity: 2 },
        ])
      ).status
    ).toBe(400);
    await expectUnchanged(purchaseOrderId, partialState);

    expect(
      (await receive(purchaseOrderId, [{ productId: fixture.productId, quantity: 3 }])).status
    ).toBe(201);
    const completed = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: { items: true },
    });
    expect(completed?.status).toBe('COMPLETED');
    expect(completed?.items[0]?.receivedQty.toString()).toBe('5');
    const completedState = await getReceiptState(purchaseOrderId);
    expect(
      (await receive(purchaseOrderId, [{ productId: fixture.productId, quantity: 1 }])).status
    ).toBe(400);
    await expectUnchanged(purchaseOrderId, completedState);
  });

  it('allows cancellation only before the first receipt', async () => {
    const purchaseOrderId = await createOrder();
    expect((await setStatus(purchaseOrderId, 'SUBMITTED')).status).toBe(200);
    expect((await setStatus(purchaseOrderId, 'APPROVED')).status).toBe(200);
    expect((await setStatus(purchaseOrderId, 'CANCELLED')).status).toBe(200);
    const cancelledState = await getReceiptState(purchaseOrderId);
    expect(
      (await receive(purchaseOrderId, [{ productId: fixture.productId, quantity: 1 }])).status
    ).toBe(400);
    await expectUnchanged(purchaseOrderId, cancelledState);
  });

  it('serializes simultaneous receipts so they cannot over-receive', async () => {
    const purchaseOrderId = await createOrder();
    expect((await setStatus(purchaseOrderId, 'SUBMITTED')).status).toBe(200);
    expect((await setStatus(purchaseOrderId, 'APPROVED')).status).toBe(200);
    const initialState = await getReceiptState(purchaseOrderId);

    const requests = await Promise.all([
      receive(purchaseOrderId, [{ productId: fixture.productId, quantity: 3 }]),
      receive(purchaseOrderId, [{ productId: fixture.productId, quantity: 3 }]),
    ]);
    expect(requests.map((response) => response.status).sort()).toEqual([201, 400]);

    const finalState = await getReceiptState(purchaseOrderId);
    expect(finalState.status).toBe('PARTIALLY_RECEIVED');
    expect(finalState.receivedQty).toBe('3');
    expect(finalState.receiptCount).toBe(1);
    expect(finalState.movementCount).toBe(initialState.movementCount + 1);
    expect(finalState.stockQuantity).toBe(String(Number(initialState.stockQuantity ?? 0) + 3));
  });
});
