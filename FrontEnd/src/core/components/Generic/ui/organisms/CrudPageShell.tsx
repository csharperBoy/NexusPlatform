/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · crud-page-shell, page-layout, custom-form-renderers,
 *            crud-table-toolbar
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { type ReactNode } from 'react';
import { CrudHeaderBar } from '../molecules/CrudHeaderBar';
import { CrudBanners } from '../molecules/CrudBanners';

interface CrudPageShellProps {
  // ─── Header ───
  title: string;
  totalCount: number;
  newCount: number;
  modifiedCount: number;
  hasChanges: boolean;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;

  // ─── Banners ───
  error?: string | null;
  successMessage?: string | null;

  // ─── Slots ───
  /** CrudTableToolbar — بالای جدول، داخل Card همان جدول */
  toolbar?: ReactNode;
  /** محتوای بین toolbar و جدول — مثلاً RootDropZone */
  beforeTable?: ReactNode;
  /** جدول */
  table: ReactNode;
  /** زیر جدول — معمولاً CrudPagination */
  footer?: ReactNode;
  /** مودال‌ها */
  modals?: ReactNode;
  
  /** 'page' (پیش‌فرض) یا 'pane' (برای embed در master-detail) */
  layout?: 'page' | 'pane';
}

export function CrudPageShell({
  title,
  totalCount,
  newCount,
  modifiedCount,
  hasChanges,
  saving,
  onSave,
  onReset,
  error,
  successMessage,
  toolbar,
  beforeTable,
  table,
  footer,
  modals,
  
  layout = 'page',
}: CrudPageShellProps) {
  const outerClass =
    layout === 'pane'
      ? 'dir-rtl text-right space-y-4'
      : 'p-6 dir-rtl text-right bg-gray-50/50 min-h-screen dark:bg-gray-900 space-y-4';

  return (
      <div className={outerClass}>
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700 space-y-4">
        <CrudHeaderBar
          title={title}
          totalCount={totalCount}
          newCount={newCount}
          modifiedCount={modifiedCount}
          hasChanges={hasChanges}
          saving={saving}
          onSave={onSave}
          onReset={onReset}
        />
        <CrudBanners error={error} success={successMessage} />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        {toolbar}
        {beforeTable}
        {table}
        {footer && (
          <div className="border-t border-gray-200 dark:border-gray-700 p-3">
            {footer}
          </div>
        )}
      </div>

      {modals}
    </div>
  );
}