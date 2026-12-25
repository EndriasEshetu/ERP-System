import { Request, Response, NextFunction } from 'express';
import { ApiResponse, HTTP_STATUS, UnitOfMeasurementDto } from '@erp/shared';
import { uomService } from './uom.service.js';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import { CreateUomBody, UpdateUomBody } from './uom.validation.js';

export class UomController {
  async list(
    req: Request,
    res: Response<ApiResponse<UnitOfMeasurementDto[]>>,
    next: NextFunction
  ): Promise<void> {
    try {
      const items = await uomService.list(req.organizationId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Units of measurement retrieved successfully',
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = String(req.params.id);
      const item = await uomService.getById(req.organizationId, id);
      if (!item) {
        throw new NotFoundError('Unit of measurement not found');
      }
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Unit of measurement retrieved',
        data: item,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(
    req: Request<unknown, unknown, CreateUomBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { name, symbol, category } = req.body;
      const created = await uomService.create(req.organizationId, { name, symbol, category });
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Unit of measurement created successfully',
        data: created,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, symbol, category } = req.body as UpdateUomBody;
      const updated = await uomService.update(req.organizationId, String(req.params.id), {
        name,
        symbol,
        category,
      });
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Unit of measurement updated successfully',
        data: updated,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await uomService.delete(req.organizationId, String(req.params.id));
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Unit of measurement deleted successfully',
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }
}

export const uomController = new UomController();
