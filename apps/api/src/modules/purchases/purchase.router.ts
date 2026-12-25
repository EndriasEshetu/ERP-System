import { Router } from 'express';
import { purchaseController } from './purchase.controller.js';
import {
  idParamSchema,
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware.js';
import {
  createPurchaseSchema,
  listPurchasesQuerySchema,
  receiveGoodsSchema,
  updatePurchaseStatusSchema,
} from './purchase.validation.js';

export const purchaseRouter = Router();

purchaseRouter.get('/', validateQuery(listPurchasesQuerySchema), (req, res, next) =>
  purchaseController.list(req, res, next)
);
purchaseRouter.get('/:id', validateParams(idParamSchema), (req, res, next) =>
  purchaseController.getById(req, res, next)
);
purchaseRouter.post('/', validateBody(createPurchaseSchema), (req, res, next) =>
  purchaseController.create(req, res, next)
);
purchaseRouter.patch(
  '/:id/status',
  validateParams(idParamSchema),
  validateBody(updatePurchaseStatusSchema),
  (req, res, next) => purchaseController.updateStatus(req, res, next)
);
purchaseRouter.post('/receive', validateBody(receiveGoodsSchema), (req, res, next) =>
  purchaseController.receiveGoods(req, res, next)
);
