import React from 'react';
import type { BaseEntity, SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import { CrudCell } from '../atoms/CrudCell';
import { ReadonlyCell } from '../atoms/ReadonlyCell';
import { StatusBadge } from '../atoms/StatusBadge';
import { stickyCellStyle, type StickyLayout } from '../sticky';

export type CellEditMode = 'open' | 'locked';

export interface FlatRowProps<T extends BaseEntity> {
  item: T;
  columns: ColumnDef<T>[];
  selectionLists: Record<string, SelectionListDto[]>;
  isSelected: boolean;
  isModified: boolean;
  isNew: boolean;
  isEditingRow: boolean;
  cellEditMode: CellEditMode;
  showStatusColumn: boolean;
  showActionsColumn: boolean;
  enableEdit: boolean;
  enableDelete: boolean;
  stickyLayout: StickyLayout;
  actionWidth?: number;
  onFieldChange: (id: string, field: string, value: unknown) => void;
  onRowClick: (e: React.MouseEvent, id: string) => void;
  onOpenRowEdit: (id: string) => void;
  onCommitRowEdit: () => void;
  onCancelRowEdit: () => void;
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
  isEditingRow,
  cellEditMode,
  showStatusColumn,
  showActionsColumn,
  enableEdit,
  enableDelete,
  stickyLayout,
  actionWidth,
  onFieldChange,
  onRowClick,
  onOpenRowEdit,
  onCommitRowEdit,
  onCancelRowEdit,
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

  const stickyBg = isNew
    ? 'bg-emerald-50'
    : isSelected
      ? 'bg-blue-100'
      : isModified
        ? 'bg-amber-50'
        : 'bg-white group-hover:bg-gray-50';

  const statusVariant = isNew ? 'new' : isModified ? 'modified' : 'none';

  // آیا این ردیف الان editable است؟
  // - new row: همیشه (در حال ساخت)
  // - editingRowId === id: صریحاً باز شده
  // - cellEditMode === 'open': همیشه
  const isRowEditable = isNew || isEditingRow || cellEditMode === 'open';
  const useReadonlyCell = !isRowEditable;

  return (
    <tr
      className={`group transition-colors cursor-pointer ${rowBg}`}
      onClick={(e) => onRowClick(e, item.id)}
    >
      {columns.map((col) => {
        const info = stickyLayout[String(col.key)];
        return (
          <td
            key={String(col.key)}
            className={`p-2 align-middle ${info ? stickyBg : ''}`}
            style={{
              ...(col.minWidth ? { minWidth: `${col.minWidth}px` } : {}),
              ...stickyCellStyle(info, 5),
            }}
          >
            {useReadonlyCell && col.editable !== false ? (
              <ReadonlyCell col={col} item={item} selectionLists={selectionLists} />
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
        <td className="p-2 text-center" style={{ minWidth: 100 }}>
          <StatusBadge variant={statusVariant} />
        </td>
      )}

      {showActionsColumn && (
        <td
          className={`p-2 text-center whitespace-nowrap ${stickyLayout['__action__'] ? stickyBg : ''}`}
          style={{
            minWidth: actionWidth,
            ...stickyCellStyle(stickyLayout['__action__'], 5),
          }}
        >
          {isNew ? (
            // پیش‌نویس جدید: فقط × برای حذف
            <button
              type="button"
              title="حذف پیش‌نویس"
              onClick={(e) => {
                e.stopPropagation();
                onDiscardNew(item.id);
              }}
              className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg font-bold text-base leading-none"
            >
              ×
            </button>
          ) : isEditingRow ? (
            // در حال ویرایش: ✓ و ✕
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                title="تایید"
                onClick={(e) => {
                  e.stopPropagation();
                  onCommitRowEdit();
                }}
                className="p-1.5 text-emerald-600 hover:bg-emerald-100 rounded-lg"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
                </svg>
              </button>
              <button
                type="button"
                title="لغو"
                onClick={(e) => {
                  e.stopPropagation();
                  onCancelRowEdit();
                }}
                className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ) : (
            // حالت عادی: ✏️ و 🗑️
            <div className="inline-flex items-center gap-1">
              {enableEdit && (
                <button
                  type="button"
                  title="ویرایش"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenRowEdit(item.id);
                  }}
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
              {enableDelete && (
                <button
                  type="button"
                  title="حذف"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item);
                  }}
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
          )}
        </td>
      )}
    </tr>
  );
}

export const FlatRow = React.memo(FlatRowInner) as typeof FlatRowInner;