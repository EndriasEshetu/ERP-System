import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '@erp/shared';
import { notificationService } from './notification.service.js';
import { BadRequestError } from '../../shared/errors/app-error.js';

export class NotificationController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const notifications = await notificationService.list(req.organizationId, req.userId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Notifications retrieved successfully',
        data: notifications,
      });
    } catch (error) {
      next(error);
    }
  }

  async markAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await notificationService.markAsRead(
        req.organizationId,
        String(req.params.id)
      );
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Notification marked as read',
        data: updated,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async markAllAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await notificationService.markAllAsRead(req.organizationId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'All notifications marked as read',
      });
    } catch (error) {
      next(error);
    }
  }

  async triggerLowStockCheck(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const count = await notificationService.checkAndGenerateLowStockAlerts(req.organizationId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: `Stock audit complete: ${count} new alerts generated`,
        data: { generatedAlerts: count },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const notificationController = new NotificationController();
