/**
 * FEATURES · relation-column, form-modal
 * LAYER    · hooks
 */
import { useEffect, useState } from 'react';
import type { BaseEntity } from '../api';
import type { ColumnDef } from '../domain/columns/types';

/**
 * برای فرم Edit/View: مقادیر اولیه‌ی ستون‌های relation را از `getRights` می‌گیرد.
 * چون DTO backend فیلد `categoryIds` ندارد، بدون این hook فرم خالی است.
 */
export function useRelationFormValues<T extends BaseEntity>(
  formMode: 'closed' | 'add' | 'edit' | 'view',
  formTarget: T | null,
  columns: ColumnDef<T>[],
): Record<string, string[]> | null {
  const [data, setData] = useState<Record<string, string[]> | null>(null);

  useEffect(() => {
    if (formMode !== 'edit' && formMode !== 'view') {
      setData(null);
      return;
    }
    if (!formTarget) return;

    const relationCols = columns.filter(
      (c) => c.type === 'relation' && c.relationConfig?.associationApi,
    );
    if (relationCols.length === 0) {
      setData(null);
      return;
    }

    let cancelled = false;
    Promise.all(
      relationCols.map(async (col) => {
        try {
          const rights = await col.relationConfig!.associationApi.getRights(formTarget.id);
          return { colKey: String(col.key), ids: rights.map((r) => r.value) };
        } catch {
          return { colKey: String(col.key), ids: [] };
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, string[]> = {};
      results.forEach((r) => {
        next[r.colKey] = r.ids;
      });
      setData(next);
    });

    return () => {
      cancelled = true;
    };
  }, [formMode, formTarget?.id, columns]);

  return data;
}