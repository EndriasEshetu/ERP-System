import { Router } from 'express';
import { categoryController } from './category.controller.js';
import {
  idParamSchema,
  validateBody,
  validateParams,
} from '../../middleware/validate.middleware.js';
import { createCategorySchema, updateCategorySchema } from './category.validation.js';

export const categoryRouter = Router();

categoryRouter.get('/', (req, res, next) => categoryController.list(req, res, next));
categoryRouter.get('/:id', validateParams(idParamSchema), (req, res, next) =>
  categoryController.getById(req, res, next)
);
categoryRouter.post('/', validateBody(createCategorySchema), (req, res, next) =>
  categoryController.create(req, res, next)
);
categoryRouter.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateCategorySchema),
  (req, res, next) => categoryController.update(req, res, next)
);
categoryRouter.delete('/:id', validateParams(idParamSchema), (req, res, next) =>
  categoryController.delete(req, res, next)
);
