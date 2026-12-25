import { Router } from 'express';
import { inventoryController } from './inventory.controller.js';
import { validateBody, validateQuery } from '../../middleware/validate.middleware.js';
import {
  adjustStockSchema,
  checkAvailabilitySchema,
  recordMovementSchema,
  stockLevelsQuerySchema,
  stockMovementsQuerySchema,
} from './inventory.validation.js';

export const inventoryRouter = Router();

inventoryRouter.get('/levels', validateQuery(stockLevelsQuerySchema), (req, res, next) =>
  inventoryController.getStockLevels(req, res, next)
);
inventoryRouter.get('/movements', validateQuery(stockMovementsQuerySchema), (req, res, next) =>
  inventoryController.getStockMovements(req, res, next)
);
inventoryRouter.post('/movements', validateBody(recordMovementSchema), (req, res, next) =>
  inventoryController.recordMovement(req, res, next)
);
inventoryRouter.post('/adjust', validateBody(adjustStockSchema), (req, res, next) =>
  inventoryController.adjustStock(req, res, next)
);
inventoryRouter.post(
  '/check-availability',
  validateBody(checkAvailabilitySchema),
  (req, res, next) => inventoryController.checkAvailability(req, res, next)
);
