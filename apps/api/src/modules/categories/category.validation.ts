import { z } from 'zod';
import { emptyToNull, emptyToUndefined, uuidSchema } from '../../middleware/validate.middleware.js';

export const createCategorySchema = z.object({
  name: z
    .string({ message: 'Category name is required' })
    .trim()
    .min(1, 'Category name is required')
    .max(100),
  code: emptyToUndefined(z.string().trim().max(40)),
  parentId: emptyToNull(uuidSchema),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryBody = z.infer<typeof createCategorySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategorySchema>;
