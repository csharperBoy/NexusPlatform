import React, { useMemo, type ReactNode, type CSSProperties } from 'react';
import type { BaseEntity } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';

interface StickyInfo {
  side: 'left' | 'right';
  offset: number;
}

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
  /** ستون عملیات هم می‌تواند sticky باشد */
  stickyAction?: 'left' | 'right';
  stickyActionWidth?: number;
}

function computeStickyLayout<T>(
  columns: ColumnDef<T>[],
  stickyAction?: 'left' | 'right',
  stickyActionWidth?: number,
): Record<string, StickyInfo> {
  // تشخیص RTL از DOM
  const isRtl =
    typeof document === 'undefined' ||
    document.documentElement.dir === 'rtl' ||
    document.documentElement.dir === '';

  // ترتیب ستون‌ها طبق رندر DOM (first column renders first, regardless of RTL visual)
  const items = [
    ...columns.map((c) => ({
      key: String(c.key),
      sticky: c.sticky,
      width: c.stickyWidth ?? 120,
    })),
    ...(stickyAction
      ? [
          {
            key: '__action__',
            sticky: stickyAction,
            width: stickyActionWidth ?? 100,
          },
        ]
      : []),
  ];

  const byKey: Record<string, StickyInfo> = {};

  // ─── سمت چپ (physical) ───
  // در RTL، ستون‌هایی که در DOM دیرتر می‌آیند، در صفحه چپ‌ترند.
  // پس برای محاسبه offset، باید از چپ‌ترین شروع کنیم.
  let leftOffset = 0;
  const leftItems = isRtl ? [...items].reverse() : items;
  for (const item of leftItems) {
    if (item.sticky === 'left') {
      byKey[item.key] = { side: 'left', offset: leftOffset };
      leftOffset += item.width;
    }
  }

  // ─── سمت راست (physical) ───
  let rightOffset = 0;
  const rightItems = isRtl ? items : [...items].reverse();
  for (const item of rightItems) {
    if (item.sticky === 'right') {
      byKey[item.key] = { side: 'right', offset: rightOffset };
      rightOffset += item.width;
    }
  }

  return byKey;
}

function stickyStyle(
  info: StickyInfo | undefined,
  zIndex: number,
): CSSProperties | undefined {
  if (!info) return undefined;
  return info.side === 'left'
    ? { position: 'sticky', left: `${info.offset}px`, zIndex }
    : { position: 'sticky', right: `${info.offset}px`, zIndex };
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
  stickyAction,
  stickyActionWidth,
}: CrudTableShellProps<T>) {
  const stickyMap = useMemo(
    () => computeStickyLayout(columns, stickyAction, stickyActionWidth),
    [columns, stickyAction, stickyActionWidth],
  );

  const colSpan = columns.length + (showActionsColumn ? 1 : 0);

  return (
    <div className="overflow-x-auto w-full max-w-full min-w-0 [contain:inline-size] rounded-xl border border-gray-200 shadow-sm bg-white dark:border-gray-700 dark:bg-gray-800">
      <table className="w-full min-w-max text-right text-sm text-gray-700 dark:text-gray-300">
        <thead className="bg-gray-50 text-xs text-gray-700 dark:bg-gray-700 dark:text-gray-300">
          <tr>
            {columns.map((col) => {
              const info = stickyMap[String(col.key)];
              return (
                <th
                  key={String(col.key)}
                  className={`p-3 font-semibold whitespace-nowrap ${
                    info ? 'bg-inherit' : ''
                  }`}
                  style={{
                    ...(col.minWidth ? { minWidth: `${col.minWidth}px` } : {}),
                    ...stickyStyle(info, 10),
                  }}
                >
                  {col.label}
                </th>
              );
            })}
            {showActionsColumn && (
              <th
                className={`p-3 font-semibold text-center whitespace-nowrap ${
                  stickyAction ? 'bg-inherit' : ''
                }`}
                style={stickyStyle(stickyMap['__action__'], 10)}
              >
                {actionsLabel}
              </th>
            )}
          </tr>
          {showColumnFilters && (
            <tr className="bg-gray-50 dark:bg-gray-700">
              {columns.map((col) => {
                const info = stickyMap[String(col.key)];
                return (
                  <th
                    key={String(col.key)}
                    className={`px-2 py-1.5 ${info ? 'bg-inherit' : ''}`}
                    style={stickyStyle(info, 10)}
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
              {showActionsColumn && (
                <th
                  className={`px-2 py-1.5 ${stickyAction ? 'bg-inherit' : ''}`}
                  style={stickyStyle(stickyMap['__action__'], 10)}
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
                {renderRow(item)}
              </React.Fragment>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}