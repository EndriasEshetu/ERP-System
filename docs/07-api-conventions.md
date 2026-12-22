# 07 - API Conventions

## 1. Base Path & Transport
- **Prefix:** `/api/v1` (`Implemented` via `env.API_PREFIX` in [env.config.ts](file:///c:/Projects/ERP-System/apps/api/src/config/env.config.ts)).
- **Auth Transport:** HTTP-only cookie (`erp_session`) with `credentials: 'include'` on browser requests; `Authorization: Bearer <token>` supported as fallback for API/test clients (`Implemented` in [auth.cookie.ts](file:///c:/Projects/ERP-System/apps/api/src/modules/auth/auth.cookie.ts)).

## 2. Standard Response Envelopes (`Implemented` in `@erp/shared`)

Defined in [api.types.ts](file:///c:/Projects/ERP-System/packages/shared/src/types/api.types.ts):

**Success Response (`ApiResponse<T>`):**
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

**Paginated Response (`PaginatedApiResponse<T>`):**
```json
{
  "success": true,
  "message": "Items retrieved successfully",
  "data": {
    "items": [],
    "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
  }
}
```

**Error Response (`ApiErrorResponse`):**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Invalid email address format", "code": "INVALID_STRING" }
  ]
}
```

## 3. Error Handling & Input Validation

### Standard Pattern (`Implemented` in `auth`, `Proposed` for all other modules)
- **Validation:** Use `validateBody(zodSchema)` middleware (or query/param equivalents) so invalid payloads throw `ZodError` and are formatted uniformly as `422 Unprocessable Entity` by [errorHandler.middleware.ts](file:///c:/Projects/ERP-System/apps/api/src/middleware/errorHandler.middleware.ts).
- **Operational Errors:** Services and controllers should throw subclasses of `AppError` (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `ValidationError`) from [app-error.ts](file:///c:/Projects/ERP-System/apps/api/src/shared/errors/app-error.ts) and pass errors to `next(error)`.

### Current Compliance Gaps (`Partial`)
1. **Unvalidated business controllers:** Only `auth` uses Zod (`auth.validation.ts`). Controllers for `uom`, `categories`, `products`, `warehouses`, `inventory`, `suppliers`, `purchases`, and `notifications` perform manual `if (!field)` checks and return ad-hoc `400`/`500` JSON without `errors[]` or `next(error)`.
2. **Error leakage risk:** Services throw plain `new Error(...)`, which controllers catch and return as `400` or `500` without structured error codes.
3. **Frontend API client inconsistency:**
   - [auth.service.ts](file:///c:/Projects/ERP-System/apps/web/src/services/auth.service.ts) uses `import.meta.env.VITE_API_URL` and `credentials: 'include'`.
   - [catalog.service.ts](file:///c:/Projects/ERP-System/apps/web/src/services/catalog.service.ts) and [operations.service.ts](file:///c:/Projects/ERP-System/apps/web/src/services/operations.service.ts) hardcode `http://localhost:5000/api/v1`, hardcode `x-organization-id`, and **omit** `credentials: 'include'`. Once `requireAuth` is enforced on business routes, these calls will fail with `401` until refactored to share a single API client.
4. **Pagination inconsistency:** `products` returns `PaginatedApiResponse<ProductDto>`, while `purchases`, `inventory`, `suppliers`, `warehouses`, and `notifications` return raw arrays.
