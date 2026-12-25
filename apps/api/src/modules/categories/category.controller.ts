import { Request, Response, NextFunction } from 'express';
import { ApiResponse, HTTP_STATUS, CategoryDto } from '@erp/shared';
import { categoryService } from './category.service.js';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js';
import { CreateCategoryBody, UpdateCategoryBody } from './category.validation.js';

export class CategoryController {
  async list(
    req: Request,
    res: Response<ApiResponse<CategoryDto[]>>,
    next: NextFunction
  ): Promise<void> {
    try {
      const categories = await categoryService.list(req.organizationId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Categories retrieved successfully',
        data: categories,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.getById(req.organizationId, String(req.params.id));
      if (!category) {
        throw new NotFoundError('Category not found');
      }
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Category retrieved successfully',
        data: category,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(
    req: Request<unknown, unknown, CreateCategoryBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { name, code, parentId } = req.body;
      const created = await categoryService.create(req.organizationId, {
        name,
        code,
        parentId: parentId ?? undefined,
      });
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Category created successfully',
        data: created,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, code, parentId } = req.body as UpdateCategoryBody;
      const updated = await categoryService.update(req.organizationId, String(req.params.id), {
        name,
        code,
        parentId,
      });
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Category updated successfully',
        data: updated,
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await categoryService.delete(req.organizationId, String(req.params.id));
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Category deleted successfully',
      });
    } catch (error) {
      next(error instanceof Error ? new BadRequestError(error.message) : error);
    }
  }
}

export const categoryController = new CategoryController();
