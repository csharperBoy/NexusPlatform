import React, { type ReactNode } from 'react';
import type { BaseEntity } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';

interface CrudTableShellProps<T extends BaseEntity> {
  columns: ColumnDef<T>[];
  rows: T[];
  getRowKey: (item: T) => string;
  renderRow: (item: T) => ReactNode;
  isLoading: boolean;
  emptyMessage?: string;
  showColumnFilters: boolean;
  columnFilters: Record<string, string>;
  onColumnFilterChange: (colKey: string, value: string) => void;
  showActionsColumn: boolean;
  actionsLabel?: string;
}

export function CrudTableShell<T extends BaseEntity>({
  columns,
  rows,
  getRowKey,
  renderRow,
  isLoading,
  emptyMessage = 'رکوردی یافت نشد.',
  showColumnFilters,
  columnFilters,
  onColumnFilterChange,
  showActionsColumn,
  actionsLabel = 'عملیات',
}: CrudTableShellProps<T>) {
  const colSpan = columns.length + (showActionsColumn ? 1 : 0);

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm bg-white dark:border-gray-700 dark:bg-gray-800">
      <table className="w-full text-right text-sm text-gray-700 dark:text-gray-300">
        <thead className="bg-gray-50 text-xs text-gray-700 dark:bg-gray-700 dark:text-gray-300">
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className="p-3 font-semibold"
                style={col.minWidth ? { minWidth: `${col.minWidth}px` } : undefined}
              >
                {col.label}
              </th>
            ))}
            {showActionsColumn && (
              <th className="p-3 font-semibold text-center">{actionsLabel}</th>
            )}
          </tr>
          {showColumnFilters && (
            <tr className="bg-gray-50 dark:bg-gray-700">
              {columns.map((col) => (
                <th key={String(col.key)} className="px-2 py-1.5">
                  <input
                    type="text"
                    placeholder={`سرچ ${col.label}...`}
                    value={columnFilters[String(col.key)] ?? ''}
                    onChange={(e) =>
                      onColumnFilterChange(String(col.key), e.target.value)
                    }
                    className="w-full rounded border border-gray-300 p-1 text-xs font-normal outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  />
                </th>
              ))}
              {showActionsColumn && <th className="px-2 py-1.5" />}
            </tr>
          )}
        </thead>

        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {isLoading ? (
            <tr>
              <td colSpan={colSpan} className="text-center py-12 text-gray-400">
                در حال بارگذاری...
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={colSpan} className="text-center py-12 text-gray-400">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((item) => (
              <React.Fragment key={getRowKey(item)}>
                {renderRow(item)}
              </React.Fragment>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}