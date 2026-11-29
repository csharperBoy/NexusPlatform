import type { CrudApiOptions } from './apiOptions';
import type { DeleteMode, SelectionListDto } from './entities';

export type BatchStatus = 'AllSucceeded' | 'PartialSuccess' | 'AllFailed';

export interface BatchResponse<Key extends string = string, Value = unknown> {
  succeeded: boolean;
  status: BatchStatus;
  successMessages: string[];
  errors: string[];
  /** create: { tempId → realId } | update/delete: { id → boolean } */
  itemResults: Record<Key, Value>;
  itemErrors: Record<Key, string>;
  /** true اگر درخواست در صف offline ذخیره شده باشد */
  offlineQueued: boolean;
}

export type BatchCreateResponse = BatchResponse<string, string>;
export type BatchUpdateResponse = BatchResponse<string, boolean>;
export type BatchDeleteResponse = BatchResponse<string, boolean>;

export interface CreateResponse {
  id: string;
  offlineQueued: boolean;
}

export interface CrudApi<TDto, TCreateCmd, TUpdateCmd, TSearchReq = unknown> {
  getList: (opts?: CrudApiOptions) => Promise<TDto[]>;
  search?: (req: TSearchReq, opts?: CrudApiOptions) => Promise<TDto[]>;

  create: (cmd: TCreateCmd, opts?: CrudApiOptions) => Promise<CreateResponse>;
  batchCreate: (cmds: TCreateCmd[], opts?: CrudApiOptions) => Promise<BatchCreateResponse>;

  update: (id: string, cmd: TUpdateCmd, opts?: CrudApiOptions) => Promise<boolean>;
  batchUpdate: (cmds: TUpdateCmd[], opts?: CrudApiOptions) => Promise<BatchUpdateResponse>;

  delete: (id: string, mode?: DeleteMode, opts?: CrudApiOptions) => Promise<boolean>;
  batchDelete: (ids: string[], mode?: DeleteMode, opts?: CrudApiOptions) => Promise<BatchDeleteResponse>;

  getSelectionList?: (opts?: CrudApiOptions) => Promise<SelectionListDto[]>;
}