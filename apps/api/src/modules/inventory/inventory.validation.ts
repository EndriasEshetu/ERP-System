import { z } from 'zod';
import { emptyToUndefined, uuidSchema } from '../../middleware/validate.middleware.js';

export const movementTypeEnum = z.enum([
  'RECEIPT',
  'DELIVERY',
  'INTERNAL',
  'ADJUSTMENT_IN',
  'ADJUSTMENT_OUT',
]);

export const stockLevelsQuerySchema = z.object({
  warehouseId: emptyToUndefined(uuidSchema),
  productId: emptyToUndefined(uuidSchema),
});

export const stockMovementsQuerySchema = z.object({
  productId: emptyToUndefined(uuidSchema),
  warehouseId: emptyToUndefined(uuidSchema),
  limit: emptyToUndefined(z.coerce.number().int().min(1).max(100)),
});

export const recordMovementSchema = z.object({
  productId: uuidSchema,
  sourceWarehouseId: emptyToUndefined(uuidSchema),
  destWarehouseId: emptyToUndefined(uuidSchema),
  quantity: z.coerce
    .number({ message: 'Quantity must be a number' })
    .positive('Quantity must be greater than zero'),
  type: movementTypeEnum,
  referenceNumber: emptyToUndefined(z.string().trim().max(100)),
  notes: emptyToUndefined(z.string().trim().max(1000)),
});

export const adjustStockSchema = z.object({
  productId: uuidSchema,
  warehouseId: uuidSchema,
  actualQuantity: z.coerce
    .number({ message: 'Actual quantity must be a number' })
    .min(0, 'Actual quantity cannot be negative'),
  reason: emptyToUndefined(z.string().trim().max(500)),
});

export const checkAvailabilitySchema = z.object({
  productId: uuidSchema,
  warehouseId: emptyToUndefined(uuidSchema),
  requiredQty: z.coerce
    .number({ message: 'Required quantity must be a number' })
    .min(0, 'Required quantity cannot be negative'),
});

export type StockLevelsQuery = z.infer<typeof stockLevelsQuerySchema>;
export type StockMovementsQuery = z.infer<typeof stockMovementsQuerySchema>;
export type RecordMovementBody = z.infer<typeof recordMovementSchema>;
export type AdjustStockBody = z.infer<typeof adjustStockSchema>;
export type CheckAvailabilityBody = z.infer<typeof checkAvailabilitySchema>;
