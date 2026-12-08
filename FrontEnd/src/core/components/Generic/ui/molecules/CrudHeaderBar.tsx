/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · page-header, bulk-delete, refresh-button
 * LAYER    · ui/molecules
 * ────────────────────────────────────────────────────────────
 */
import React from 'react';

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

const SpinnerIcon = () => (
  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
  </svg>
);

interface CrudHeaderBarProps {
  title: string;
  totalCount: number;
  selectedCount: number;
  newCount: number;
  modifiedCount: number;
  hasChanges: boolean;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
  onAdd?: () => void;
  onAddInline?: () => void;
  addLabel?: string;
  addInlineLabel?: string;
  disableSave?: boolean;

  // ─── NEW ───
  onRefresh?: () => void;
  isRefreshing?: boolean;
  bulkDeleteCount?: number;
  onBulkDelete?: () => void;
  isBulkDeleting?: boolean;
}

export function CrudHeaderBar({
  title,
  totalCount,
  selectedCount,
  newCount,
  modifiedCount,
  hasChanges,
  saving,
  onSave,
  onReset,
  onAdd,
  onAddInline,
  addLabel = 'افزودن جدید',
  addInlineLabel,
  disableSave,
  onRefresh,
  isRefreshing,
  bulkDeleteCount = 0,
  onBulkDelete,
  isBulkDeleting,
}: CrudHeaderBarProps) {
  const showBulkDelete = !!onBulkDelete && bulkDeleteCount > 0;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-1">
          {title}
        </h1>
        <p className="text-sm text-gray-500 flex flex-wrap items-center gap-2">
          <span>
            کل:{' '}
            <span className="font-semibold text-gray-700 dark:text-gray-300">{totalCount}</span>
          </span>
          {selectedCount > 0 && (
            <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-xs">
              {selectedCount} انتخاب‌شده
            </span>
          )}
          {hasChanges && (
            <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-xs">
              {newCount > 0 && `${newCount} جدید`}
              {newCount > 0 && modifiedCount > 0 && '، '}
              {modifiedCount > 0 && `${modifiedCount} تغییر`}
            </span>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing || saving}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 inline-flex items-center gap-1.5"
            title="بارگذاری مجدد"
          >
            {isRefreshing ? <SpinnerIcon /> : <RefreshIcon />}
            <span className="hidden sm:inline">بروزرسانی</span>
          </button>
        )}

        {showBulkDelete && (
          <button
            type="button"
            onClick={onBulkDelete}
            disabled={isBulkDeleting || saving}
            className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50 inline-flex items-center gap-1.5"
            title={`حذف ${bulkDeleteCount} ردیف`}
          >
            {isBulkDeleting ? <SpinnerIcon /> : <TrashIcon />}
            <span>حذف {bulkDeleteCount}</span>
          </button>
        )}

        {hasChanges && (
          <button
            type="button"
            onClick={onReset}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            انصراف
          </button>
        )}

        <button
          type="button"
          onClick={onSave}
          disabled={!hasChanges || saving || disableSave}
          className={`rounded-lg px-5 py-2 text-sm font-medium shadow-sm ${
            hasChanges && !saving && !disableSave
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500'
          }`}
        >
          {saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
        </button>

        {onAddInline && (
          <button
            type="button"
            onClick={onAddInline}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            {addInlineLabel ?? 'افزودن درون‌جدولی'}
          </button>
        )}

        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            {addLabel ?? 'افزودن جدید'}
          </button>
        )}
      </div>
    </div>
  );
}