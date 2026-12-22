import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.middleware.js';
import { tenantContext } from '../../middleware/tenant.middleware.js';
import { organizationController } from './organization.controller.js';
import { validateCreateOrganization } from './organization.validation.js';

export const organizationRouter = Router();

organizationRouter.post('/', requireAuth, validateCreateOrganization, (req, res, next) =>
  organizationController.create(req, res, next)
);

organizationRouter.get('/current', requireAuth, tenantContext, (req, res, next) =>
  organizationController.getCurrent(req, res, next)
);
