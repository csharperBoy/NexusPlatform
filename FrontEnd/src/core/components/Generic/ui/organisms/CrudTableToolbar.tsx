/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · crud-table-toolbar, table-controls, excel-import,
 *            excel-export, excel-template, server-side-filters,
 *            column-visibility, density, tree-expand-collapse
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { type ReactNode } from 'react';

export interface CrudTableToolbarProps {
  /** جستجوی سراسری (CrudSearchBar) */
  search?: ReactNode;

  /** فیلترهای سرور (CrudServerFilterBar) — در ردیف دوم */
  serverFilters?: ReactNode;

  /** Excel toolbar (CrudExcelToolbar) */
  excel?: ReactNode;

  /** آینده: column visibility, column reorder, ... */
  columnControls?: ReactNode;

  /** آینده: density toggle (compact/normal/comfortable) */
  density?: ReactNode;

  /** کنترل‌های مختص variant — مثل expand/collapse در درخت */
  extras?: ReactNode;

  /** اگر true، بدون توجه به محتوا رندر نشو */
  hidden?: boolean;
}

/**
 * نوار ابزار اختصاصی جدول. تمام کنترل‌های «داده‌ی جدول» اینجا جمع می‌شوند.
 *
 * دو ردیف:
 *  - ردیف ۱: جستجو + دکمه‌های ابزار (Excel، Column controls، extras)
 *  - ردیف ۲: فیلترهای سرور (اختیاری)
 *
 * کاربرد: داخل Card جدول، در بالاترین نقطه. توسط CrudPageShell مدیریت می‌شود.
 *
 * @example
 * <CrudTableToolbar
 *   search={<CrudSearchBar ... />}
 *   excel={<CrudExcelToolbar ... />}
 *   extras={<ExpandCollapseButtons />}
 *   serverFilters={<CrudServerFilterBar ... />}
 * />
 */
export function CrudTableToolbar({
  search,
  serverFilters,
  excel,
  columnControls,
  density,
  extras,
  hidden,
}: CrudTableToolbarProps) {
  if (hidden) return null;

  const hasRow1 = !!(search || excel || columnControls || density || extras);
  const hasRow2 = !!serverFilters;

  if (!hasRow1 && !hasRow2) return null;

  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-700">
      {hasRow1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex-1 min-w-[200px] max-w-md">
            {search}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {excel}
            {columnControls}
            {density}
            {extras}
          </div>
        </div>
      )}

      {hasRow2 && (
        <div className="p-3">
          {serverFilters}
        </div>
      )}
    </div>
  );
}