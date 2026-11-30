import type { CrudApi } from '../../api/types';
import type { CrudApiOptions } from '../../api/apiOptions';
import type { BaseEntity } from '../../api/entities';

export interface SaveContext<TDto extends BaseEntity, TCreateCmd, TUpdateCmd> {
  api: CrudApi<TDto, TCreateCmd, TUpdateCmd, unknown>;
  apiOptions?: CrudApiOptions;

  items: TDto[];
  initialItems: TDto[];
  newItemIds: Set<string>;
  modifiedIds: Set<string>;
  deletedIds: Set<string>;

  /** تبدیل DTO به CreateCmd؛ اگر تعریف نشود، خود DTO ارسال می‌شود */
  mapToCreate?: (item: TDto) => TCreateCmd;
  /** تبدیل DTO به UpdateCmd؛ اگر تعریف نشود، خود DTO ارسال می‌شود */
  mapToUpdate?: (item: TDto) => TUpdateCmd;

  getId: (item: TDto) => string;
}

export interface SaveResult {
  createdCount: number;
  updatedCount: number;
  deletedCount: number;
  offlineQueued: boolean;
  errors: string[];
  itemErrors: Record<string, string>;
}

export type SaveStrategy<TDto extends BaseEntity, TCreateCmd, TUpdateCmd> = (
  ctx: SaveContext<TDto, TCreateCmd, TUpdateCmd>,
) => Promise<SaveResult>;

export const emptySaveResult = (): SaveResult => ({
  createdCount: 0,
  updatedCount: 0,
  deletedCount: 0,
  offlineQueued: false,
  errors: [],
  itemErrors: {},
});