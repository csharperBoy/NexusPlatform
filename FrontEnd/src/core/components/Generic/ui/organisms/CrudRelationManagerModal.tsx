/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · relation-manager, association-api
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { useEffect, useMemo, useState } from 'react';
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
  onClose: () => void;
  /** بعد از sync موفق */
  onSynced?: () => void;
}

export function CrudRelationManagerModal<T extends BaseEntity>({
  open,
  parentItem,
  parentTitle,
  col,
  selectionLists,
  editable,
  onClose,
  onSynced,
}: CrudRelationManagerModalProps<T>) {
  const cfg = col.relationConfig!;
  const selectionList = selectionLists[cfg.selectionKey] ?? [];

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // current linked — از getRights
  const [linked, setLinked] = useState<SelectionListDto[]>([]);
  // pending — همان linked ولی قابل ویرایش (سینک با Save)
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // ─── بارگذاری اولیه ───
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    cfg.associationApi
      .getRights(parentItem.id)
      .then((list) => {
        setLinked(list);
        setPendingIds(list.map((l) => l.value));
      })
      .catch((e) => setError(e?.message ?? 'خطا در دریافت اطلاعات'))
      .finally(() => setLoading(false));
  }, [open, parentItem.id, cfg.associationApi]);

  // آیا تغییر کرده؟
  const hasChanges = useMemo(() => {
    const a = linked.map((l) => l.value).sort();
    const b = [...pendingIds].sort();
    if (a.length !== b.length) return true;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return true;
    return false;
  }, [linked, pendingIds]);

  // ─── ردیف‌های نمایش در جدول ───
  const items = useMemo(() => {
    return pendingIds.map((id) => {
      const fromLinked = linked.find((l) => l.value === id);
      if (fromLinked) {
        return { id, title: fromLinked.display || fromLinked.label, _staged: false };
      }
      const fromSelection = selectionList.find((o) => o.value === id);
      if (fromSelection) {
        return { id, title: fromSelection.display || fromSelection.label, _staged: true };
      }
      return { id, title: String(id), _staged: true };
    });
  }, [pendingIds, linked, selectionList]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => it.title.toLowerCase().includes(q));
  }, [items, searchTerm]);

  const handleRemove = (id: string) => {
    setPendingIds((prev) => prev.filter((x) => x !== id));
  };

    const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await cfg.associationApi.sync(
        parentItem.id,
        pendingIds.map((id) => ({ id, description: null })),
      );
      onSynced?.();
      onClose();
    } catch (e: any) {
      setError(e?.message ?? 'خطا در ذخیره');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}
    >
      <div className="w-full max-w-3xl max-h-[85vh] rounded-xl bg-white shadow-xl dark:bg-gray-800 flex flex-col">
        <div className="mt-6 mb-3 mx-6 shrink-0">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {col.label} — «{parentTitle}»
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            {pendingIds.length} مورد متصل
            {!editable && ' (فقط مشاهده)'}
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-gray-400">در حال بارگذاری...</div>
        ) : (
          <>
            {editable && (
              <div className="mx-6 mb-3 shrink-0">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  افزودن
                </label>
                <SearchableMultiSelect
                  options={selectionList}
                  value={pendingIds}
                  onChange={(ids) => setPendingIds(ids)}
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
                      <th className="p-2 font-semibold text-right">عنوان</th>
                      <th className="p-2 w-24 text-center">وضعیت</th>
                      {editable && <th className="p-2 w-12" />}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {filteredItems.map((it) => (
                      <tr key={it.id} className="hover:bg-gray-50/80 dark:hover:bg-gray-700/30">
                        <td className="p-2 text-gray-800 dark:text-gray-200">{it.title}</td>
                        <td className="p-2 text-center">
                          {it._staged ? (
                            <span className="inline-block text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                              جدید
                            </span>
                          ) : (
                            <span className="text-gray-300 text-xs">-</span>
                          )}
                        </td>
                        {editable && (
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemove(it.id)}
                              title="حذف"
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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
          </>
        )}

        {error && (
          <div className="mx-6 mt-3 p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs">
            {error}
          </div>
        )}

        <div className="px-6 py-3 mt-3 border-t border-gray-200 dark:border-gray-700 flex justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            {editable ? 'انصراف' : 'بستن'}
          </button>
          {editable && (
            <button
              type="button"
              onClick={handleSave}
              disabled={!hasChanges || saving}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                hasChanges && !saving
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500'
              }`}
            >
              {saving ? 'در حال ذخیره...' : 'ذخیره ارتباطات'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}