import type { BaseEntity, HierarchicalEntity } from '../api/entities';
import type {
  CrudSliceCore, DataSlice, SelectionListsSlice, FiltersSlice, EditingSlice,
  PermissionsSlice, SelectionSlice, DeleteSlice, SaveSlice, PaginationSlice,
  FormSlice, SortingSlice, TreeSlice,
} from './types';

export type CrudBaseState<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
> = CrudSliceCore<TDto, TCreateCmd, TUpdateCmd, TSearchReq> &
  DataSlice<TDto> &
  SelectionListsSlice &
  FiltersSlice &
  EditingSlice<TDto> &
  PermissionsSlice &
  SelectionSlice &
  DeleteSlice<TDto> &
  SaveSlice &
  PaginationSlice &
  FormSlice<TDto> &
  SortingSlice;

export type FlatStoreState<TDto extends BaseEntity, TCreateCmd, TUpdateCmd, TSearchReq = unknown> =
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>;

export type TreeStoreState<TDto extends HierarchicalEntity, TCreateCmd, TUpdateCmd, TSearchReq = unknown> =
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq> & TreeSlice<TDto>;