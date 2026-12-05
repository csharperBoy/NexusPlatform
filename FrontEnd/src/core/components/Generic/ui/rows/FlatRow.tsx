import React from 'react';
import type { BaseEntity, SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import { CrudCell } from '../atoms/CrudCell';
import { StatusBadge } from '../atoms/StatusBadge';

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
  onFieldChange: (id: string, field: string, value: unknown) => void;
  onRowClick: (e: React.MouseEvent, id: string) => void;
  onEdit: (item: T) => void;
  onDelete: (item: T) => void;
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
  onFieldChange,
  onRowClick,
  onEdit,
  onDelete,
}: FlatRowProps<T>) {
  const rowBg = isNew
    ? 'bg-emerald-50/60'
    : isSelected
      ? 'bg-blue-100/70 font-medium'
      : isModified
        ? 'bg-amber-50/40'
        : 'hover:bg-gray-50/80';

  const statusVariant = isNew ? 'new' : isModified ? 'modified' : 'none';

  return (
    <tr
      className={`transition-colors cursor-pointer ${rowBg}`}
      onClick={(e) => onRowClick(e, item.id)}
    >
      {columns.map((col) => {
        const stickyStyle: React.CSSProperties = col.sticky === 'left'
          ? { position: 'sticky', left: 0, zIndex: 5 }
          : col.sticky === 'right'
            ? { position: 'sticky', right: 0, zIndex: 5 }
            : {};

        return (
          <td
            key={String(col.key)}
            className={`p-2 align-middle ${col.sticky ? 'bg-inherit' : ''}`}
            style={{
              ...(col.minWidth ? { minWidth: `${col.minWidth}px` } : {}),
              ...stickyStyle,
            }}
          >
            <CrudCell
              col={col}
              item={item}
              selectionLists={selectionLists}
              onFieldChange={onFieldChange}
            />
          </td>
        );
      })}

      {showStatusColumn && (
        <td className="p-2 text-center">
          <StatusBadge variant={statusVariant} />
        </td>
      )}

      {showActionsColumn && (
        <td
          className="p-2 text-center whitespace-nowrap bg-inherit"
          style={{ position: 'sticky', right: 0, zIndex: 5 }}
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