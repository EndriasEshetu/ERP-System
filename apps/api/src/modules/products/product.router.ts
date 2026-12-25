import { Router } from 'express';
import { productController } from './product.controller.js';
import {
  idParamSchema,
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from './product.validation.js';

export const productRouter = Router();

productRouter.get('/', validateQuery(listProductsQuerySchema), (req, res, next) =>
  productController.list(req, res, next)
);
productRouter.get('/:id', validateParams(idParamSchema), (req, res, next) =>
  productController.getById(req, res, next)
);
productRouter.post('/', validateBody(createProductSchema), (req, res, next) =>
  productController.create(req, res, next)
);
productRouter.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateProductSchema),
  (req, res, next) => productController.update(req, res, next)
);
productRouter.delete('/:id', validateParams(idParamSchema), (req, res, next) =>
  productController.delete(req, res, next)
);
