import React from 'react';
import type { HierarchicalEntity, SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import type { FlattenedNode } from '../../domain/tree/flatten';
import { CrudCell } from '../atoms/CrudCell';
import { StatusBadge } from '../atoms/StatusBadge';
import { stickyCellStyle, type StickyLayout } from '../sticky';

export interface TreeRowProps<T extends HierarchicalEntity> {
  row: FlattenedNode<T>;
  columns: ColumnDef<T>[];
  selectionLists: Record<string, SelectionListDto[]>;
  showStatusColumn: boolean;
  showActionsColumn: boolean;
  enableEdit: boolean;
  enableDelete: boolean;
  enableDragDrop: boolean;
  enableInlineAddChild: boolean;
  stickyLayout: StickyLayout;
  actionWidth?: number;
  onFieldChange: (id: string, field: string, value: unknown) => void;
  onRowClick: (e: React.MouseEvent, id: string) => void;
  onEdit: (item: T) => void;
  onDelete: (item: T) => void;
  onToggleExpand: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onDiscardNew: (id: string) => void;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDragLeave: (id: string) => void;
  onDrop: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
}

function TreeRowInner<T extends HierarchicalEntity>({
  row,
  columns,
  selectionLists,
  showStatusColumn,
  showActionsColumn,
  enableEdit,
  enableDelete,
  enableDragDrop,
  enableInlineAddChild,
  stickyLayout,
  actionWidth,
  onFieldChange,
  onRowClick,
  onEdit,
  onDelete,
  onToggleExpand,
  onAddChild,
  onDiscardNew,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}: TreeRowProps<T>) {
  const {
    node,
    depth,
    hasChildren,
    isExpanded,
    isModified,
    isSelected,
    isDragging,
    isDragOver,
    isNew,
    canAddChild,
  } = row;

  const rowBg = isNew
    ? 'bg-emerald-50/60'
    : isSelected
      ? 'bg-blue-100/70 font-medium'
      : isDragging
        ? 'opacity-30 bg-gray-200'
        : isDragOver
          ? 'bg-blue-200 border-y-2 border-blue-600'
          : isModified
            ? 'bg-amber-50/40'
            : 'hover:bg-gray-50/80 cursor-pointer';

  const stickyBg = isNew
    ? 'bg-emerald-50'
    : isSelected
      ? 'bg-blue-100'
      : isDragOver
        ? 'bg-blue-200'
        : isModified
          ? 'bg-amber-50'
          : 'bg-white group-hover:bg-gray-50';

  const statusVariant = isNew ? 'new' : isModified ? 'modified' : 'none';

  return (
    <tr
      onClick={(e) => onRowClick(e, node.id)}
      onDragOver={(e) => enableDragDrop && onDragOver(e, node.id)}
      onDragLeave={() => enableDragDrop && onDragLeave(node.id)}
      onDrop={(e) => enableDragDrop && onDrop(e, node.id)}
      className={`group transition-colors ${rowBg}`}
    >
      {enableDragDrop && (
        <td className="py-2 px-2 text-center">
          <div
            draggable
            onDragStart={(e) => onDragStart(e, node.id)}
            onDragEnd={onDragEnd}
            className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-700 text-lg inline-block p-1 select-none"
            title="جابه‌جایی"
          >
            ☰
          </div>
        </td>
      )}

      {columns.map((col, idx) => {
        const info = stickyLayout[String(col.key)];
        return (
          <td
            key={String(col.key)}
            className={`py-2 px-4 align-middle ${info ? stickyBg : ''}`}
            style={{
              ...(col.minWidth ? { minWidth: `${col.minWidth}px` } : {}),
              ...stickyCellStyle(info, 5),
            }}
          >
            {idx === 0 ? (
              <div
                className="flex items-center gap-1"
                style={{ paddingRight: `${depth * 24}px` }}
              >
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleExpand(node.id);
                    }}
                    className="w-5 h-5 flex items-center justify-center rounded text-gray-500 hover:bg-gray-200 text-xs"
                    title={isExpanded ? 'جمع‌کردن' : 'گسترش'}
                  >
                    {isExpanded ? '▼' : '◀'}
                  </button>
                ) : (
                  <span className="w-5 text-center text-gray-300">•</span>
                )}

                {enableInlineAddChild && (
                  <button
                    type="button"
                    title={canAddChild ? 'افزودن فرزند' : 'حداکثر سطح مجاز پر شده است'}
                    disabled={!canAddChild}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (canAddChild) onAddChild(node.id);
                    }}
                    className={`w-5 h-5 flex items-center justify-center rounded font-bold text-sm leading-none transition-colors ${
                      canAddChild
                        ? 'text-emerald-600 hover:bg-emerald-100 cursor-pointer'
                        : 'text-gray-300 cursor-not-allowed'
                    }`}
                  >
                    ＋
                  </button>
                )}

                {isNew && (
                  <button
                    type="button"
                    title="حذف پیش‌نویس"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDiscardNew(node.id);
                    }}
                    className="w-5 h-5 flex items-center justify-center rounded text-red-600 hover:bg-red-100 font-bold text-sm leading-none"
                  >
                    ×
                  </button>
                )}

                <CrudCell
                  col={col}
                  item={node}
                  selectionLists={selectionLists}
                  onFieldChange={onFieldChange}
                />
              </div>
            ) : (
              <CrudCell
                col={col}
                item={node}
                selectionLists={selectionLists}
                onFieldChange={onFieldChange}
              />
            )}
          </td>
        );
      })}

      {showStatusColumn && (
        <td className="py-2 px-4 text-center" style={{ minWidth: 100 }}>
          <StatusBadge variant={statusVariant} />
        </td>
      )}

      {showActionsColumn && (
        <td
          className={`py-2 px-3 text-center whitespace-nowrap ${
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
                  onEdit(node);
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
                  onDelete(node);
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

export const TreeRow = React.memo(TreeRowInner) as typeof TreeRowInner;