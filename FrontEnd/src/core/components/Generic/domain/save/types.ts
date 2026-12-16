import type { CrudApi } from '../../api/types';
import type { CrudApiOptions } from '../../api/apiOptions';
import type { BaseEntity } from '../../api/entities';

export interface SaveContext<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
> {
  api: CrudApi<TDto, TCreateCmd, TUpdateCmd, TSearchReq>;
  apiOptions?: CrudApiOptions;

  items: TDto[];
  initialItems: TDto[];
  newItemIds: Set<string>;
  modifiedIds: Set<string>;
  deletedIds: Set<string>;

  mapToCreate?: (item: TDto) => TCreateCmd;
  mapToUpdate?: (item: TDto) => TUpdateCmd;
}

export interface SaveResult {
  createdCount: number;
  updatedCount: number;
  deletedCount: number;
  offlineQueued: boolean;
  errors: string[];
  itemErrors: Record<string, string>;
  /** tempId → realId (برای batchCreate) */
  itemResults: Record<string, string>;
}

export const emptySaveResult = (): SaveResult => ({
  createdCount: 0,
  updatedCount: 0,
  deletedCount: 0,
  offlineQueued: false,
  errors: [],
  itemErrors: {},
  itemResults: {},
});

export type SaveStrategy<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
> = (ctx: SaveContext<TDto, TCreateCmd, TUpdateCmd, TSearchReq>) => Promise<SaveResult>;

