import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createOrganizationSchema = z.object({
  name: z
    .string({ message: 'Organization name is required' })
    .trim()
    .min(2, { message: 'Organization name must be at least 2 characters long' })
    .max(120, { message: 'Organization name must not exceed 120 characters' }),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, { message: 'Slug must be at least 2 characters long' })
    .max(80, { message: 'Slug must not exceed 80 characters' })
    .regex(SLUG_REGEX, {
      message: 'Slug may only contain lowercase letters, numbers, and single hyphens',
    })
    .optional(),
});

export type CreateOrganizationBody = z.infer<typeof createOrganizationSchema>;

export function validateCreateOrganization(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  createOrganizationSchema
    .parseAsync(req.body)
    .then((parsed) => {
      req.body = parsed;
      next();
    })
    .catch(next);
}
