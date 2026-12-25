import { z } from 'zod';
import { emptyToUndefined } from '../../middleware/validate.middleware.js';

export const createUomSchema = z.object({
  name: z.string({ message: 'Name is required' }).trim().min(1, 'Name is required').max(100),
  symbol: z.string({ message: 'Symbol is required' }).trim().min(1, 'Symbol is required').max(20),
  category: emptyToUndefined(z.string().trim().max(60)),
});

export const updateUomSchema = createUomSchema.partial();

export type CreateUomBody = z.infer<typeof createUomSchema>;
export type UpdateUomBody = z.infer<typeof updateUomSchema>;
