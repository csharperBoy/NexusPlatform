/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · crud-table-toolbar, table-controls, excel-import,
 *            excel-export, excel-template, server-side-filters,
 *            bulk-delete, refresh-button
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { type ReactNode } from 'react';

const RefreshIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
);
const TrashIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
    />
  </svg>
);
const PlusIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 4v16m8-8H4" />
  </svg>
);
const Spinner = () => (
  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
  </svg>
);

export interface CrudTableToolbarProps {
  // ─── Search ───
  search?: ReactNode;

  // ─── Server filters (row 2) ───
  serverFilters?: ReactNode;

  // ─── Add actions ───
  onAdd?: () => void;
  addLabel?: string;
  onAddInline?: () => void;
  addInlineLabel?: string;

  // ─── Refresh ───
  onRefresh?: () => void;
  isRefreshing?: boolean;

  // ─── Bulk delete ───
  onBulkDelete?: () => void;
  bulkDeleteCount?: number;
  isBulkDeleting?: boolean;

  // ─── Slots ───
  excel?: ReactNode;
  columnControls?: ReactNode;
  density?: ReactNode;
  extras?: ReactNode;

  hidden?: boolean;
}

export function CrudTableToolbar({
  search,
  serverFilters,
  onAdd,
  addLabel = 'افزودن جدید',
  onAddInline,
  addInlineLabel,
  onRefresh,
  isRefreshing,
  onBulkDelete,
  bulkDeleteCount = 0,
  isBulkDeleting,
  excel,
  columnControls,
  density,
  extras,
  hidden,
}: CrudTableToolbarProps) {
  if (hidden) return null;

  const hasRow1 = !!(
    search ||
    onAdd ||
    onAddInline ||
    onRefresh ||
    (onBulkDelete && bulkDeleteCount > 0) ||
    excel ||
    columnControls ||
    density ||
    extras
  );
  const hasRow2 = !!serverFilters;

  if (!hasRow1 && !hasRow2) return null;

  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-700">
      {hasRow1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex-1 min-w-[200px] max-w-md">{search}</div>

          <div className="flex flex-wrap items-center gap-2">
            {onAdd && (
              <button
                type="button"
                onClick={onAdd}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                <PlusIcon />
                <span>{addLabel}</span>
              </button>
            )}

            {onAddInline && (
              <button
                type="button"
                onClick={onAddInline}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                <PlusIcon />
                <span>{addInlineLabel ?? 'درون‌جدولی'}</span>
              </button>
            )}

            {onBulkDelete && bulkDeleteCount > 0 && (
              <button
                type="button"
                onClick={onBulkDelete}
                disabled={isBulkDeleting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                title={`حذف ${bulkDeleteCount} ردیف`}
              >
                {isBulkDeleting ? <Spinner /> : <TrashIcon />}
                <span>حذف ({bulkDeleteCount})</span>
              </button>
            )}

            {excel}
            {columnControls}
            {density}

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                title="بارگذاری مجدد"
              >
                {isRefreshing ? <Spinner /> : <RefreshIcon />}
                <span className="hidden sm:inline">بروزرسانی</span>
              </button>
            )}

            {extras}
          </div>
        </div>
      )}

      {hasRow2 && <div className="p-3">{serverFilters}</div>}
    </div>
  );
}