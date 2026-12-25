import { z } from 'zod';
import { emptyToUndefined } from '../../middleware/validate.middleware.js';

export const createWarehouseSchema = z.object({
  name: z
    .string({ message: 'Warehouse name is required' })
    .trim()
    .min(1, 'Warehouse name is required')
    .max(120),
  code: z
    .string({ message: 'Warehouse code is required' })
    .trim()
    .min(1, 'Warehouse code is required')
    .max(40),
  address: emptyToUndefined(z.string().trim().max(300)),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const updateWarehouseSchema = createWarehouseSchema.partial();

export type CreateWarehouseBody = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseBody = z.infer<typeof updateWarehouseSchema>;
