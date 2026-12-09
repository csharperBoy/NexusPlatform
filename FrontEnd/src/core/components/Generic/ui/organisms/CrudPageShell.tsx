/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · crud-page-shell, page-layout, custom-form-renderers,
 *            bulk-delete, refresh-button, crud-table-toolbar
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

  // ─── Refresh + Bulk delete ───
  onRefresh?: () => void;
  isRefreshing?: boolean;
  bulkDeleteCount?: number;
  onBulkDelete?: () => void;
  isBulkDeleting?: boolean;

  // ─── Banners ───
  error?: string | null;
  successMessage?: string | null;

  // ─── Slots ───
  /** CrudTableToolbar — بالای جدول، داخل همان card */
  toolbar?: ReactNode;
  /** محتوای بین toolbar و جدول — مثلاً RootDropZone در درخت */
  beforeTable?: ReactNode;
  /** جدول */
  table: ReactNode;
  /** زیر جدول — معمولاً CrudPagination */
  footer?: ReactNode;
  /** مودال‌ها */
  modals?: ReactNode;
}

export function CrudPageShell({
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
  addLabel,
  addInlineLabel,
  onRefresh,
  isRefreshing,
  bulkDeleteCount,
  onBulkDelete,
  isBulkDeleting,
  error,
  successMessage,
  toolbar,
  beforeTable,
  table,
  footer,
  modals,
}: CrudPageShellProps) {
  return (
    <div className="p-6 dir-rtl text-right bg-gray-50/50 min-h-screen dark:bg-gray-900 space-y-4">
      {/* ─── Card 1: Header + Banners ─── */}
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700 space-y-4">
        <CrudHeaderBar
          title={title}
          totalCount={totalCount}
          selectedCount={selectedCount}
          newCount={newCount}
          modifiedCount={modifiedCount}
          hasChanges={hasChanges}
          saving={saving}
          onSave={onSave}
          onReset={onReset}
          onAdd={onAdd}
          onAddInline={onAddInline}
          addLabel={addLabel}
          addInlineLabel={addInlineLabel}
          onRefresh={onRefresh}
          isRefreshing={isRefreshing}
          bulkDeleteCount={bulkDeleteCount}
          onBulkDelete={onBulkDelete}
          isBulkDeleting={isBulkDeleting}
        />

        <CrudBanners error={error} success={successMessage} />
      </div>

      {/* ─── Card 2: Table Cluster (toolbar + table + pagination) ─── */}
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