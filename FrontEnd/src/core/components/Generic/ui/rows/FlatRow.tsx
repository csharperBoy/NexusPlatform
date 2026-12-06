import React from 'react';
import type { BaseEntity, SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import { CrudCell } from '../atoms/CrudCell';
import { StatusBadge } from '../atoms/StatusBadge';
import { stickyCellStyle, type StickyLayout } from '../sticky';

export interface FlatRowProps<T extends BaseEntity> {
  item: T;
  columns: ColumnDef<T>[];
  selectionLists: Record<string, SelectionListDto[]>;
  isSelected: boolean;
  isModified: boolean;
  isNew: boolean;
  showStatusColumn: boolean;
  showActionsColumn: boolean;
  enableEdit: boolean;
  enableDelete: boolean;
  stickyLayout: StickyLayout;
  /** عرض ثابت ستون action (برای هم‌عرضی با header) */
  actionWidth?: number;
  onFieldChange: (id: string, field: string, value: unknown) => void;
  onRowClick: (e: React.MouseEvent, id: string) => void;
  onEdit: (item: T) => void;
  onDelete: (item: T) => void;
  
  onDiscardNew: (id: string) => void;
}

function FlatRowInner<T extends BaseEntity>({
  item,
  columns,
  selectionLists,
  isSelected,
  isModified,
  isNew,
  showStatusColumn,
  showActionsColumn,
  enableEdit,
  enableDelete,
  stickyLayout,
    actionWidth,
  onFieldChange,
  onRowClick,
  onEdit,
  onDelete,
  onDiscardNew,
}: FlatRowProps<T>) {
  const rowBg = isNew
    ? 'bg-emerald-50/60'
    : isSelected
      ? 'bg-blue-100/70 font-medium'
      : isModified
        ? 'bg-amber-50/40'
        : 'hover:bg-gray-50/80';

  // ─── پس‌زمینه‌ی سالید برای سلول‌های sticky ───
  const stickyBg = isNew
    ? 'bg-emerald-50'
    : isSelected
      ? 'bg-blue-100'
      : isModified
        ? 'bg-amber-50'
        : 'bg-white group-hover:bg-gray-50';

  const statusVariant = isNew ? 'new' : isModified ? 'modified' : 'none';

  return (
    <tr
      className={`group transition-colors cursor-pointer ${rowBg}`}
      onClick={(e) => onRowClick(e, item.id)}
    >
            {columns.map((col, idx) => {
        const info = stickyLayout[String(col.key)];
        const showDiscard = idx === 0 && isNew;
        return (
          <td
            key={String(col.key)}
            className={`p-2 align-middle ${info ? stickyBg : ''}`}
            style={{
              ...(col.minWidth ? { minWidth: `${col.minWidth}px` } : {}),
              ...stickyCellStyle(info, 5),
            }}
          >
            {showDiscard ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="حذف پیش‌نویس"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDiscardNew(item.id);
                  }}
                  className="w-5 h-5 flex items-center justify-center rounded text-red-600 hover:bg-red-100 font-bold text-sm leading-none shrink-0"
                >
                  ×
                </button>
                <div className="flex-1 min-w-0">
                  <CrudCell
                    col={col}
                    item={item}
                    selectionLists={selectionLists}
                    onFieldChange={onFieldChange}
                  />
                </div>
              </div>
            ) : (
              <CrudCell
                col={col}
                item={item}
                selectionLists={selectionLists}
                onFieldChange={onFieldChange}
              />
            )}
          </td>
        );
      })}

      {showStatusColumn && (
        <td
          className="p-2 text-center"
          style={{ minWidth: 100 }}
        >
          <StatusBadge variant={statusVariant} />
        </td>
      )}

      {showActionsColumn && (
      <td
        className={`p-2 text-center whitespace-nowrap ${
          stickyLayout['__action__'] ? stickyBg : ''
        }`}
        style={{
          minWidth: actionWidth,
          ...stickyCellStyle(stickyLayout['__action__'], 5),
        }}
      >
          <div className="inline-flex items-center gap-1">
            {enableEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(item);
                }}
                title="ویرایش"
                className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </button>
            )}
            {enableDelete && !isNew && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item);
                }}
                title="حذف"
                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            )}
          </div>
        </td>
      )}
    </tr>
  );
}

export const FlatRow = React.memo(FlatRowInner) as typeof FlatRowInner;