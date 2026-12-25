import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '@erp/shared';
import { supplierService } from './supplier.service.js';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import { CreateSupplierBody, UpdateSupplierBody } from './supplier.validation.js';

export class SupplierController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await supplierService.list(req.organizationId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Suppliers retrieved successfully',
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await supplierService.getById(req.organizationId, String(req.params.id));
      if (!item) {
        throw new NotFoundError('Supplier not found');
      }
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Supplier retrieved successfully',
        data: item,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(
    req: Request<unknown, unknown, CreateSupplierBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { name, code, email, phone, address, taxId, paymentTerms, isActive } = req.body;
      const created = await supplierService.create(req.organizationId, {
        name,
        code,
        email,
        phone,
        address,
        taxId,
        paymentTerms,
        isActive,
      });
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Supplier created successfully',
        data: created,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, code, email, phone, address, taxId, paymentTerms, isActive } =
        req.body as UpdateSupplierBody;
      const updated = await supplierService.update(req.organizationId, String(req.params.id), {
        name,
        code,
        email,
        phone,
        address,
        taxId,
        paymentTerms,
        isActive,
      });
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Supplier updated successfully',
        data: updated,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await supplierService.delete(req.organizationId, String(req.params.id));
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Supplier deleted or deactivated successfully',
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }
}

export const supplierController = new SupplierController();
