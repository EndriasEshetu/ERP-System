import { Router } from 'express';
import { warehouseController } from './warehouse.controller.js';
import {
  idParamSchema,
  validateBody,
  validateParams,
} from '../../middleware/validate.middleware.js';
import { createWarehouseSchema, updateWarehouseSchema } from './warehouse.validation.js';

export const warehouseRouter = Router();

warehouseRouter.get('/', (req, res, next) => warehouseController.list(req, res, next));
warehouseRouter.get('/:id', validateParams(idParamSchema), (req, res, next) =>
  warehouseController.getById(req, res, next)
);
warehouseRouter.post('/', validateBody(createWarehouseSchema), (req, res, next) =>
  warehouseController.create(req, res, next)
);
warehouseRouter.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateWarehouseSchema),
  (req, res, next) => warehouseController.update(req, res, next)
);
warehouseRouter.delete('/:id', validateParams(idParamSchema), (req, res, next) =>
  warehouseController.delete(req, res, next)
);
