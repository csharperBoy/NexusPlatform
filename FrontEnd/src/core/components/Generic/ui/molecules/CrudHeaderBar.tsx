import React from 'react';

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
  addInlineLabel = 'افزودن درون‌جدولی',
  addLabel = 'افزودن جدید',
  disableSave,
}: CrudHeaderBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-1">
          {title}
        </h1>
        <p className="text-sm text-gray-500 flex flex-wrap items-center gap-2">
          {/* <span>
            کل: <span className="font-semibold text-gray-700 dark:text-gray-300">{totalCount}</span>
          </span> */}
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