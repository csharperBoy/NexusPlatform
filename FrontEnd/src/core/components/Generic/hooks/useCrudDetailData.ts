/**
 * FEATURES · detail-column, use-crud-detail-data
 * LAYER    · hooks
 * ──────────────────────────────────────────────────────────── */
import { useEffect, useMemo, useState } from 'react';
import type { BaseEntity } from '../api';
import type { ColumnDef } from '../domain/columns/types';

/**
 * برای هر detail column، داده‌های value را به‌صورت batch می‌گیرد
 * و در فیلد مجازی `${colKey}__detailItems` می‌گذارد.
 */
export function useCrudDetailData<T extends BaseEntity>(
  items: T[],
  columns: ColumnDef<T>[],
): {
  enrichedItems: T[];
  refresh: () => void;
} {
  const [cache, setCache] = useState<Record<string, Record<string, any[]>>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  const detailColumns = useMemo(
    () => columns.filter((c) => c.type === 'detail' && c.detailConfig?.batchFetcher),
    [columns],
  );

  useEffect(() => {
    if (items.length === 0 || detailColumns.length === 0) {
      setCache({});
      return;
    }

    const nonTempIds = items
      .filter((it) => !String(it.id).startsWith('temp-'))
      .map((it) => it.id);

    if (nonTempIds.length === 0) {
      setCache({});
      return;
    }

    let cancelled = false;

    Promise.all(
      detailColumns.map(async (col) => {
        try {
          const map = await col.detailConfig!.detailApi.getListBatch(nonTempIds);
          return { colKey: String(col.key), map };
        } catch (e) {
          console.error('[useCrudDetailData] failed for column:', col.key, e);
          return { colKey: String(col.key), map: {} };
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, Record<string, any[]>> = {};
      results.forEach((r) => { next[r.colKey] = r.map; });
      setCache(next);
    });

    return () => { cancelled = true; };
  }, [items, detailColumns, refreshTick]);

  const enrichedItems = useMemo(() => {
    const colKeys = Object.keys(cache);
    if (colKeys.length === 0) return items;

    return items.map((item) => {
      const enriched: any = { ...item };
      for (const colKey of colKeys) {
        const map = cache[colKey];
        if (item.id in map) {
          enriched[`${colKey}__detailItems`] = map[item.id] ?? [];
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