/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · master-detail, master-detail-crud-api
 * LAYER    · api
 * ────────────────────────────────────────────────────────────
 */
import getAPI from '@/core/api/axiosClient';
import type { CrudApiOptions } from './apiOptions';
import { DEFAULT_CRUD_API_OPTIONS } from './apiOptions';
import type { DeleteMode, SelectionListDto } from './entities';
import type {
  BatchCreateResponse, BatchDeleteResponse, BatchResponse, BatchStatus,
  BatchUpdateResponse, CreateResponse, CrudApi, CrudListResult,
  ResourcePermissions,
} from './types';


export interface MasterDetailCrudApiConfig {
  moduleName: string;
  resourcePath: string;
  apiPrefix?: string;
  masterId: string;
  resourceKey?: string;
  permissionsFetcher?: (resourceKey: string) => Promise<ResourcePermissions>;
}




const generateTempId = (): string =>
  `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const isOfflineQueued = (data: any): boolean => data?._isOfflineQueued === true;

function normalizeBatchResponse<K extends string, V>(raw: any, offlineQueued = false): BatchResponse<K, V> {
  const succeeded = raw?.succeeded ?? raw?.Succeeded ?? true;
  const successMessages: string[] = raw?.successMessages ?? raw?.SuccessMessages ?? [];
  const errors: string[] = raw?.errors ?? raw?.Errors ?? [];
  const itemResults: Record<string, V> = raw?.itemResults ?? raw?.ItemResults ?? {};
  const itemErrors: Record<string, string> = raw?.itemErrors ?? raw?.ItemErrors ?? {};
  const statusRaw: string | undefined = raw?.status ?? raw?.Status;
  const status: BatchStatus =
    (statusRaw as BatchStatus | undefined) ??
    (succeeded
      ? errors.length > 0 || Object.keys(itemErrors).length > 0 ? 'PartialSuccess' : 'AllSucceeded'
      : 'AllFailed');
  return { succeeded, status, successMessages, errors, itemResults: itemResults as Record<K, V>, itemErrors, offlineQueued };
}

function normalizeListResponse<T>(data: any): CrudListResult<T> {
  if (Array.isArray(data)) return { items: data, totalCount: data.length };
  return {
    items: (data?.items ?? data?.Items ?? []) as T[],
    totalCount: data?.totalCount ?? data?.TotalCount ?? 0,
  };
}

export function createMasterDetailCrudApi<TDto, TCreateCmd, TUpdateCmd>(
  config: MasterDetailCrudApiConfig,
): CrudApi<TDto, TCreateCmd, TUpdateCmd> {
  const { moduleName, resourcePath, apiPrefix = '', masterId , resourceKey , permissionsFetcher } = config;
  const base = `${apiPrefix}/${resourcePath}`;
  const getApi = () => getAPI(moduleName);
  const baseConfig = (opts?: CrudApiOptions) => ({
    offlineStrategy: opts?.offlineStrategy ?? DEFAULT_CRUD_API_OPTIONS.offlineStrategy,
    moduleName,
  });

  return {
    getList: async (params, opts): Promise<CrudListResult<TDto>> => {
      const query: Record<string, unknown> = {};
      if (params?.filters) {
        for (const [k, v] of Object.entries(params.filters)) {
          if (v !== '' && v != null) query[k] = v;
        }
      }
      if (params?.pagination) {
        query.take = params.pagination.pageSize;
        query.skip = params.pagination.pageIndex * params.pagination.pageSize;
      }
      if (params?.sort) {
        query.sortBy = params.sort.by;
        query.sortDirection = params.sort.direction;
      }
      const res = await getApi().get(`${base}/GetList/${masterId}`, {
        ...baseConfig(opts),
        params: Object.keys(query).length > 0 ? query : undefined,
      });
      return normalizeListResponse<TDto>(res.data);
    },

    create: async (cmd, opts): Promise<CreateResponse> => {
      // controller masterId را از URL می‌گیرد — در body نگذار
      const res = await getApi().post(`${base}/Create/${masterId}`, cmd, baseConfig(opts));
      if (isOfflineQueued(res.data)) return { id: generateTempId(), offlineQueued: true };
      const id = typeof res.data === 'string' ? res.data : res.data?.id;
      if (!id) throw new Error('پاسخ Create شناسه معتبر برنگرداند.');
      return { id: String(id), offlineQueued: false };
    },

    batchCreate: async (cmds, opts): Promise<BatchCreateResponse> => {
      const enriched = cmds.map((c) => ({
        ...c,
        clientTempId: (c as any)?.clientTempId ?? generateTempId(),
      }));
      const res = await getApi().post(`${base}/Batch/${masterId}`, { commands: enriched }, baseConfig(opts));
      if (isOfflineQueued(res.data)) {
        const itemResults: Record<string, string> = {};
        enriched.forEach((c: any) => { itemResults[c.clientTempId] = c.clientTempId; });
        return { succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults, itemErrors: {}, offlineQueued: true };
      }
      return normalizeBatchResponse<string, string>(res.data);
    },

    update: async (id, cmd, opts) => {
      const res = await getApi().put(`${base}/Update/${masterId}/${id}`, cmd, baseConfig(opts));
      if (isOfflineQueued(res.data)) return true;
      return res.data === true || res.status === 200;
    },

    batchUpdate: async (cmds, opts): Promise<BatchUpdateResponse> => {
      const res = await getApi().put(`${base}/Batch/${masterId}`, { commands: cmds }, baseConfig(opts));
      if (isOfflineQueued(res.data)) {
        return { succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults: {}, itemErrors: {}, offlineQueued: true };
      }
      return normalizeBatchResponse<string, boolean>(res.data);
    },

    delete: async (id, _mode, opts) => {
      const res = await getApi().post(`${base}/delete/${masterId}/${id}`, { id }, baseConfig(opts));
      if (isOfflineQueued(res.data)) return true;
      return res.data === true || res.status === 200;
    },

    batchDelete: async (ids, _mode, opts): Promise<BatchDeleteResponse> => {
      const commands = ids.map((id) => ({ id }));
      const res = await getApi().post(`${base}/delete/Batch/${masterId}`, { commands }, baseConfig(opts));
      if (isOfflineQueued(res.data)) {
        return { succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults: {}, itemErrors: {}, offlineQueued: true };
      }
      return normalizeBatchResponse<string, boolean>(res.data);
    },
    // در خروجی:
    getResourcePermissions: async (opts): Promise<ResourcePermissions> => {
    if (permissionsFetcher && resourceKey) {
        try {
        return await permissionsFetcher(resourceKey);
        } catch (e: any) {
        if (e?.response?.status !== 404) throw e;
        }
    }
    try {
        const res = await getApi().get(`${base}/GetResourcePermissions`, baseConfig(opts));
        return res.data as ResourcePermissions;
    } catch (e: any) {
        if (e?.response?.status !== 404) throw e;
    }
    return { canCreate: true, canRead: true, canUpdate: true, canDelete: true };
    },
  };
}