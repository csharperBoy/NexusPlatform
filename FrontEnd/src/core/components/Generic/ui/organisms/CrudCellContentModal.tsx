/**
 * FEATURES · column-double-click
 * LAYER    · ui/organisms
 */
import React from 'react';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';
import { ReadonlyCell } from '../atoms/ReadonlyCell';

interface CrudCellContentModalProps<T extends BaseEntity> {
  open: boolean;
  title: string;
  col: ColumnDef<T>;
  item: T;
  selectionLists: Record<string, SelectionListDto[]>;
  onClose: () => void;
}

export function CrudCellContentModal<T extends BaseEntity>({
  open,
  title,
  col,
  item,
  selectionLists,
  onClose,
}: CrudCellContentModalProps<T>) {
  if (!open) return null;

  const raw = (item as Record<string, unknown>)[String(col.key)];

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[80vh] rounded-xl bg-white shadow-xl dark:bg-gray-800 flex flex-col">
        <h3 className="mt-6 mb-4 mx-6 text-lg font-bold text-gray-900 dark:text-white shrink-0">
          {title}
        </h3>
        <div className="px-6 pb-6 overflow-y-auto min-h-0">
          {col.render ? (
            <div className="whitespace-pre-wrap break-words text-sm text-gray-900 dark:text-gray-100">
              {col.render(raw, item)}
            </div>
          ) : !col.type || col.type === 'text' ? (
            <div className="whitespace-pre-wrap break-words text-sm text-gray-900 dark:text-gray-100">
              {raw == null || raw === '' ? '—' : String(raw)}
            </div>
          ) : col.type === 'taginput' || col.type === 'multi-select' ? (
            <div className="whitespace-pre-wrap break-words text-sm text-gray-900 dark:text-gray-100">
              {(Array.isArray(raw) ? raw : [])
                .map((v) =>
                  typeof v === 'object' && v != null ? (v as any).title ?? (v as any).id : v,
                )
                .filter(Boolean)
                .join('، ') || '—'}
            </div>
          ) : (
            <ReadonlyCell col={col} item={item} selectionLists={selectionLists} />
          )}
        </div>
        <div className="px-6 pb-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
}