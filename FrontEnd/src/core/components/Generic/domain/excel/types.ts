/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · excel-import, excel-export
 * LAYER    · domain/excel
 * ──────────────────────────────────────────────────────────── */
import type { ColumnDef } from '../columns/types';
import type { SelectionListDto } from '../../api/entities';

export interface PreparedRow {
  row: Record<string, unknown>;
  matchVal: string;
  parentMatchVal: string | null;
}

export interface ExcelImportOptions<T> {
  columns: ColumnDef<T>[];
  selectionLists: Record<string, SelectionListDto[]>;
  matchKey: string;
  parentHeader?: string;
  maxDepth?: number;
  getCreateDefaults?: () => Record<string, unknown>;
}

export interface FlatApplyResult<T> {
  items: T[];
  addedIds: string[];
  updatedIds: string[];
  skipped: number;
}

export interface TreeApplyResult<T> extends FlatApplyResult<T> {
  parentResolved: number;
  parentUnresolved: number;
  parentSelfRef: number;
  parentCycles: number;
  parentMaxDepth: number;
}