import type { CrudApiOptions } from './apiOptions';
import type { DeleteMode, SelectionListDto } from './entities';

export type BatchStatus = 'AllSucceeded' | 'PartialSuccess' | 'AllFailed';

export interface BatchResponse<Key extends string = string, Value = unknown> {
  succeeded: boolean;
  status: BatchStatus;
  successMessages: string[];
  errors: string[];
  itemResults: Record<Key, Value>;
  itemErrors: Record<Key, string>;
  offlineQueued: boolean;
}

export type BatchCreateResponse = BatchResponse<string, string>;
export type BatchUpdateResponse = BatchResponse<string, boolean>;
export type BatchDeleteResponse = BatchResponse<string, boolean>;

export interface CreateResponse {
  id: string;
  offlineQueued: boolean;
}

export interface ResourcePermissions {
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canExport?: boolean;
}

export interface CrudListParams {
  filters?: Record<string, unknown>;
  pagination?: { pageIndex: number; pageSize: number };
  sort?: { by: string; direction: 'asc' | 'desc' };   // ← NEW
}

export interface CrudListResult<T> {
  items: T[];
  totalCount: number;
}

export interface CrudApi<TDto, TCreateCmd, TUpdateCmd, TSearchReq = unknown> {
  getList: (params?: CrudListParams, opts?: CrudApiOptions) => Promise<CrudListResult<TDto>>;
  search?: (req: TSearchReq, opts?: CrudApiOptions) => Promise<CrudListResult<TDto>>;

  create: (cmd: TCreateCmd, opts?: CrudApiOptions) => Promise<CreateResponse>;
  batchCreate: (cmds: TCreateCmd[], opts?: CrudApiOptions) => Promise<BatchCreateResponse>;

  update: (id: string, cmd: TUpdateCmd, opts?: CrudApiOptions) => Promise<boolean>;
  batchUpdate: (cmds: TUpdateCmd[], opts?: CrudApiOptions) => Promise<BatchUpdateResponse>;

  delete: (id: string, mode?: DeleteMode, opts?: CrudApiOptions) => Promise<boolean>;
  batchDelete: (ids: string[], mode?: DeleteMode, opts?: CrudApiOptions) => Promise<BatchDeleteResponse>;

  getSelectionList?: (opts?: CrudApiOptions) => Promise<SelectionListDto[]>;
  getResourcePermissions?: (opts?: CrudApiOptions) => Promise<ResourcePermissions>;
}