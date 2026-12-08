/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · table-shell, sticky-headers, horizontal-sticky-columns,
 *            infinite-scroll, column-filter-row, empty-and-loading-states,
 *            sorting
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { BaseEntity } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import type { SortState } from '../../slices/types';
import { computeStickyLayout, stickyCellStyle, type StickyLayout } from '../sticky';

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
  showDragColumn?: boolean;
  showStatusColumn?: boolean;
  showActionsColumn: boolean;
  actionsLabel?: string;
  stickyAction?: 'left' | 'right';
  stickyActionWidth?: number;

  maxHeight?: number | string;
  onEndReached?: () => void;
  endReachedThreshold?: number;
  hasMore?: boolean;
  loadingMode?: 'replace' | 'append';

  // ─── Sorting ───
  sortState?: SortState;
  onSortClick?: (key: string) => void;
  sortEnabled?: boolean;
}

const DEFAULT_MAX_HEIGHT = 'calc(100vh - 220px)';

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
  maxHeight = DEFAULT_MAX_HEIGHT,
  onEndReached,
  endReachedThreshold = 200,
  hasMore,
  loadingMode = 'replace',
  sortState,
  onSortClick,
  sortEnabled = true,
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

  const isScrollable = maxHeight !== 'none';
  const scrollStyles = isScrollable
    ? { maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight }
    : {};

  // ─── اسکرول → onEndReached ───
  const scrollRef = useRef<HTMLDivElement>(null);
  const isLoadingRef = useRef(isLoading);
  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!onEndReached) return;
      if (isLoadingRef.current) return;
      if (hasMore === false) return;
      const el = e.currentTarget;
      const nearBottom =
        el.scrollTop + el.clientHeight >= el.scrollHeight - endReachedThreshold;
      if (nearBottom) onEndReached();
    },
    [onEndReached, endReachedThreshold, hasMore],
  );

  useEffect(() => {
    if (!onEndReached || !isScrollable || hasMore === false) return;
    if (isLoading) return;
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollHeight <= el.clientHeight + 5) onEndReached();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.length, isScrollable, hasMore]);

  const showInitialLoading = isLoading && rows.length === 0;
  const showEmptyState = !isLoading && rows.length === 0;
  const showAppendLoading = loadingMode === 'append' && isLoading && rows.length > 0;

  const thZIndex = (isHorizontallySticky: boolean) => (isHorizontallySticky ? 20 : 10);

  const renderTh = (
    key: string,
    label: string,
    horizontalInfo: ReturnType<typeof computeStickyLayout>[string] | undefined,
    extraStyle: React.CSSProperties = {},
    filterInput?: ReactNode,
    sortable = false,
  ) => {
    const horizontalStyle = horizontalInfo
      ? horizontalInfo.side === 'left'
        ? { left: `${horizontalInfo.offset}px` }
        : { right: `${horizontalInfo.offset}px` }
      : {};

    const isActiveSort = sortState?.key === key;
    const sortDirection = isActiveSort ? sortState?.direction : null;

    const labelContent =
      sortable && onSortClick ? (
        <button
          type="button"
          onClick={() => onSortClick(key)}
          className="flex items-center gap-1 select-none hover:text-blue-600 text-right"
        >
          <span className="whitespace-nowrap">{label}</span>
          <span className="text-xs opacity-60">
            {sortDirection === 'asc' ? '▲' : sortDirection === 'desc' ? '▼' : '⇅'}
          </span>
        </button>
      ) : (
        <span className="whitespace-nowrap">{label}</span>
      );

    return (
      <th
        key={key}
        className={`p-3 text-right font-semibold align-top ${HEADER_BG}`}
        style={{
          position: 'sticky',
          top: 0,
          zIndex: thZIndex(!!horizontalInfo),
          ...horizontalStyle,
          ...extraStyle,
        }}
      >
        <div className="flex flex-col gap-1">
          {labelContent}
          {showColumnFilters && filterInput}
        </div>
      </th>
    );
  };

  return (
    <div
      ref={scrollRef}
      onScroll={isScrollable ? handleScroll : undefined}
      style={scrollStyles}
      className="overflow-auto w-full max-w-full min-w-0 [contain:inline-size] rounded-xl border border-gray-200 shadow-sm bg-white dark:border-gray-700 dark:bg-gray-800"
    >
      <table className="w-full min-w-max text-right text-sm text-gray-700 dark:text-gray-300">
        <thead className="text-xs text-gray-700 dark:text-gray-300">
          <tr>
            {showDragColumn &&
              renderTh(
                '__drag__',
                'جابه‌جایی',
                undefined,
                { width: 40, minWidth: 40, textAlign: 'center' },
                showColumnFilters ? <div className="h-[26px]" /> : undefined,
              )}

            {columns.map((col) => {
              const info = stickyMap[String(col.key)];
              const filterInput = showColumnFilters ? (
                <input
                  type="text"
                  placeholder={`سرچ ${col.label}...`}
                  value={columnFilters[String(col.key)] ?? ''}
                  onChange={(e) =>
                    onColumnFilterChange(String(col.key), e.target.value)
                  }
                  className="w-full rounded border border-gray-300 p-1 text-xs font-normal outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                />
              ) : undefined;

              const isSortable = sortEnabled && !!onSortClick && col.sortable !== false;

              return renderTh(
                String(col.key),
                col.label,
                info,
                col.minWidth ? { minWidth: `${col.minWidth}px` } : {},
                filterInput,
                isSortable,
              );
            })}

            {showStatusColumn &&
              renderTh(
                '__status__',
                'وضعیت',
                undefined,
                { minWidth: statusWidth, textAlign: 'center' },
                showColumnFilters ? <div className="h-[26px]" /> : undefined,
              )}

            {showActionsColumn &&
              renderTh(
                '__action__',
                actionsLabel,
                stickyMap['__action__'],
                { minWidth: actionWidth, textAlign: 'center' },
                showColumnFilters ? <div className="h-[26px]" /> : undefined,
              )}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {showInitialLoading && (
            <tr>
              <td colSpan={colSpan} className="text-center py-12 text-gray-400">
                در حال بارگذاری...
              </td>
            </tr>
          )}

          {showEmptyState && (
            <tr>
              <td colSpan={colSpan} className="text-center py-12 text-gray-400">
                {emptyMessage}
              </td>
            </tr>
          )}

          {loadingMode === 'replace' && isLoading && rows.length > 0 ? (
            <tr>
              <td colSpan={colSpan} className="text-center py-12 text-gray-400">
                در حال بارگذاری...
              </td>
            </tr>
          ) : (
            rows.map((item) => (
              <React.Fragment key={getRowKey(item)}>
                {renderRow(item, stickyMap)}
              </React.Fragment>
            ))
          )}

          {showAppendLoading && (
            <tr>
              <td colSpan={colSpan} className="text-center py-4">
                <div className="inline-flex items-center gap-2 text-sm text-gray-500">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  در حال بارگذاری موارد بیشتر...
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}