import React, { useMemo, type ReactNode } from 'react';
import type { BaseEntity } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import {
  computeStickyLayout,
  stickyCellStyle,
  type StickyLayout,
} from '../sticky';

interface CrudTableShellProps<T extends BaseEntity> {
  columns: ColumnDef<T>[];
  rows: T[];
  getRowKey: (item: T) => string;
  renderRow: (item: T, stickyLayout: StickyLayout) => ReactNode;
  isLoading: boolean;
  emptyMessage?: string;
  showColumnFilters: boolean;
  columnFilters: Record<string, string>;
  onColumnFilterChange: (colKey: string, value: string) => void;
  /** ستون درگ‌واِدراپ (فقط درخت) */
  showDragColumn?: boolean;
  showStatusColumn?: boolean;
  showActionsColumn: boolean;
  actionsLabel?: string;
  stickyAction?: 'left' | 'right';
  stickyActionWidth?: number;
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
  showDragColumn = false,
  showStatusColumn = false,
  showActionsColumn,
  actionsLabel = 'عملیات',
  stickyAction,
  stickyActionWidth,
}: CrudTableShellProps<T>) {
  const stickyMap = useMemo(
    () => computeStickyLayout(columns, stickyAction, stickyActionWidth),
    [columns, stickyAction, stickyActionWidth],
  );

  const actionWidth = stickyActionWidth ?? 100;
  const statusWidth = 100;

  const colSpan =
    columns.length +
    (showDragColumn ? 1 : 0) +
    (showStatusColumn ? 1 : 0) +
    (showActionsColumn ? 1 : 0);

  const HEADER_BG = 'bg-gray-50 dark:bg-gray-700';

  return (
    <div className="overflow-x-auto w-full max-w-full min-w-0 [contain:inline-size] rounded-xl border border-gray-200 shadow-sm bg-white dark:border-gray-700 dark:bg-gray-800">
      <table className="w-full min-w-max text-right text-sm text-gray-700 dark:text-gray-300">
        <thead className="text-xs text-gray-700 dark:text-gray-300">
          <tr className={HEADER_BG}>
            {showDragColumn && (
              <th className="p-3 w-10 text-center font-semibold">جابه‌جایی</th>
            )}
            {columns.map((col) => {
              const info = stickyMap[String(col.key)];
              return (
                <th
                  key={String(col.key)}
                  className={`p-3 font-semibold whitespace-nowrap ${
                    info ? `${HEADER_BG} ` : ''
                  }`}
                  style={{
                    ...(col.minWidth ? { minWidth: `${col.minWidth}px` } : {}),
                    ...stickyCellStyle(info, 10),
                  }}
                >
                  {col.label}
                </th>
              );
            })}
            {showStatusColumn && (
              <th
                className="p-3 font-semibold text-center whitespace-nowrap"
                style={{ minWidth: statusWidth }}
              >
                وضعیت
              </th>
            )}
            {showActionsColumn && (
              <th
                className={`p-3 font-semibold text-center whitespace-nowrap ${
                  stickyAction ? HEADER_BG : ''
                }`}
                style={{
                  minWidth: actionWidth,
                  ...stickyCellStyle(stickyMap['__action__'], 10),
                }}
              >
                {actionsLabel}
              </th>
            )}
          </tr>

          {showColumnFilters && (
            <tr className={HEADER_BG}>
              {showDragColumn && <th className="px-2 py-1.5 w-10" />}
              {columns.map((col) => {
                const info = stickyMap[String(col.key)];
                return (
                  <th
                    key={String(col.key)}
                    className={`px-2 py-1.5 ${info ? `${HEADER_BG} ` : ''}`}
                    style={stickyCellStyle(info, 10)}
                  >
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
                );
              })}
              {showStatusColumn && (
                <th className="px-2 py-1.5" style={{ minWidth: statusWidth }} />
              )}
              {showActionsColumn && (
                <th
                  className={`px-2 py-1.5 ${stickyAction ? HEADER_BG : ''}`}
                  style={{
                    minWidth: actionWidth,
                    ...stickyCellStyle(stickyMap['__action__'], 10),
                  }}
                />
              )}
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
                {renderRow(item, stickyMap)}
              </React.Fragment>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}