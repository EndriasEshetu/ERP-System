export type OrganizationStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type MemberStatus = 'ACTIVE' | 'INVITED' | 'SUSPENDED';

export interface OrganizationDto {
  id: string;
  name: string;
  slug: string;
  status: OrganizationStatus;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface OrganizationMemberDto {
  id: string;
  organizationId: string;
  userId: string;
  status: MemberStatus;
  joinedAt: string | Date;
  organization?: OrganizationDto;
}

export interface CreateOrganizationInput {
  name: string;
  slug?: string;
}
