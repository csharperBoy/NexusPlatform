/**
 * FEATURES · master-detail, master-detail-crud-api
 * LAYER    · api
 * ──────────────────────────────────────────────────────────── */
import getAPI from '@/core/api/axiosClient';
import type { CrudApiOptions } from './apiOptions';
import { DEFAULT_CRUD_API_OPTIONS } from './apiOptions';
import type { DeleteMode } from './entities';
import type {
  BatchCreateResponse, BatchDeleteResponse, BatchResponse, BatchStatus,
  BatchUpdateResponse, CreateResponse, CrudApi, CrudListParams, CrudListResult,
  ResourcePermissions,
} from './types';

export interface MasterDetailApiConfig {
  moduleName: string;
  resourcePath: string;
  apiPrefix?: string;
  resourceKey?: string;
  permissionsFetcher?: (resourceKey: string) => Promise<ResourcePermissions>;
}

/**
 * API مشترک برای Master-Detail.
 * همه‌ی متدها masterId را به‌عنوان آرگومان اول می‌گیرند (master-scoped per call).
 * این‌طور می‌شود یک singleton مثل AssociationApi.
 */
export interface MasterDetailApi<TDto, TCreateCmd, TUpdateCmd> {
  getList: (
    masterId: string,
    params?: CrudListParams,
    opts?: CrudApiOptions,
  ) => Promise<CrudListResult<TDto>>;

  getListBatch: (
    masterIds: string[],
    opts?: CrudApiOptions,
  ) => Promise<Record<string, TDto[]>>;

  create: (
    masterId: string,
    cmd: TCreateCmd,
    opts?: CrudApiOptions,
  ) => Promise<CreateResponse>;

  batchCreate: (
    masterId: string,
    cmds: TCreateCmd[],
    opts?: CrudApiOptions,
  ) => Promise<BatchCreateResponse>;

  update: (
    masterId: string,
    id: string,
    cmd: TUpdateCmd,
    opts?: CrudApiOptions,
  ) => Promise<boolean>;

  batchUpdate: (
    masterId: string,
    cmds: TUpdateCmd[],
    opts?: CrudApiOptions,
  ) => Promise<BatchUpdateResponse>;

  delete: (
    masterId: string,
    id: string,
    mode?: DeleteMode,
    opts?: CrudApiOptions,
  ) => Promise<boolean>;

  batchDelete: (
    masterId: string,
    ids: string[],
    mode?: DeleteMode,
    opts?: CrudApiOptions,
  ) => Promise<BatchDeleteResponse>;

  getResourcePermissions?: (opts?: CrudApiOptions) => Promise<ResourcePermissions>;
}

const generateTempId = (): string =>
  `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const isOfflineQueued = (data: any): boolean => data?._isOfflineQueued === true;

function normalizeBatchResponse<K extends string, V>(
  raw: any,
  offlineQueued = false,
): BatchResponse<K, V> {
  const succeeded = raw?.succeeded ?? raw?.Succeeded ?? true;
  const successMessages: string[] = raw?.successMessages ?? raw?.SuccessMessages ?? [];
  const errors: string[] = raw?.errors ?? raw?.Errors ?? [];
  const itemResults: Record<string, V> = raw?.itemResults ?? raw?.ItemResults ?? {};
  const itemErrors: Record<string, string> = raw?.itemErrors ?? raw?.ItemErrors ?? {};
  const statusRaw: string | undefined = raw?.status ?? raw?.Status;
  const status: BatchStatus =
    (statusRaw as BatchStatus | undefined) ??
    (succeeded
      ? errors.length > 0 || Object.keys(itemErrors).length > 0
        ? 'PartialSuccess'
        : 'AllSucceeded'
      : 'AllFailed');
  return {
    succeeded,
    status,
    successMessages,
    errors,
    itemResults: itemResults as Record<K, V>,
    itemErrors,
    offlineQueued,
  };
}

function normalizeListResponse<T>(data: any): CrudListResult<T> {
  if (Array.isArray(data)) return { items: data, totalCount: data.length };
  return {
    items: (data?.items ?? data?.Items ?? []) as T[],
    totalCount: data?.totalCount ?? data?.TotalCount ?? 0,
  };
}

export function createMasterDetailApi<TDto, TCreateCmd, TUpdateCmd>(
  config: MasterDetailApiConfig,
): MasterDetailApi<TDto, TCreateCmd, TUpdateCmd> {
  const { moduleName, resourcePath, apiPrefix = '', resourceKey, permissionsFetcher } = config;
  const base = `${apiPrefix}/${resourcePath}`;
  const getApi = () => getAPI(moduleName);
  const baseConfig = (opts?: CrudApiOptions) => ({
    offlineStrategy: opts?.offlineStrategy ?? DEFAULT_CRUD_API_OPTIONS.offlineStrategy,
    moduleName,
  });

  return {
    getList: async (masterId, params, opts) => {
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
        paramsSerializer: { indexes: null },
      });
      return normalizeListResponse<TDto>(res.data);
    },

    getListBatch: async (masterIds, opts) => {
      if (!masterIds || masterIds.length === 0) return {};
      const res = await getApi().post(`${base}/GetListBatch`, masterIds, baseConfig(opts));
      return (res.data ?? {}) as Record<string, TDto[]>;
    },

    create: async (masterId, cmd, opts) => {
      const res = await getApi().post(`${base}/Create/${masterId}`, cmd, baseConfig(opts));
      if (isOfflineQueued(res.data)) return { id: generateTempId(), offlineQueued: true };
      const id = typeof res.data === 'string' ? res.data : res.data?.id;
      if (!id) throw new Error('پاسخ Create شناسه معتبر برنگرداند.');
      return { id: String(id), offlineQueued: false };
    },

    batchCreate: async (masterId, cmds, opts) => {
      const enriched = cmds.map((c) => ({
        ...c,
        clientTempId: (c as any)?.clientTempId ?? generateTempId(),
      }));
      const res = await getApi().post(
        `${base}/Batch/${masterId}`,
        { commands: enriched },
        baseConfig(opts),
      );
      if (isOfflineQueued(res.data)) {
        const itemResults: Record<string, string> = {};
        enriched.forEach((c: any) => { itemResults[c.clientTempId] = c.clientTempId; });
        return {
          succeeded: true,
          status: 'AllSucceeded',
          successMessages: [],
          errors: [],
          itemResults,
          itemErrors: {},
          offlineQueued: true,
        };
      }
      return normalizeBatchResponse<string, string>(res.data);
    },

    update: async (masterId, id, cmd, opts) => {
      const res = await getApi().put(`${base}/Update/${masterId}/${id}`, cmd, baseConfig(opts));
      if (isOfflineQueued(res.data)) return true;
      return res.data === true || res.status === 200;
    },

    batchUpdate: async (masterId, cmds, opts) => {
      const res = await getApi().put(`${base}/Batch/${masterId}`, { commands: cmds }, baseConfig(opts));
      if (isOfflineQueued(res.data)) {
        return {
          succeeded: true,
          status: 'AllSucceeded',
          successMessages: [],
          errors: [],
          itemResults: {},
          itemErrors: {},
          offlineQueued: true,
        };
      }
      return normalizeBatchResponse<string, boolean>(res.data);
    },

    delete: async (masterId, id, _mode, opts) => {
      const res = await getApi().post(`${base}/delete/${masterId}/${id}`, { id }, baseConfig(opts));
      if (isOfflineQueued(res.data)) return true;
      return res.data === true || res.status === 200;
    },

    batchDelete: async (masterId, ids, _mode, opts) => {
      const commands = ids.map((id) => ({ id }));
      const res = await getApi().post(
        `${base}/delete/Batch/${masterId}`,
        { commands },
        baseConfig(opts),
      );
      if (isOfflineQueued(res.data)) {
        return {
          succeeded: true,
          status: 'AllSucceeded',
          successMessages: [],
          errors: [],
          itemResults: {},
          itemErrors: {},
          offlineQueued: true,
        };
      }
      return normalizeBatchResponse<string, boolean>(res.data);
    },

    getResourcePermissions: async (opts) => {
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

/**
 * اسکوپ کردن MasterDetailApi به یک masterId خاص.
 * خروجی `CrudApi` است که در `GenericCrudPage` استفاده می‌شود.
 */
export function scopeMasterDetailApi<TDto, TCreateCmd, TUpdateCmd>(
  api: MasterDetailApi<TDto, TCreateCmd, TUpdateCmd>,
  masterId: string,
): CrudApi<TDto, TCreateCmd, TUpdateCmd> {
  return {
    getList: (params, opts) => api.getList(masterId, params, opts),
    create: (cmd, opts) => api.create(masterId, cmd, opts),
    batchCreate: (cmds, opts) => api.batchCreate(masterId, cmds, opts),
    update: (id, cmd, opts) => api.update(masterId, id, cmd, opts),
    batchUpdate: (cmds, opts) => api.batchUpdate(masterId, cmds, opts),
    delete: (id, mode, opts) => api.delete(masterId, id, mode, opts),
    batchDelete: (ids, mode, opts) => api.batchDelete(masterId, ids, mode, opts),
    getResourcePermissions: api.getResourcePermissions,
  };
}