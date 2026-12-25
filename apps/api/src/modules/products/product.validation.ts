import { z } from 'zod';
import { emptyToNull, emptyToUndefined, uuidSchema } from '../../middleware/validate.middleware.js';

export const productTypeEnum = z.enum(['STORABLE', 'CONSUMABLE', 'SERVICE']);

export const listProductsQuerySchema = z.object({
  search: emptyToUndefined(z.string().trim()),
  categoryId: emptyToUndefined(uuidSchema),
  type: emptyToUndefined(productTypeEnum),
  isActive: emptyToUndefined(z.enum(['true', 'false']).transform((val) => val === 'true')),
  page: emptyToUndefined(z.coerce.number().int().min(1)),
  limit: emptyToUndefined(z.coerce.number().int().min(1).max(100)),
});

const productBaseSchema = z.object({
  sku: z.string({ message: 'SKU is required' }).trim().min(1, 'SKU is required').max(64),
  barcode: emptyToUndefined(z.string().trim().max(64)),
  name: z
    .string({ message: 'Product name is required' })
    .trim()
    .min(1, 'Product name is required')
    .max(200),
  description: emptyToUndefined(z.string().trim().max(2000)),
  type: productTypeEnum.optional(),
  categoryId: emptyToNull(uuidSchema),
  uomId: uuidSchema,
  costPrice: z.coerce
    .number({ message: 'Cost price must be a number' })
    .min(0, 'Cost price cannot be negative')
    .optional(),
  salePrice: z.coerce
    .number({ message: 'Sale price must be a number' })
    .min(0, 'Sale price cannot be negative')
    .optional(),
  reorderPoint: z.coerce
    .number({ message: 'Reorder point must be a number' })
    .int()
    .min(0, 'Reorder point cannot be negative')
    .optional(),
  isActive: z.boolean().optional(),
});

export const createProductSchema = productBaseSchema;
export const updateProductSchema = productBaseSchema.partial();

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
export type CreateProductBody = z.infer<typeof createProductSchema>;
export type UpdateProductBody = z.infer<typeof updateProductSchema>;
