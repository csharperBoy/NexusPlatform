/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · crud-page-shell, page-layout, custom-form-renderers,
 *            bulk-delete, refresh-button
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { type ReactNode } from 'react';
import type { SelectionListDto } from '../../api/entities';
import type { ServerFilterDef } from '../../types/serverFilters';
import { CrudHeaderBar } from '../molecules/CrudHeaderBar';
import { CrudBanners } from '../molecules/CrudBanners';
import { CrudSearchBar } from '../molecules/CrudSearchBar';
import { CrudServerFilterBar } from '../molecules/CrudServerFilterBar';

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

  // ─── Refresh + Bulk delete (NEW) ───
  onRefresh?: () => void;
  isRefreshing?: boolean;
  bulkDeleteCount?: number;
  onBulkDelete?: () => void;
  isBulkDeleting?: boolean;

  // ─── Banners ───
  error?: string | null;
  successMessage?: string | null;

  // ─── Search & Filters ───
  enableSearch?: boolean;
  globalSearch: string;
  onGlobalSearchChange: (q: string) => void;

  serverFilterDefs?: ServerFilterDef[];
  serverFilterMode?: 'auto' | 'manual';
  serverFilterValues: Record<string, unknown>;
  onServerFilterChange: (key: string, value: unknown) => void;
  onServerFilterApply: (values: Record<string, unknown>) => void;
  onServerFilterClear: () => void;
  selectionLists: Record<string, SelectionListDto[]>;
  isLoading?: boolean;

  // ─── Slots ───
  searchBarExtras?: ReactNode;
  beforeTable?: ReactNode;
  table: ReactNode;
  footer?: ReactNode;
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
  enableSearch = true,
  globalSearch,
  onGlobalSearchChange,
  serverFilterDefs = [],
  serverFilterMode = 'auto',
  serverFilterValues,
  onServerFilterChange,
  onServerFilterApply,
  onServerFilterClear,
  selectionLists,
  isLoading,
  searchBarExtras,
  beforeTable,
  table,
  footer,
  modals,
}: CrudPageShellProps) {
  const hasSearchRow = enableSearch || !!searchBarExtras;
  const hasServerFilters = serverFilterDefs.length > 0;

  return (
    <div className="p-6 dir-rtl text-right bg-gray-50/50 min-h-screen dark:bg-gray-900 space-y-4">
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

        {hasSearchRow && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-700">
            {enableSearch && (
              <CrudSearchBar value={globalSearch} onChange={onGlobalSearchChange} />
            )}
            {searchBarExtras}
          </div>
        )}

        {hasServerFilters && (
          <CrudServerFilterBar
            filters={serverFilterDefs}
            values={serverFilterValues}
            mode={serverFilterMode}
            onChange={onServerFilterChange}
            onApply={onServerFilterApply}
            onClear={onServerFilterClear}
            selectionLists={selectionLists}
            isLoading={isLoading}
          />
        )}
      </div>

      {beforeTable}
      {table}
      {footer}
      {modals}
    </div>
  );
}