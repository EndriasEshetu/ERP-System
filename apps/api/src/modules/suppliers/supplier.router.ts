import { Router } from 'express';
import { supplierController } from './supplier.controller.js';
import {
  idParamSchema,
  validateBody,
  validateParams,
} from '../../middleware/validate.middleware.js';
import { createSupplierSchema, updateSupplierSchema } from './supplier.validation.js';

export const supplierRouter = Router();

supplierRouter.get('/', (req, res, next) => supplierController.list(req, res, next));
supplierRouter.get('/:id', validateParams(idParamSchema), (req, res, next) =>
  supplierController.getById(req, res, next)
);
supplierRouter.post('/', validateBody(createSupplierSchema), (req, res, next) =>
  supplierController.create(req, res, next)
);
supplierRouter.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateSupplierSchema),
  (req, res, next) => supplierController.update(req, res, next)
);
supplierRouter.delete('/:id', validateParams(idParamSchema), (req, res, next) =>
  supplierController.delete(req, res, next)
);
