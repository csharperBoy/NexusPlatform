/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · permissions, authorization
 * LAYER    · core/api
 * ────────────────────────────────────────────────────────────
 */
import getAPI from '@/core/api/axiosClient';
import type { ResourcePermissions } from '@/core/components/Generic';

/**
 * fetcher سراسری مجوزها از ماژول Authorization.
 * در createCrudApi به‌عنوان permissionsFetcher استفاده می‌شود.
 */
export async function authPermissionsFetcher(
  resourceKey: string,
): Promise<ResourcePermissions> {
  try {
    const api = getAPI('authorization');
    const res = await api.get<ResourcePermissions>(
      '/api/authorization/admin/Permissions/getresourcepermissions',
      { params: { ResourceKey: resourceKey }, withCredentials: true },
    );
    return res.data;
  } catch (err: any) {
    if (err?.response?.status === 404) {
      return { canCreate: true, canRead: true, canUpdate: true, canDelete: true };
    }
    throw err;
  }
}