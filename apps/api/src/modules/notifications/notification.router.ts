import { Router } from 'express';
import { notificationController } from './notification.controller.js';
import { idParamSchema, validateParams } from '../../middleware/validate.middleware.js';

export const notificationRouter = Router();

notificationRouter.get('/', (req, res, next) => notificationController.list(req, res, next));
notificationRouter.patch('/:id/read', validateParams(idParamSchema), (req, res, next) =>
  notificationController.markAsRead(req, res, next)
);
notificationRouter.post('/read-all', (req, res, next) =>
  notificationController.markAllAsRead(req, res, next)
);
notificationRouter.post('/trigger-check', (req, res, next) =>
  notificationController.triggerLowStockCheck(req, res, next)
);
