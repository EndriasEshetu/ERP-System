import { Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma.service.js';
import {
  CreatePurchaseOrderInput,
  PurchaseOrderDto,
  PurchaseOrderStatus,
  CreateGoodsReceiptInput,
  GoodsReceiptDto,
  ProductType,
} from '@erp/shared';
import { Decimal } from '@prisma/client/runtime/library';

const RECEIVABLE_STATUSES: readonly PurchaseOrderStatus[] = ['APPROVED', 'PARTIALLY_RECEIVED'];

const STATUS_TRANSITIONS: Record<PurchaseOrderStatus, readonly PurchaseOrderStatus[]> = {
  DRAFT: ['SUBMITTED', 'CANCELLED'],
  SUBMITTED: ['APPROVED', 'CANCELLED'],
  APPROVED: ['CANCELLED'],
  PARTIALLY_RECEIVED: [],
  COMPLETED: [],
  CANCELLED: [],
};

const PARTIAL_CLOSE_MESSAGE =
  'A partly received purchase order cannot be cancelled or closed. Receive the remaining quantity to complete it.';

async function lockPurchaseOrder(
  tx: Prisma.TransactionClient,
  organizationId: string,
  purchaseOrderId: string
): Promise<void> {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT id
    FROM purchase_orders
    WHERE id = ${purchaseOrderId}
      AND organization_id = ${organizationId}
    FOR UPDATE
  `;
  if (rows.length === 0) {
    throw new Error('Purchase order not found');
  }
}

export class PurchaseService {
  async list(organizationId: string, status?: PurchaseOrderStatus): Promise<PurchaseOrderDto[]> {
    const where: any = { organizationId };
    if (status) where.status = status;

    const orders = await prisma.purchaseOrder.findMany({
      where,
      include: {
        supplier: true,
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((o) => ({
      id: o.id,
      organizationId: o.organizationId,
      orderNumber: o.orderNumber,
      supplierId: o.supplierId,
      supplier: o.supplier,
      status: o.status,
      orderDate: o.orderDate,
      expectedDate: o.expectedDate,
      totalAmount: Number(o.totalAmount),
      notes: o.notes,
      createdBy: o.createdBy,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      items: o.items.map((it) => ({
        id: it.id,
        purchaseOrderId: it.purchaseOrderId,
        productId: it.productId,
        product: {
          id: it.product.id,
          organizationId: it.product.organizationId,
          sku: it.product.sku,
          name: it.product.name,
          type: it.product.type as ProductType,
          uomId: it.product.uomId,
          costPrice: Number(it.product.costPrice),
          salePrice: Number(it.product.salePrice),
          reorderPoint: it.product.reorderPoint,
          isActive: it.product.isActive,
          createdAt: it.product.createdAt,
          updatedAt: it.product.updatedAt,
        },
        orderedQty: Number(it.orderedQty),
        receivedQty: Number(it.receivedQty),
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
      })),
    }));
  }

  async getById(organizationId: string, id: string): Promise<PurchaseOrderDto | null> {
    const o = await prisma.purchaseOrder.findFirst({
      where: { id, organizationId },
      include: {
        supplier: true,
        items: {
          include: { product: true },
        },
      },
    });

    if (!o) return null;

    return {
      id: o.id,
      organizationId: o.organizationId,
      orderNumber: o.orderNumber,
      supplierId: o.supplierId,
      supplier: o.supplier,
      status: o.status,
      orderDate: o.orderDate,
      expectedDate: o.expectedDate,
      totalAmount: Number(o.totalAmount),
      notes: o.notes,
      createdBy: o.createdBy,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      items: o.items.map((it) => ({
        id: it.id,
        purchaseOrderId: it.purchaseOrderId,
        productId: it.productId,
        product: {
          id: it.product.id,
          organizationId: it.product.organizationId,
          sku: it.product.sku,
          name: it.product.name,
          type: it.product.type as ProductType,
          uomId: it.product.uomId,
          costPrice: Number(it.product.costPrice),
          salePrice: Number(it.product.salePrice),
          reorderPoint: it.product.reorderPoint,
          isActive: it.product.isActive,
          createdAt: it.product.createdAt,
          updatedAt: it.product.updatedAt,
        },
        orderedQty: Number(it.orderedQty),
        receivedQty: Number(it.receivedQty),
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
      })),
    };
  }

  async create(
    organizationId: string,
    userId: string,
    input: CreatePurchaseOrderInput
  ): Promise<PurchaseOrderDto> {
    if (!input.items || input.items.length === 0) {
      throw new Error('Purchase order must have at least one line item');
    }

    // Verify supplier exists
    const supplier = await prisma.supplier.findFirst({
      where: { id: input.supplierId, organizationId },
    });
    if (!supplier) {
      throw new Error('Supplier not found in this organization');
    }

    // Verify all line-item products belong to this organization
    const uniqueProductIds = [...new Set(input.items.map((item) => item.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: uniqueProductIds }, organizationId },
      select: { id: true },
    });
    if (products.length !== uniqueProductIds.length) {
      throw new Error('One or more products were not found in this organization');
    }

    // Generate readable order number: PO-YYYYMM-XXXX
    const count = await prisma.purchaseOrder.count({ where: { organizationId } });
    const orderNumber = `PO-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(count + 1).padStart(4, '0')}`;

    let totalAmount = new Decimal(0);
    const itemData = input.items.map((item) => {
      const orderedQty = new Decimal(item.orderedQty);
      const unitPrice = new Decimal(item.unitPrice);
      const totalPrice = orderedQty.mul(unitPrice);
      totalAmount = totalAmount.add(totalPrice);

      return {
        productId: item.productId,
        orderedQty,
        receivedQty: new Decimal(0),
        unitPrice,
        totalPrice,
      };
    });

    const created = await prisma.purchaseOrder.create({
      data: {
        organizationId,
        orderNumber,
        supplierId: input.supplierId,
        status: 'DRAFT',
        expectedDate: input.expectedDate ? new Date(input.expectedDate) : null,
        totalAmount,
        notes: input.notes?.trim() || null,
        createdBy: userId,
        items: {
          create: itemData,
        },
      },
      include: {
        supplier: true,
        items: {
          include: { product: true },
        },
      },
    });

    return {
      id: created.id,
      organizationId: created.organizationId,
      orderNumber: created.orderNumber,
      supplierId: created.supplierId,
      supplier: created.supplier,
      status: created.status,
      orderDate: created.orderDate,
      expectedDate: created.expectedDate,
      totalAmount: Number(created.totalAmount),
      notes: created.notes,
      createdBy: created.createdBy,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
      items: created.items.map((it) => ({
        id: it.id,
        purchaseOrderId: it.purchaseOrderId,
        productId: it.productId,
        product: {
          id: it.product.id,
          organizationId: it.product.organizationId,
          sku: it.product.sku,
          name: it.product.name,
          type: it.product.type as ProductType,
          uomId: it.product.uomId,
          costPrice: Number(it.product.costPrice),
          salePrice: Number(it.product.salePrice),
          reorderPoint: it.product.reorderPoint,
          isActive: it.product.isActive,
          createdAt: it.product.createdAt,
          updatedAt: it.product.updatedAt,
        },
        orderedQty: Number(it.orderedQty),
        receivedQty: Number(it.receivedQty),
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
      })),
    };
  }

  async updateStatus(
    organizationId: string,
    id: string,
    status: PurchaseOrderStatus,
    notes?: string
  ): Promise<PurchaseOrderDto> {
    const updated = await prisma.$transaction(async (tx) => {
      await lockPurchaseOrder(tx, organizationId, id);
      const existing = await tx.purchaseOrder.findFirst({
        where: { id, organizationId },
        include: { items: true },
      });
      if (!existing) {
        throw new Error('Purchase order not found');
      }

      if (status === 'CANCELLED' && existing.status === 'PARTIALLY_RECEIVED') {
        throw new Error(PARTIAL_CLOSE_MESSAGE);
      }

      const allowed = STATUS_TRANSITIONS[existing.status];
      if (!allowed.includes(status)) {
        throw new Error(`Cannot change purchase order from ${existing.status} to ${status}`);
      }

      const goodsReceived = existing.items.some((item) =>
        new Decimal(item.receivedQty).greaterThan(0)
      );
      if (status === 'CANCELLED' && goodsReceived) {
        throw new Error(PARTIAL_CLOSE_MESSAGE);
      }

      return tx.purchaseOrder.update({
        where: { id },
        data: {
          status,
          notes: notes !== undefined ? notes : undefined,
        },
        include: {
          supplier: true,
          items: {
            include: { product: true },
          },
        },
      });
    });

    return {
      id: updated.id,
      organizationId: updated.organizationId,
      orderNumber: updated.orderNumber,
      supplierId: updated.supplierId,
      supplier: updated.supplier,
      status: updated.status,
      orderDate: updated.orderDate,
      expectedDate: updated.expectedDate,
      totalAmount: Number(updated.totalAmount),
      notes: updated.notes,
      createdBy: updated.createdBy,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      items: updated.items.map((it) => ({
        id: it.id,
        purchaseOrderId: it.purchaseOrderId,
        productId: it.productId,
        orderedQty: Number(it.orderedQty),
        receivedQty: Number(it.receivedQty),
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
      })),
    };
  }

  /**
   * Non-Functional ACID Guarantee:
   * Receiving goods automatically increments warehouse stock levels,
   * creates immutable stock movement ledger entries, and updates PO fulfillment status.
   */
  async receiveGoods(
    organizationId: string,
    userId: string,
    input: CreateGoodsReceiptInput
  ): Promise<GoodsReceiptDto> {
    return prisma.$transaction(async (tx) => {
      await lockPurchaseOrder(tx, organizationId, input.purchaseOrderId);

      const po = await tx.purchaseOrder.findFirst({
        where: { id: input.purchaseOrderId, organizationId },
        include: { items: true },
      });

      if (!po) {
        throw new Error('Purchase order not found');
      }

      if (!RECEIVABLE_STATUSES.includes(po.status)) {
        throw new Error(
          `Goods can be received only when the purchase order is APPROVED or PARTIALLY_RECEIVED (current status: ${po.status})`
        );
      }

      const warehouse = await tx.warehouse.findFirst({
        where: { id: input.warehouseId, organizationId },
      });
      if (!warehouse) {
        throw new Error('Receiving warehouse not found');
      }

      const incomingByProduct = new Map<string, Decimal>();
      for (const item of input.items) {
        const qty = new Decimal(item.quantity);
        if (!qty.greaterThan(0)) {
          throw new Error('Received quantity must be greater than zero');
        }
        const current = incomingByProduct.get(item.productId) ?? new Decimal(0);
        incomingByProduct.set(item.productId, current.plus(qty));
      }

      const uniqueProductIds = [...incomingByProduct.keys()];
      const orgProducts = await tx.product.findMany({
        where: { id: { in: uniqueProductIds }, organizationId },
        select: { id: true },
      });
      if (orgProducts.length !== uniqueProductIds.length) {
        throw new Error('One or more products were not found in this organization');
      }

      const lineAdditions = new Map<string, Decimal>();
      for (const [productId, incoming] of incomingByProduct) {
        const lines = po.items.filter((line) => line.productId === productId);
        if (lines.length === 0) {
          throw new Error(`Product ${productId} is not on purchase order ${po.orderNumber}`);
        }

        const ordered = lines.reduce((sum, line) => sum.plus(line.orderedQty), new Decimal(0));
        const alreadyReceived = lines.reduce(
          (sum, line) => sum.plus(line.receivedQty),
          new Decimal(0)
        );
        if (alreadyReceived.plus(incoming).greaterThan(ordered)) {
          throw new Error(
            `Cannot receive ${incoming.toString()} for product ${productId} on ${po.orderNumber}; ordered ${ordered.toString()} and ${alreadyReceived.toString()} already received`
          );
        }

        let remaining = incoming;
        for (const line of lines) {
          const lineRemaining = new Decimal(line.orderedQty).minus(line.receivedQty);
          if (lineRemaining.lessThanOrEqualTo(0)) continue;
          const take = lineRemaining.greaterThan(remaining) ? remaining : lineRemaining;
          if (take.greaterThan(0)) {
            lineAdditions.set(line.id, take);
            remaining = remaining.minus(take);
          }
          if (remaining.lessThanOrEqualTo(0)) break;
        }
        if (remaining.greaterThan(0)) {
          throw new Error(
            `Cannot receive ${incoming.toString()} for product ${productId} on ${po.orderNumber}; ordered ${ordered.toString()} and ${alreadyReceived.toString()} already received`
          );
        }
      }

      // 3. Generate Receipt Number: GRN-YYYYMM-XXXX
      const grnCount = await tx.goodsReceipt.count({ where: { organizationId } });
      const receiptNumber = `GRN-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(grnCount + 1).padStart(4, '0')}`;

      // 4. Create Goods Receipt
      const receipt = await tx.goodsReceipt.create({
        data: {
          organizationId,
          receiptNumber,
          purchaseOrderId: po.id,
          warehouseId: input.warehouseId,
          receivedBy: userId,
          notes: input.notes?.trim() || null,
          items: {
            create: input.items.map((it) => ({
              productId: it.productId,
              quantity: new Decimal(it.quantity),
            })),
          },
        },
        include: {
          items: true,
          warehouse: true,
        },
      });

      for (const [lineId, addQty] of lineAdditions) {
        await tx.purchaseOrderItem.update({
          where: { id: lineId },
          data: { receivedQty: { increment: addQty } },
        });
      }

      for (const item of input.items) {
        const qty = new Decimal(item.quantity);

        // Upsert stock level in destination warehouse
        const currentStock = await tx.stockLevel.findUnique({
          where: {
            organizationId_productId_warehouseId: {
              organizationId,
              productId: item.productId,
              warehouseId: input.warehouseId,
            },
          },
        });

        if (currentStock) {
          await tx.stockLevel.update({
            where: { id: currentStock.id },
            data: { quantityOnHand: { increment: qty } },
          });
        } else {
          await tx.stockLevel.create({
            data: {
              organizationId,
              productId: item.productId,
              warehouseId: input.warehouseId,
              quantityOnHand: qty,
              reservedQty: new Decimal(0),
            },
          });
        }

        // Create Stock Movement Ledger entry
        await tx.stockMovement.create({
          data: {
            organizationId,
            productId: item.productId,
            destWarehouseId: input.warehouseId,
            quantity: qty,
            type: 'RECEIPT',
            referenceNumber: receiptNumber,
            notes: `Received against ${po.orderNumber}`,
            createdBy: userId,
          },
        });
      }

      // 6. Recalculate PO overall status
      const updatedPoItems = await tx.purchaseOrderItem.findMany({
        where: { purchaseOrderId: po.id },
      });

      const allCompleted = updatedPoItems.every(
        (it) => Number(it.receivedQty) >= Number(it.orderedQty)
      );

      await tx.purchaseOrder.update({
        where: { id: po.id },
        data: {
          status: allCompleted ? 'COMPLETED' : 'PARTIALLY_RECEIVED',
        },
      });

      return {
        id: receipt.id,
        organizationId: receipt.organizationId,
        receiptNumber: receipt.receiptNumber,
        purchaseOrderId: receipt.purchaseOrderId,
        warehouseId: receipt.warehouseId,
        warehouse: receipt.warehouse,
        receivedDate: receipt.receivedDate,
        receivedBy: receipt.receivedBy,
        notes: receipt.notes,
        createdAt: receipt.createdAt,
        updatedAt: receipt.createdAt,
        items: receipt.items.map((it) => ({
          id: it.id,
          goodsReceiptId: it.goodsReceiptId,
          productId: it.productId,
          quantity: Number(it.quantity),
        })),
      };
    });
  }
}

export const purchaseService = new PurchaseService();
