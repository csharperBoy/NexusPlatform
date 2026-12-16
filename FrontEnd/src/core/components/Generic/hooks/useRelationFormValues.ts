import { useEffect, useState } from 'react';
import type { BaseEntity } from '../api';
import type { ColumnDef } from '../domain/columns/types';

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
        const cfg = col.relationConfig!;
        const direction = cfg.direction ?? 'rights';
        try {
          const rights = direction === 'lefts'
            ? await cfg.associationApi.getLefts(formTarget.id)
            : await cfg.associationApi.getRights(formTarget.id);
          return { colKey: String(col.key), ids: rights.map((r) => r.value) };
        } catch {
          return { colKey: String(col.key), ids: [] };
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, string[]> = {};
      results.forEach((r) => { next[r.colKey] = r.ids; });
      setData(next);
    });

    return () => { cancelled = true; };
  }, [formMode, formTarget?.id, columns]);

  return data;
}