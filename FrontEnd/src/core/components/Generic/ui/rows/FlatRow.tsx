/**
 * FEATURES · table-row, row-lock, permissions, relation-column, detail-column,
 *            inline-mode, validation
 * LAYER    · ui/rows
 * ──────────────────────────────────────────────────────────── */
import React, { useMemo } from 'react';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ResourcePermissions } from '../../api/types';
import {
  type ColumnDef,
  type PermissionMode,
  canEditRow,
  canDeleteRow,
  canEditField,
  validateField,
} from '../../domain';
import { CrudCell } from '../atoms/CrudCell';
import { ReadonlyCell } from '../atoms/ReadonlyCell';
import { RelationInlineField } from '../atoms/RelationInlineField';
import { DetailCell } from '../atoms/DetailCell';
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
  permissionMode: PermissionMode;
  resourcePermissions: ResourcePermissions | null;
  showStatusColumn: boolean;
  showActionsColumn: boolean;
  enableEdit: boolean;
  enableDelete: boolean;
  stickyLayout: StickyLayout;
  actionWidth?: number;
  enableView?: boolean;
  rowDoubleClickAction?: 'edit' | 'view' | 'auto' | 'none';
  onFieldChange: (id: string, field: string, value: unknown) => void;
  onRowClick: (e: React.MouseEvent, id: string) => void;
  onEdit: (item: T) => void;
  onCommitRowEdit: () => void;
  onCancelRowEdit: () => void;
  onDelete: (item: T) => void;
  onDiscardNew: (id: string) => void;
  onView?: (item: T) => void;
  onCellDoubleClick?: (col: ColumnDef<T>, item: T) => void;
  onOpenRelationManager?: (col: ColumnDef<T>, item: T) => void;
  onOpenDetailManager?: (col: ColumnDef<T>, item: T) => void;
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
  permissionMode,
  resourcePermissions,
  showStatusColumn,
  showActionsColumn,
  enableEdit,
  enableDelete,
  stickyLayout,
  actionWidth,
  enableView,
  rowDoubleClickAction = 'none',
  onFieldChange,
  onRowClick,
  onEdit,
  onCommitRowEdit,
  onCancelRowEdit,
  onDelete,
  onDiscardNew,
  onView,
  onCellDoubleClick,
  onOpenRelationManager,
  onOpenDetailManager,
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
  const rowInEditMode = isNew || isEditingRow || cellEditMode === 'open';
  const canEditThisRow = isNew || canEditRow(item, permissionMode, resourcePermissions);
  const canDeleteThisRow = !isNew && canDeleteRow(item, permissionMode, resourcePermissions);

  // ─── validation errors برای cellهای قابل ویرایش ───
  const rowErrors = useMemo<Record<string, string>>(() => {
    const errs: Record<string, string> = {};
    if (!rowInEditMode) return errs;

    for (const col of columns) {
      if (col.type === 'detail') continue;
      if (col.editable === false) continue;

      const editable =
        isNew || canEditField(item, col, permissionMode, resourcePermissions);
      if (!editable) continue;

      const err = validateField(
        col,
        (item as Record<string, unknown>)[String(col.key)],
        item as Record<string, unknown>,
      );
      if (err) errs[String(col.key)] = err;
    }
    return errs;
  }, [columns, item, rowInEditMode, isNew, permissionMode, resourcePermissions]);

  const hasRowErrors = Object.keys(rowErrors).length > 0;

  return (
    <tr
      className={`group transition-colors cursor-pointer ${rowBg}`}
      onClick={(e) => onRowClick(e, item.id)}
      onDoubleClick={(e) => {
        const tag = (e.target as HTMLElement).tagName;
        if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'SELECT' || tag === 'TEXTAREA') return;

        if (rowDoubleClickAction === 'edit') {
          if (canEditThisRow && enableEdit) onEdit(item);
        } else if (rowDoubleClickAction === 'view') {
          if (enableView) onView?.(item);
        } else if (rowDoubleClickAction === 'auto') {
          if (canEditThisRow && enableEdit) onEdit(item);
          else if (enableView) onView?.(item);
        }
      }}
    >
      {columns.map((col) => {
        const info = stickyLayout[String(col.key)];
        const fieldEditable =
          isNew ||
          (rowInEditMode && canEditField(item, col, permissionMode, resourcePermissions));

        const isDetail = col.type === 'detail';
        const isRelation = col.type === 'relation';
        const relationMode = col.relationConfig?.mode ?? 'modal';

        return (
          <td
            key={String(col.key)}
            className={`p-2 align-middle ${info ? stickyBg : ''}`}
            style={{
              ...(col.minWidth ? { minWidth: `${col.minWidth}px` } : {}),
              ...stickyCellStyle(info, 5),
            }}
            onDoubleClick={
              col.cellDoubleClickModal
                ? (e) => {
                    e.stopPropagation();
                    onCellDoubleClick?.(col, item);
                  }
                : undefined
            }
          >
            {isDetail ? (
              <DetailCell
                col={col}
                item={item}
                onOpenManager={(c, it) => onOpenDetailManager?.(c, it)}
              />
            ) : isRelation && relationMode === 'inline' ? (
              <RelationInlineField
                col={col}
                item={item}
                selectionLists={selectionLists}
                disabled={!fieldEditable}
                onFieldChange={onFieldChange}
              />
            ) : isRelation && relationMode === 'modal' ? (
              <ReadonlyCell
                col={col}
                item={item}
                selectionLists={selectionLists}
                onOpenRelationManager={onOpenRelationManager}
              />
            ) : fieldEditable ? (
              <CrudCell
                col={col}
                item={item}
                selectionLists={selectionLists}
                onFieldChange={onFieldChange}
                error={rowErrors[String(col.key)]}
              />
            ) : (
              <ReadonlyCell
                col={col}
                item={item}
                selectionLists={selectionLists}
                onOpenRelationManager={onOpenRelationManager}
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
          className={`p-2 text-center whitespace-nowrap ${
            stickyLayout['__action__'] ? stickyBg : ''
          }`}
          style={{
            minWidth: actionWidth,
            ...stickyCellStyle(stickyLayout['__action__'], 5),
          }}
        >
          {isNew ? (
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
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                title={hasRowErrors ? 'برخی فیلدها خطا دارند' : 'تایید'}
                disabled={hasRowErrors}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!hasRowErrors) onCommitRowEdit();
                }}
                className={`p-1.5 rounded-lg ${
                  hasRowErrors
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-emerald-600 hover:bg-emerald-100'
                }`}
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
            <div className="inline-flex items-center gap-1">
              {enableView && onView && (
                <button
                  type="button"
                  title="مشاهده"
                  onClick={(e) => {
                    e.stopPropagation();
                    onView(item);
                  }}
                  className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </button>
              )}
              {enableEdit && cellEditMode === 'locked' && (
                <button
                  type="button"
                  title={canEditThisRow ? 'ویرایش' : 'دسترسی ویرایش ندارید'}
                  disabled={!canEditThisRow}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (canEditThisRow) onEdit(item);
                  }}
                  className={`p-1.5 rounded-lg ${
                    canEditThisRow
                      ? 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'
                      : 'text-gray-300 cursor-not-allowed'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
              )}
              {enableDelete && (
                <button
                  type="button"
                  title={canDeleteThisRow ? 'حذف' : 'دسترسی حذف ندارید'}
                  disabled={!canDeleteThisRow}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (canDeleteThisRow) onDelete(item);
                  }}
                  className={`p-1.5 rounded-lg ${
                    canDeleteThisRow
                      ? 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                      : 'text-gray-300 cursor-not-allowed'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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