import type { SelectionListDto } from '../api';

export type ServerFilterType =
  | 'text'
  | 'number'
  | 'select'
  | 'multi-select'
  | 'boolean'
  | 'date'
  | 'date-range';

export interface ServerFilterDef {
  /** کلید فیلد در query payload به سرور */
  key: string;
  label: string;
  type: ServerFilterType;
  /** برای select/multi-select */
  selectionKey?: string;
  staticOptions?: SelectionListDto[];
  placeholder?: string;
  /** مقدار اولیه (اختیاری) */
  defaultValue?: unknown;
}

export type ServerFilterValues = Record<string, unknown>;