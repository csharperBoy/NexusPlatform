// modules/identity/models/PermissionQuery.ts
export interface GetResourcePermissions {
  ResourceKey: string;
}
export interface GetPermissionsQuery {
  assigneeType?: number | null;
  assigneeId?: string | null;
  resourceId?: string | null;
  description?: string | null;
}

