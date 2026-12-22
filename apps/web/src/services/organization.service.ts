import {
  ApiResponse,
  ApiErrorResponse,
  CreateOrganizationInput,
  OrganizationDto,
  OrganizationMemberDto,
} from '@erp/shared';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const organizationService = {
  async create(
    input: CreateOrganizationInput
  ): Promise<{ organization: OrganizationDto; membership: OrganizationMemberDto }> {
    const res = await fetch(`${API_BASE}/organizations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    });

    const json = (await res.json()) as
      | ApiResponse<{ organization: OrganizationDto; membership: OrganizationMemberDto }>
      | ApiErrorResponse;

    if (!res.ok || !json.success) {
      const err = json as ApiErrorResponse;
      throw new Error(err.errors?.[0]?.message || err.message || 'Failed to create organization');
    }

    return json.data;
  },

  async getCurrent(): Promise<OrganizationDto> {
    const res = await fetch(`${API_BASE}/organizations/current`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });

    const json = (await res.json()) as
      | ApiResponse<{ organization: OrganizationDto }>
      | ApiErrorResponse;

    if (!res.ok || !json.success) {
      const err = json as ApiErrorResponse;
      throw new Error(err.errors?.[0]?.message || err.message || 'Failed to load organization');
    }

    return json.data.organization;
  },
};
