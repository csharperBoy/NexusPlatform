/**
 * FEATURES · detail-column, detail-cell
 * LAYER    · ui/atoms
 * ──────────────────────────────────────────────────────────── */
import React from 'react';
import type { BaseEntity } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';

interface DetailCellProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  item: T;
  onOpenManager: (col: ColumnDef<T>, item: T) => void;
}

export function DetailCell<T extends BaseEntity>({
  col,
  item,
  onOpenManager,
}: DetailCellProps<T>) {
  const cfg = col.detailConfig!;
  const preloaded = (item as any)[`${String(col.key)}__detailItems`] as
    | any[]
    | undefined;
  const items = preloaded ?? [];
  const limit = cfg.displayLimit ?? 3;
  const shown = items.slice(0, limit);
  const hidden = items.length - shown.length;

  if (items.length === 0) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenManager(col, item);
        }}
        className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-purple-600"
        title="مدیریت"
      >
        <span>—</span>
        <span className="opacity-60">⋯</span>
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {shown.map((v, idx) => (
        <span
          key={idx}
          className="inline-flex items-center px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded text-xs font-medium"
          title={cfg.summaryFormatter(v)}
        >
          {cfg.summaryFormatter(v)}
        </span>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenManager(col, item);
          }}
          className="text-xs text-blue-600 hover:text-blue-800 font-medium"
        >
          +{hidden}
        </button>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenManager(col, item);
        }}
        title="مدیریت"
        className="p-0.5 text-gray-400 hover:text-purple-600 rounded leading-none text-base"
      >
        ⋯
      </button>
    </div>
  );
}