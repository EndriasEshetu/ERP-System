import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '@erp/shared';
import { purchaseService } from './purchase.service.js';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import {
  CreatePurchaseBody,
  ListPurchasesQuery,
  ReceiveGoodsBody,
  UpdatePurchaseStatusBody,
} from './purchase.validation.js';

export class PurchaseController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.query as unknown as ListPurchasesQuery;
      const orders = await purchaseService.list(req.organizationId, status);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Purchase orders retrieved successfully',
        data: orders,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const order = await purchaseService.getById(req.organizationId, String(req.params.id));
      if (!order) {
        throw new NotFoundError('Purchase order not found');
      }
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Purchase order retrieved successfully',
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(
    req: Request<unknown, unknown, CreatePurchaseBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { supplierId, expectedDate, notes, items } = req.body;
      const order = await purchaseService.create(req.organizationId, req.userId, {
        supplierId,
        expectedDate,
        notes,
        items,
      });
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Purchase order created successfully',
        data: order,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, notes } = req.body as UpdatePurchaseStatusBody;
      const updated = await purchaseService.updateStatus(
        req.organizationId,
        String(req.params.id),
        status,
        notes
      );
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: `Purchase order status updated to ${status}`,
        data: updated,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async receiveGoods(
    req: Request<unknown, unknown, ReceiveGoodsBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { purchaseOrderId, warehouseId, notes, items } = req.body;
      const receipt = await purchaseService.receiveGoods(req.organizationId, req.userId, {
        purchaseOrderId,
        warehouseId,
        notes,
        items,
      });
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Goods received and stock incremented successfully',
        data: receipt,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }
}

export const purchaseController = new PurchaseController();
