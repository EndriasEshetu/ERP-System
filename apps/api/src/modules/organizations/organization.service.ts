import { Prisma } from '@prisma/client';
import {
  OrganizationDto,
  OrganizationMemberDto,
  OrganizationStatus,
  MemberStatus,
} from '@erp/shared';
import { prisma } from '../../database/prisma.service.js';
import { ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import { CreateOrganizationBody } from './organization.validation.js';

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base.length >= 2 ? base : `org-${Date.now()}`;
}

export class OrganizationService {
  async createForUser(
    userId: string,
    input: CreateOrganizationBody
  ): Promise<{ organization: OrganizationDto; membership: OrganizationMemberDto }> {
    const slug = input.slug || toSlug(input.name);

    try {
      return await prisma.$transaction(async (tx) => {
        const existingMembership = await tx.organizationMember.findUnique({
          where: { userId },
        });
        if (existingMembership) {
          throw new ConflictError(
            'User already belongs to an organization',
            'USER_ALREADY_IN_ORGANIZATION'
          );
        }

        const existingSlug = await tx.organization.findUnique({
          where: { slug },
        });
        if (existingSlug) {
          throw new ConflictError(
            `Organization slug "${slug}" is already in use`,
            'ORGANIZATION_SLUG_EXISTS',
            [
              {
                field: 'slug',
                message: 'Organization slug is already in use',
                code: 'ORGANIZATION_SLUG_EXISTS',
              },
            ]
          );
        }

        const organization = await tx.organization.create({
          data: {
            name: input.name.trim(),
            slug,
            status: 'ACTIVE',
          },
        });

        const membership = await tx.organizationMember.create({
          data: {
            organizationId: organization.id,
            userId,
            status: 'ACTIVE',
          },
        });

        return {
          organization: {
            id: organization.id,
            name: organization.name,
            slug: organization.slug,
            status: organization.status as OrganizationStatus,
            createdAt: organization.createdAt.toISOString(),
            updatedAt: organization.updatedAt.toISOString(),
          },
          membership: {
            id: membership.id,
            organizationId: membership.organizationId,
            userId: membership.userId,
            status: membership.status as MemberStatus,
            joinedAt: membership.joinedAt.toISOString(),
          },
        };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = Array.isArray(error.meta?.target) ? error.meta.target.join(',') : '';
        if (target.includes('slug')) {
          throw new ConflictError(
            `Organization slug "${slug}" is already in use`,
            'ORGANIZATION_SLUG_EXISTS',
            [
              {
                field: 'slug',
                message: 'Organization slug is already in use',
                code: 'ORGANIZATION_SLUG_EXISTS',
              },
            ]
          );
        }
        if (target.includes('user_id')) {
          throw new ConflictError(
            'User already belongs to an organization',
            'USER_ALREADY_IN_ORGANIZATION'
          );
        }
      }
      throw error;
    }
  }

  async getCurrent(organizationId: string): Promise<OrganizationDto> {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!organization) {
      throw new NotFoundError('Organization not found', 'ORGANIZATION_NOT_FOUND');
    }

    return {
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      status: organization.status as OrganizationStatus,
      createdAt: organization.createdAt.toISOString(),
      updatedAt: organization.updatedAt.toISOString(),
    };
  }
}

export const organizationService = new OrganizationService();
