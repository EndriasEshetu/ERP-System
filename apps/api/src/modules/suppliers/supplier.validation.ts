import { z } from 'zod';
import { emptyToUndefined } from '../../middleware/validate.middleware.js';

export const createSupplierSchema = z.object({
  name: z
    .string({ message: 'Supplier name is required' })
    .trim()
    .min(1, 'Supplier name is required')
    .max(150),
  code: z
    .string({ message: 'Supplier code is required' })
    .trim()
    .min(1, 'Supplier code is required')
    .max(40),
  email: emptyToUndefined(z.string().trim().email('Invalid email format').max(255)),
  phone: emptyToUndefined(z.string().trim().max(50)),
  address: emptyToUndefined(z.string().trim().max(300)),
  taxId: emptyToUndefined(z.string().trim().max(60)),
  paymentTerms: emptyToUndefined(z.string().trim().max(100)),
  isActive: z.boolean().optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial();

export type CreateSupplierBody = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierBody = z.infer<typeof updateSupplierSchema>;
