import type { BaseEntity } from '../api/entities';
import type { CrudSliceCore, DataSlice, SelectionListsSlice, FiltersSlice } from './types';

/**
 * تایپ کامل store برای حالت فلت.
 * با اضافه شدن sliceهای جدید، این تایپ هم گسترش می‌یابد.
 */
export type FlatStoreState<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
> = CrudSliceCore<TDto, TCreateCmd, TUpdateCmd, TSearchReq> &
  DataSlice<TDto> &
  SelectionListsSlice &
  FiltersSlice;