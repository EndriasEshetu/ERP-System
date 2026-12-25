import { z } from 'zod';
import { emptyToUndefined, uuidSchema } from '../../middleware/validate.middleware.js';

export const purchaseOrderStatusEnum = z.enum([
  'DRAFT',
  'SUBMITTED',
  'APPROVED',
  'PARTIALLY_RECEIVED',
  'COMPLETED',
  'CANCELLED',
]);

export const listPurchasesQuerySchema = z.object({
  status: emptyToUndefined(purchaseOrderStatusEnum),
});

export const createPurchaseSchema = z.object({
  supplierId: uuidSchema,
  expectedDate: emptyToUndefined(z.string().trim()),
  notes: emptyToUndefined(z.string().trim().max(1000)),
  items: z
    .array(
      z.object({
        productId: uuidSchema,
        orderedQty: z.coerce
          .number({ message: 'Ordered quantity must be a number' })
          .positive('Ordered quantity must be greater than zero'),
        unitPrice: z.coerce
          .number({ message: 'Unit price must be a number' })
          .min(0, 'Unit price cannot be negative'),
      })
    )
    .min(1, 'Purchase order must have at least one line item'),
});

export const updatePurchaseStatusSchema = z.object({
  status: purchaseOrderStatusEnum,
  notes: emptyToUndefined(z.string().trim().max(1000)),
});

export const receiveGoodsSchema = z.object({
  purchaseOrderId: uuidSchema,
  warehouseId: uuidSchema,
  notes: emptyToUndefined(z.string().trim().max(1000)),
  items: z
    .array(
      z.object({
        productId: uuidSchema,
        quantity: z.coerce
          .number({ message: 'Received quantity must be a number' })
          .positive('Received quantity must be greater than zero'),
      })
    )
    .min(1, 'At least one receiving item is required'),
});

export type ListPurchasesQuery = z.infer<typeof listPurchasesQuerySchema>;
export type CreatePurchaseBody = z.infer<typeof createPurchaseSchema>;
export type UpdatePurchaseStatusBody = z.infer<typeof updatePurchaseStatusSchema>;
export type ReceiveGoodsBody = z.infer<typeof receiveGoodsSchema>;
