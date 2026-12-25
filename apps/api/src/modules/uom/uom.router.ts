import { Router } from 'express';
import { uomController } from './uom.controller.js';
import {
  idParamSchema,
  validateBody,
  validateParams,
} from '../../middleware/validate.middleware.js';
import { createUomSchema, updateUomSchema } from './uom.validation.js';

export const uomRouter = Router();

uomRouter.get('/', (req, res, next) => uomController.list(req, res, next));
uomRouter.get('/:id', validateParams(idParamSchema), (req, res, next) =>
  uomController.getById(req, res, next)
);
uomRouter.post('/', validateBody(createUomSchema), (req, res, next) =>
  uomController.create(req, res, next)
);
uomRouter.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateUomSchema),
  (req, res, next) => uomController.update(req, res, next)
);
uomRouter.delete('/:id', validateParams(idParamSchema), (req, res, next) =>
  uomController.delete(req, res, next)
);
