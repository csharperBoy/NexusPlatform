import getAPI from '@/core/api/axiosClient';
import type { CrudApiOptions } from './apiOptions';
import { DEFAULT_CRUD_API_OPTIONS } from './apiOptions';
import type { DeleteMode, SelectionListDto } from './entities';
import type {
  BatchCreateResponse, BatchDeleteResponse, BatchResponse, BatchStatus,
  BatchUpdateResponse, CreateResponse, CrudApi, CrudListParams, CrudListResult,
  ResourcePermissions,
} from './types';

export interface CrudApiConfig {
  moduleName: string;
  resourcePath: string;
  apiPrefix?: string;
  /** resource key برای permission endpoint (مثلاً 'epm.indicator') */
  resourceKey?: string;
  /**
   * permission fetcher سراسری — اگر داده شود، به‌جای endpoint GetResourcePermissions
   * از این استفاده می‌شود. برای مجوز متمرکز در Authorization.
   */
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

export function createCrudApi<TDto, TCreateCmd, TUpdateCmd, TSearchReq = unknown>(
  config: CrudApiConfig,
): CrudApi<TDto, TCreateCmd, TUpdateCmd, TSearchReq> {
  const { moduleName, resourcePath, apiPrefix = '', resourceKey, permissionsFetcher } = config;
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
      // NEW:
      if (params?.sort) {
        query.sortBy = params.sort.by;
        query.sortDirection = params.sort.direction;
      }
      const res = await getApi().get(`${base}/GetList`, {
        ...baseConfig(opts),
        params: Object.keys(query).length > 0 ? query : undefined,
        // ─── آرایه‌ها به‌جای `?key[]=v` به `?key=v&key=v` serialize شوند ───
        // (ASP.NET Core IReadOnlyList<T> این فرمت را می‌فهمد، نه brackets)
        paramsSerializer: { indexes: null },
      });
      return normalizeListResponse<TDto>(res.data);
    },

    search: async (req, opts): Promise<CrudListResult<TDto>> => {
      const res = await getApi().get(`${base}/GetList`, { ...baseConfig(opts), params: req });
      return normalizeListResponse<TDto>(res.data);
    },

    create: async (cmd, opts): Promise<CreateResponse> => {
      const clientTempId = (cmd as any)?.clientTempId ?? generateTempId();
      const enriched = { ...cmd, clientTempId };
      const res = await getApi().post(`${base}/Create`, enriched, baseConfig(opts));
      if (isOfflineQueued(res.data)) return { id: clientTempId, offlineQueued: true };
      const id = typeof res.data === 'string' ? res.data : res.data?.id;
      if (!id) throw new Error('پاسخ Create شناسه معتبر برنگرداند.');
      return { id: String(id), offlineQueued: false };
    },

    batchCreate: async (cmds, opts): Promise<BatchCreateResponse> => {
      const enriched = cmds.map((c) => ({
        ...c,
        clientTempId: (c as any)?.clientTempId ?? generateTempId(),
      }));
      const res = await getApi().post(`${base}/Batch`, { commands: enriched }, baseConfig(opts));
      if (isOfflineQueued(res.data)) {
        const itemResults: Record<string, string> = {};
        enriched.forEach((c: any) => { itemResults[c.clientTempId] = c.clientTempId; });
        return { succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults, itemErrors: {}, offlineQueued: true };
      }
      return normalizeBatchResponse<string, string>(res.data);
    },

    update: async (id, cmd, opts) => {
      const res = await getApi().put(`${base}/${id}`, cmd, baseConfig(opts));
      if (isOfflineQueued(res.data)) return true;
      return res.data === true || res.status === 200;
    },

    batchUpdate: async (cmds, opts): Promise<BatchUpdateResponse> => {
      const res = await getApi().put(`${base}/Batch`, { commands: cmds }, baseConfig(opts));
      if (isOfflineQueued(res.data)) {
        return { succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults: {}, itemErrors: {}, offlineQueued: true };
      }
      return normalizeBatchResponse<string, boolean>(res.data);
    },

    delete: async (id, mode, opts) => {
      const res = await getApi().post(`${base}/delete/${id}`, { id, mode: mode ?? 'restrict' }, baseConfig(opts));
      if (isOfflineQueued(res.data)) return true;
      return res.data === true || res.status === 200;
    },

    batchDelete: async (ids, mode, opts): Promise<BatchDeleteResponse> => {
      const commands = ids.map((id) => ({ id, mode: mode ?? 'restrict' }));
      const res = await getApi().post(`${base}/delete/Batch`, { commands }, baseConfig(opts));
      if (isOfflineQueued(res.data)) {
        return { succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults: {}, itemErrors: {}, offlineQueued: true };
      }
      return normalizeBatchResponse<string, boolean>(res.data);
    },

    getSelectionList: async (opts): Promise<SelectionListDto[]> => {
      const res = await getApi().get(`${base}/GetSelectionList`, baseConfig(opts));
      return (res.data ?? []) as SelectionListDto[];
    },

    getResourcePermissions: async (opts): Promise<ResourcePermissions> => {
        // ─── ۱. fetcher سراسری (Authorization) ───
        if (permissionsFetcher && resourceKey) {
          try {
            return await permissionsFetcher(resourceKey);
          } catch (e: any) {
            if (e?.response?.status !== 404) throw e;
            // 404 → fallback
          }
        }

        // ─── ۲. endpoint قدیمی resource-specific (اگر هنوز وجود دارد) ───
        try {
          const res = await getApi().get(`${base}/GetResourcePermissions`, baseConfig(opts));
          return res.data as ResourcePermissions;
        } catch (e: any) {
          if (e?.response?.status !== 404) throw e;
        }

        // ─── ۳. fallback: همه مجاز ───
        return { canCreate: true, canRead: true, canUpdate: true, canDelete: true };
      },
  };
}