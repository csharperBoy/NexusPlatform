/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · relation-manager, view-mode, custom-form-renderers
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { useMemo, useState } from 'react';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';
import { SearchableMultiSelect } from '@/core/components/Selection/SearchableMultiSelect';

interface CrudRelationManagerModalProps<T extends BaseEntity> {
  open: boolean;
  parentItem: T;
  parentTitle: string;
  col: ColumnDef<T>;
  selectionLists: Record<string, SelectionListDto[]>;
  editable: boolean;
  onChange: (newIds: string[]) => void;
  onClose: () => void;
}

export function CrudRelationManagerModal<T extends BaseEntity>({
  open,
  parentItem,
  parentTitle,
  col,
  selectionLists,
  editable,
  onChange,
  onClose,
}: CrudRelationManagerModalProps<T>) {
  const cfg = col.relationConfig;
  const rawIds = useMemo<string[]>(() => {
    const raw = (parentItem as any)[String(col.key)];
    return Array.isArray(raw) ? raw.map(String) : [];
  }, [parentItem, col.key]);

  const displayField = cfg?.displayField;
  const displayData = useMemo<Array<{ id: string; title: string; [k: string]: any }>>(() => {
    if (!displayField) return [];
    return ((parentItem as any)[displayField] as any[]) ?? [];
  }, [parentItem, displayField]);

  const selectionList = cfg?.selectionKey
    ? selectionLists[cfg.selectionKey] ?? []
    : [];

  const [searchTerm, setSearchTerm] = useState('');

  const items = useMemo(() => {
    return rawIds.map((id) => {
      const fromDisplay = displayData.find((d) => String(d.id) === id);
      if (fromDisplay) return { ...fromDisplay, id, _staged: false };
      const fromSelection = selectionList.find((o) => o.value === id);
      if (fromSelection) {
        return {
          id,
          title: fromSelection.display || fromSelection.label,
          [cfg?.subtitleKey ?? 'code']: '',
          _staged: true,
        };
      }
      return { id, title: String(id), _staged: true };
    });
  }, [rawIds, displayData, selectionList, cfg?.subtitleKey]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    const keys = cfg?.managerColumns?.map((c) => c.key) ?? ['title'];
    return items.filter((it) =>
      keys.some((k) => String((it as any)[k] ?? '').toLowerCase().includes(q)),
    );
  }, [items, searchTerm, cfg?.managerColumns]);

  const managerColumns = cfg?.managerColumns ?? [{ key: 'title', label: 'عنوان' }];

  if (!open) return null;

  const handleSelectionChange = (newIds: string[]) => {
    onChange(newIds);
  };

  const handleRemove = (id: string) => {
    onChange(rawIds.filter((x) => x !== id));
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[85vh] rounded-xl bg-white shadow-xl dark:bg-gray-800 flex flex-col">
        <div className="mt-6 mb-3 mx-6 shrink-0">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {col.label} — «{parentTitle}»
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            {rawIds.length} مورد متصل
            {!editable && ' (فقط مشاهده)'}
          </p>
        </div>

        {editable && (
          <div className="mx-6 mb-3 shrink-0">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              انتخاب موارد
            </label>
            <SearchableMultiSelect
              options={selectionList}
              value={rawIds}
              onChange={handleSelectionChange}
              placeholder="جستجو و افزودن..."
            />
          </div>
        )}

        {editable && (
          <div className="mx-6 mb-3 shrink-0">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="جستجو در موارد متصل..."
              className="w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </div>
        )}

        <div className="flex-1 overflow-auto mx-6">
          {filteredItems.length === 0 ? (
            <div className="text-center py-8 text-sm text-gray-400">
              {items.length === 0 ? 'موردی متصل نیست.' : 'موردی با این جستجو یافت نشد.'}
            </div>
          ) : (
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300 sticky top-0">
                <tr>
                  {managerColumns.map((c) => (
                    <th key={c.key} className="p-2 font-semibold text-right">
                      {c.label}
                    </th>
                  ))}
                  {editable && <th className="p-2 w-12" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filteredItems.map((it) => (
                  <tr key={it.id} className="hover:bg-gray-50/80 dark:hover:bg-gray-700/30">
                    {managerColumns.map((c) => (
                      <td key={c.key} className="p-2 text-gray-800 dark:text-gray-200">
                        {String((it as any)[c.key] ?? '—')}
                      </td>
                    ))}
                    {editable && (
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemove(it.id)}
                          title="حذف"
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="px-6 py-3 mt-3 border-t border-gray-200 dark:border-gray-700 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
}