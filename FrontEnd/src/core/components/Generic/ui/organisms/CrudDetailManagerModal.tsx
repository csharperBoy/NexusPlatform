/**
 * FEATURES · detail-column, detail-manager, form-modal, delete-confirmation,
 *            staged-mode
 * LAYER    · ui/organisms
 * ──────────────────────────────────────────────────────────── */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';
import { scopeMasterDetailApi } from '../../api';
import { CrudFormModal } from './CrudFormModal';
import { CrudDeleteModal } from './CrudDeleteModal';

interface CrudDetailManagerModalProps<T extends BaseEntity> {
  open: boolean;
  /** null/undefined در add mode (staged) */
  parentId: string | null;
  parentTitle: string;
  col: ColumnDef<T>;
  selectionLists: Record<string, SelectionListDto[]>;
  editable?: boolean;
  onClose: () => void;
  onChanged?: () => void;

  // ─── Staged mode (add mode form) ───
  isStaged?: boolean;
  initialItems?: any[];
  onApply?: (items: any[]) => void;
}

interface FormState {
  mode: 'add' | 'edit';
  target: any | null;
}

export function CrudDetailManagerModal<T extends BaseEntity>({
  open,
  parentId,
  parentTitle,
  col,
  selectionLists,
  editable = true,
  onClose,
  onChanged,
  isStaged = false,
  initialItems,
  onApply,
}: CrudDetailManagerModalProps<T>) {
  const cfg = col.detailConfig!;
  const api = useMemo(
    () => scopeMasterDetailApi(cfg.detailApi, parentId ?? ''),
    [cfg.detailApi, parentId],
  );

  const [values, setValues] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formState, setFormState] = useState<FormState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');

  const wasOpenRef = useRef(false);

  const fetchValues = async () => {
    if (isStaged) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getList({ pagination: { pageIndex: 0, pageSize: 100 } });
      setValues(res.items ?? []);
    } catch (e: any) {
      setError(e?.message ?? 'خطا در دریافت اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    if (isStaged) {
      setValues(initialItems ? [...initialItems] : []);
      return;
    }
    fetchValues();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const managerColumns = cfg.managerColumns ?? [{ key: 'title', label: 'عنوان' }];

  const filteredValues = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return values;
    return values.filter((v) =>
      managerColumns.some((c) =>
        String(v[c.key] ?? '').toLowerCase().includes(q),
      ),
    );
  }, [values, searchTerm, managerColumns]);

  const handleOpenAdd = () => {
    setFormError(null);
    setFormState({ mode: 'add', target: null });
  };

  const handleOpenEdit = (v: any) => {
    setFormError(null);
    setFormState({ mode: 'edit', target: v });
  };

  const handleFormSubmit = async (data: Record<string, unknown>) => {
    if (!formState) return;
    setIsSaving(true);
    setFormError(null);

    // ─── staged: local only ───
    if (isStaged) {
      if (formState.mode === 'add') {
        const defaults = cfg.getCreateDefaults?.() ?? {};
        const draft = {
          ...defaults,
          ...data,
          id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        };
        setValues((prev) => [...prev, draft]);
      } else {
        setValues((prev) =>
          prev.map((v) =>
            v.id === formState.target.id ? { ...v, ...data } : v,
          ),
        );
      }
      setFormState(null);
      setIsSaving(false);
      return;
    }

    // ─── immediate: server ───
    try {
      if (formState.mode === 'add') {
        const defaults = cfg.getCreateDefaults?.() ?? {};
        const draft = { ...defaults, ...data } as any;
        const cmd = cfg.mapToCreate ? cfg.mapToCreate(draft) : draft;
        await api.create(cmd);
      } else {
        const target = formState.target;
        const merged = { ...target, ...data } as any;
        const cmd = cfg.mapToUpdate ? cfg.mapToUpdate(merged) : merged;
        await api.update(String(target.id), cmd);
      }
      await fetchValues();
      setFormState(null);
      onChanged?.();
    } catch (e: any) {
      setFormError(e?.message ?? 'خطا در ذخیره');
    } finally {
      setIsSaving(false);
    }
  };

  const handleFormClose = () => {
    if (isSaving) return;
    setFormState(null);
    setFormError(null);
  };

  const handleOpenDelete = (v: any) => {
    setDeleteError(null);
    setDeleteTarget(v);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);

    if (isStaged) {
      setValues((prev) => prev.filter((v) => v.id !== deleteTarget.id));
      setDeleteTarget(null);
      setIsDeleting(false);
      return;
    }

    try {
      await api.delete(String(deleteTarget.id));
      await fetchValues();
      setDeleteTarget(null);
      onChanged?.();
    } catch (e: any) {
      setDeleteError(e?.message ?? 'خطا در حذف');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCloseDelete = () => {
    if (isDeleting) return;
    setDeleteTarget(null);
    setDeleteError(null);
  };

  const handleClose = () => {
    if (isSaving || isDeleting) return;
    if (isStaged) {
      onApply?.(values);
    }
    onClose();
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget && !isSaving && !isDeleting) handleClose();
        }}
      >
        <div className="w-full max-w-4xl max-h-[85vh] rounded-xl bg-white shadow-xl dark:bg-gray-800 flex flex-col">
          <div className="mt-6 mb-3 mx-6 shrink-0 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {col.label} — «{parentTitle}»
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {values.length} مورد
                {isStaged && ' (ذخیره‌نشده)'}
                {!editable && ' (فقط مشاهده)'}
              </p>
            </div>
            {editable && (
              <button
                type="button"
                onClick={handleOpenAdd}
                disabled={loading || isSaving || isDeleting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <span className="text-base leading-none">＋</span>
                <span>افزودن</span>
              </button>
            )}
          </div>

          <div className="mx-6 mb-3 shrink-0">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="جستجو..."
              className="w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-gray-400">
              در حال بارگذاری...
            </div>
          ) : error ? (
            <div className="mx-6 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          ) : (
            <div className="flex-1 overflow-auto mx-6">
              {filteredValues.length === 0 ? (
                <div className="text-center py-8 text-sm text-gray-400">
                  {values.length === 0
                    ? 'موردی ثبت نشده.'
                    : 'موردی با این جستجو یافت نشد.'}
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
                      {isStaged && (
                        <th className="p-2 w-20 text-center">وضعیت</th>
                      )}
                      {editable && <th className="p-2 w-20 text-center">عملیات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {filteredValues.map((v) => {
                      const isTemp = String(v.id ?? '').startsWith('temp-');
                      return (
                        <tr
                          key={String(v.id)}
                          className="hover:bg-gray-50/80 dark:hover:bg-gray-700/30"
                        >
                          {managerColumns.map((c) => (
                            <td
                              key={c.key}
                              className="p-2 text-gray-800 dark:text-gray-200"
                            >
                              {String(v[c.key] ?? '—')}
                            </td>
                          ))}
                          {isStaged && (
                            <td className="p-2 text-center">
                              {isTemp ? (
                                <span className="inline-block text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                                  جدید
                                </span>
                              ) : (
                                <span className="text-gray-300 text-xs">-</span>
                              )}
                            </td>
                          )}
                          {editable && (
                            <td className="p-2 text-center">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(v)}
                                  title="ویرایش"
                                  className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                                >
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={1.8}
                                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                    />
                                  </svg>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDelete(v)}
                                  title="حذف"
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                >
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={1.8}
                                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                    />
                                  </svg>
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          <div className="px-6 py-3 mt-3 border-t border-gray-200 dark:border-gray-700 flex justify-end shrink-0">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSaving || isDeleting}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              {isStaged ? 'تأیید' : 'بستن'}
            </button>
          </div>
        </div>
      </div>

      {formState && (
        <CrudFormModal
          open
          mode={formState.mode === 'add' ? 'add' : 'edit'}
          columns={cfg.columns}
          selectionLists={selectionLists}
          initialValues={
            formState.mode === 'edit' && formState.target
              ? (formState.target as Record<string, unknown>)
              : cfg.getCreateDefaults?.()
          }
          isSaving={isSaving}
          error={formError}
          onSubmit={handleFormSubmit}
          onClose={handleFormClose}
          zIndex={120}
        />
      )}

      {deleteTarget && (
        <CrudDeleteModal
          open
          title={String(
            deleteTarget.title ??
              deleteTarget.name ??
              deleteTarget.id ??
              '',
          )}
          isDeleting={isDeleting}
          error={deleteError}
          onCancel={handleCloseDelete}
          onConfirm={handleConfirmDelete}
        />
      )}
    </>
  );
}