import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/prisma.service.js';
import { ForbiddenError, UnauthorizedError } from '../shared/errors/app-error.js';

// Augment Express Request interface with multi-tenant context
declare global {
  namespace Express {
    interface Request {
      organizationId: string;
      userId: string;
    }
  }
}

/**
 * Multi-Tenancy Scoping Middleware
 * Resolves organizationId strictly from the authenticated user's active OrganizationMember record.
 * Ignores client-supplied x-organization-id and x-user-id headers.
 */
export async function tenantContext(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.id) {
      throw new UnauthorizedError(
        'Authentication required to resolve organization context',
        'UNAUTHORIZED'
      );
    }

    const membership = await prisma.organizationMember.findUnique({
      where: { userId: req.user.id },
      include: { organization: true },
    });

    if (
      !membership ||
      membership.status !== 'ACTIVE' ||
      membership.organization.status !== 'ACTIVE'
    ) {
      throw new ForbiddenError(
        'Organization membership is required to access this resource',
        'ORGANIZATION_REQUIRED'
      );
    }

    req.organizationId = membership.organizationId;
    req.userId = req.user.id;

    next();
  } catch (error) {
    next(error);
  }
}
