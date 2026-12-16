/**
 * FEATURES · relation-column, use-crud-relation-data
 * LAYER    · hooks
 */
import { useEffect, useMemo, useState } from 'react';
import type { BaseEntity, SelectionListDto } from '../api';
import type { ColumnDef } from '../domain/columns/types';

export function useCrudRelationData<T extends BaseEntity>(
  items: T[],
  columns: ColumnDef<T>[],
): {
  enrichedItems: T[];
  refresh: () => void;
} {
  const [cache, setCache] = useState<Record<string, Record<string, SelectionListDto[]>>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  const relationColumns = useMemo(
    () => columns.filter((c) => c.type === 'relation' && c.relationConfig?.associationApi),
    [columns],
  );

  useEffect(() => {
    if (items.length === 0 || relationColumns.length === 0) {
      setCache({});
      return;
    }

    // ─── skip temp IDs (هنوز در سرور نیستند) ───
    const nonTempIds = items
      .filter((it) => !String(it.id).startsWith('temp-'))
      .map((it) => it.id);

    if (nonTempIds.length === 0) {
      setCache({});
      return;
    }

    let cancelled = false;

    Promise.all(
      relationColumns.map(async (col) => {
        const api = col.relationConfig!.associationApi;
        try {
          const map = await api.getRightsBatch(nonTempIds);
          return { colKey: String(col.key), map };
        } catch (e) {
          console.error('[useCrudRelationData] failed for column:', col.key, e);
          return { colKey: String(col.key), map: {} };
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, Record<string, SelectionListDto[]>> = {};
      results.forEach((r) => {
        next[r.colKey] = r.map;
      });
      setCache(next);
    });

    return () => {
      cancelled = true;
    };
  }, [items, relationColumns, refreshTick]);

  const enrichedItems = useMemo(() => {
    const colKeys = Object.keys(cache);
    if (colKeys.length === 0) return items;

    return items.map((item) => {
      const enriched: any = { ...item };
      for (const colKey of colKeys) {
        const map = cache[colKey];
        // ─── فقط اگر داده در cache هست، set کن (برای temp items → undefined) ───
        if (item.id in map) {
          const rights = map[item.id] ?? [];
          enriched[`${colKey}__relationItems`] = rights.map((s) => ({
            id: s.value,
            title: s.display || s.label || s.value,
          }));
        }
      }
      return enriched;
    });
  }, [items, cache]);

  return {
    enrichedItems,
    refresh: () => setRefreshTick((t) => t + 1),
  };
}