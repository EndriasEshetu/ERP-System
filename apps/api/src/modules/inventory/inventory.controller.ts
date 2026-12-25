import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '@erp/shared';
import { inventoryService } from './inventory.service.js';
import { BadRequestError } from '../../shared/errors/app-error.js';
import {
  AdjustStockBody,
  CheckAvailabilityBody,
  RecordMovementBody,
  StockLevelsQuery,
  StockMovementsQuery,
} from './inventory.validation.js';

export class InventoryController {
  async getStockLevels(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { warehouseId, productId } = req.query as unknown as StockLevelsQuery;
      const levels = await inventoryService.getStockLevels(
        req.organizationId,
        warehouseId,
        productId
      );

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Stock levels retrieved successfully',
        data: levels,
      });
    } catch (error) {
      next(error);
    }
  }

  async getStockMovements(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { productId, warehouseId, limit } = req.query as unknown as StockMovementsQuery;
      const movements = await inventoryService.getStockMovements(
        req.organizationId,
        productId,
        warehouseId,
        limit ?? 50
      );

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Stock movement ledger retrieved successfully',
        data: movements,
      });
    } catch (error) {
      next(error);
    }
  }

  async recordMovement(
    req: Request<unknown, unknown, RecordMovementBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        productId,
        sourceWarehouseId,
        destWarehouseId,
        quantity,
        type,
        referenceNumber,
        notes,
      } = req.body;
      const movement = await inventoryService.recordMovement(req.organizationId, req.userId, {
        productId,
        sourceWarehouseId,
        destWarehouseId,
        quantity,
        type,
        referenceNumber,
        notes,
      });
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Stock movement recorded successfully',
        data: movement,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async adjustStock(
    req: Request<unknown, unknown, AdjustStockBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { productId, warehouseId, actualQuantity, reason } = req.body;
      const result = await inventoryService.adjustStock(req.organizationId, req.userId, {
        productId,
        warehouseId,
        actualQuantity,
        reason: reason ?? '',
      });

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Stock adjusted successfully',
        data: result,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async checkAvailability(
    req: Request<unknown, unknown, CheckAvailabilityBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { productId, warehouseId, requiredQty } = req.body;
      const result = await inventoryService.checkAvailability(req.organizationId, {
        productId,
        warehouseId,
        requiredQty,
      });

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Stock availability verified',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const inventoryController = new InventoryController();
