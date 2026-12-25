import { Request, Response, NextFunction } from 'express';
import { ApiResponse, HTTP_STATUS, OrganizationDto, OrganizationMemberDto } from '@erp/shared';
import { organizationService } from './organization.service.js';
import { CreateOrganizationBody } from './organization.validation.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';

export class OrganizationController {
  async create(
    req: Request<unknown, unknown, CreateOrganizationBody>,
    res: Response<
      ApiResponse<{ organization: OrganizationDto; membership: OrganizationMemberDto }>
    >,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?.id) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }

      const result = await organizationService.createForUser(req.user.id, req.body);

      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Organization created successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getCurrent(
    req: Request,
    res: Response<ApiResponse<{ organization: OrganizationDto }>>,
    next: NextFunction
  ): Promise<void> {
    try {
      const organization = await organizationService.getCurrent(req.organizationId);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Current organization retrieved successfully',
        data: { organization },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const organizationController = new OrganizationController();
