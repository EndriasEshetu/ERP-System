import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS, PaginatedApiResponse, ProductDto } from '@erp/shared';
import { productService } from './product.service.js';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import { CreateProductBody, ListProductsQuery, UpdateProductBody } from './product.validation.js';

export class ProductController {
  async list(
    req: Request,
    res: Response<PaginatedApiResponse<ProductDto>>,
    next: NextFunction
  ): Promise<void> {
    try {
      const q = req.query as unknown as ListProductsQuery;
      const result = await productService.list(req.organizationId, {
        search: q.search,
        categoryId: q.categoryId,
        type: q.type,
        isActive: q.isActive,
        page: q.page ?? 1,
        limit: q.limit ?? 20,
      });

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Products retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productService.getById(req.organizationId, String(req.params.id));
      if (!product) {
        throw new NotFoundError('Product not found');
      }
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Product retrieved successfully',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(
    req: Request<unknown, unknown, CreateProductBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const {
        sku,
        barcode,
        name,
        description,
        type,
        categoryId,
        uomId,
        costPrice,
        salePrice,
        reorderPoint,
        isActive,
      } = req.body;
      const created = await productService.create(req.organizationId, {
        sku,
        barcode,
        name,
        description,
        type,
        categoryId: categoryId ?? undefined,
        uomId,
        costPrice,
        salePrice,
        reorderPoint,
        isActive,
      });
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Product created successfully',
        data: created,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        sku,
        barcode,
        name,
        description,
        type,
        categoryId,
        uomId,
        costPrice,
        salePrice,
        reorderPoint,
        isActive,
      } = req.body as UpdateProductBody;
      const updated = await productService.update(req.organizationId, String(req.params.id), {
        sku,
        barcode,
        name,
        description,
        type,
        categoryId,
        uomId,
        costPrice,
        salePrice,
        reorderPoint,
        isActive,
      });
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Product updated successfully',
        data: updated,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await productService.delete(req.organizationId, String(req.params.id));
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Product deleted or deactivated successfully',
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }
}

export const productController = new ProductController();
