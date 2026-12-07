import React from 'react';
import type { PaginationState } from '../../slices/types';

interface CrudPaginationProps {
  pagination: PaginationState;
  onChange: (partial: Partial<PaginationState>) => void;
  totalFiltered?: number;
}

export function CrudPagination({
  pagination,
  onChange,
  totalFiltered,
}: CrudPaginationProps) {
  // ─── server mode: همیشه از totalCount بک‌اند استفاده کن ───
  // ─── client mode: از totalFiltered (طول بعد از فیلتر) استفاده کن ───
  const total =
    pagination.mode === 'server'
      ? pagination.totalCount
      : (totalFiltered ?? pagination.totalCount);

  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-lg border border-gray-200 text-sm dark:bg-gray-800 dark:border-gray-700">
      <span className="text-gray-600 dark:text-gray-400">
        صفحه {pagination.pageIndex + 1} از {pageCount} — مجموع: {total}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pagination.pageIndex === 0}
          onClick={() => onChange({ pageIndex: pagination.pageIndex - 1 })}
          className="px-3 py-1 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded text-gray-700 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          قبلی
        </button>
        <button
          type="button"
          disabled={pagination.pageIndex + 1 >= pageCount}
          onClick={() => onChange({ pageIndex: pagination.pageIndex + 1 })}
          className="px-3 py-1 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded text-gray-700 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          بعدی
        </button>
      </div>
    </div>
  );
}