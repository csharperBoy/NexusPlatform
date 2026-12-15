/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · association-api, relation-manager
 * LAYER    · api
 * ────────────────────────────────────────────────────────────
 */
import getAPI from '@/core/api/axiosClient';
import type { CrudApiOptions } from './apiOptions';
import { DEFAULT_CRUD_API_OPTIONS } from './apiOptions';
import type { SelectionListDto } from './entities';

export interface SyncItem {
  id: string;
  description?: string | null;
}

export interface AssociationSyncResult {
  added: string[];
  removed: string[];
  kept: string[];
}

export interface AssociationApi {
  getRights: (leftId: string, opts?: CrudApiOptions) => Promise<SelectionListDto[]>;
  getLefts: (rightId: string, opts?: CrudApiOptions) => Promise<SelectionListDto[]>;
  getRightsBatch: (
    leftIds: string[],
    opts?: CrudApiOptions,
  ) => Promise<Record<string, SelectionListDto[]>>;
  sync: (leftId: string, items: SyncItem[], opts?: CrudApiOptions) => Promise<AssociationSyncResult>;
}

export interface AssociationApiConfig {
  moduleName: string;
  resourcePath: string;
  apiPrefix?: string;
}

export function createAssociationApi(config: AssociationApiConfig): AssociationApi {
  const { moduleName, resourcePath, apiPrefix = '' } = config;
  const base = `${apiPrefix}/${resourcePath}`;
  const getApi = () => getAPI(moduleName);
  const baseConfig = (opts?: CrudApiOptions) => ({
    offlineStrategy: opts?.offlineStrategy ?? DEFAULT_CRUD_API_OPTIONS.offlineStrategy,
    moduleName,
  });

  return {
    getRights: async (leftId, opts) => {
      const res = await getApi().get(`${base}/GetRights/${leftId}`, baseConfig(opts));
      return (Array.isArray(res.data) ? res.data : []) as SelectionListDto[];
    },

    getLefts: async (rightId, opts) => {
      const res = await getApi().get(`${base}/GetLefts/${rightId}`, baseConfig(opts));
      return (Array.isArray(res.data) ? res.data : []) as SelectionListDto[];
    },

    getRightsBatch: async (leftIds, opts) => {
      if (!leftIds || leftIds.length === 0) return {};
      const res = await getApi().post(`${base}/GetRightsBatch`, leftIds, baseConfig(opts));
      return (res.data ?? {}) as Record<string, SelectionListDto[]>;
    },

    sync: async (leftId, items, opts) => {
      const res = await getApi().post(`${base}/Sync/${leftId}`, items, baseConfig(opts));
      return res.data as AssociationSyncResult;
    },
  };
}