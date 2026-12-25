import { Request, Response, NextFunction } from 'express';
import { ApiResponse, HTTP_STATUS, WarehouseDto } from '@erp/shared';
import { warehouseService } from './warehouse.service.js';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import { CreateWarehouseBody, UpdateWarehouseBody } from './warehouse.validation.js';

export class WarehouseController {
  async list(
    req: Request,
    res: Response<ApiResponse<WarehouseDto[]>>,
    next: NextFunction
  ): Promise<void> {
    try {
      const items = await warehouseService.list(req.organizationId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Warehouses retrieved successfully',
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await warehouseService.getById(req.organizationId, String(req.params.id));
      if (!item) {
        throw new NotFoundError('Warehouse not found');
      }
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Warehouse retrieved successfully',
        data: item,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(
    req: Request<unknown, unknown, CreateWarehouseBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { name, code, address, isDefault, isActive } = req.body;
      const created = await warehouseService.create(req.organizationId, {
        name,
        code,
        address,
        isDefault,
        isActive,
      });
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Warehouse created successfully',
        data: created,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, code, address, isDefault, isActive } = req.body as UpdateWarehouseBody;
      const updated = await warehouseService.update(req.organizationId, String(req.params.id), {
        name,
        code,
        address,
        isDefault,
        isActive,
      });
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Warehouse updated successfully',
        data: updated,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await warehouseService.delete(req.organizationId, String(req.params.id));
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Warehouse deleted successfully',
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }
}

export const warehouseController = new WarehouseController();
