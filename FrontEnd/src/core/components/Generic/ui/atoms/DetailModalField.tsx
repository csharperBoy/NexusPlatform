/**
 * FEATURES · detail-column, detail-form
 * LAYER    · ui/atoms
 * ──────────────────────────────────────────────────────────── */
import React from 'react';
import type { BaseEntity } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';

interface DetailModalFieldProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  items: any[];
  disabled: boolean;
  onOpenManager: () => void;
}

export function DetailModalField<T extends BaseEntity>({
  col,
  items,
  disabled,
  onOpenManager,
}: DetailModalFieldProps<T>) {
  const cfg = col.detailConfig!;
  const limit = cfg.displayLimit ?? 3;
  const shown = items.slice(0, limit);
  const hidden = items.length - shown.length;

  if (items.length === 0) {
    return (
      <button
        type="button"
        onClick={onOpenManager}
        disabled={disabled}
        className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-purple-600 disabled:opacity-60 disabled:cursor-not-allowed"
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
          onClick={onOpenManager}
          disabled={disabled}
          className="text-xs text-blue-600 hover:text-blue-800 font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          +{hidden}
        </button>
      )}
      <button
        type="button"
        onClick={onOpenManager}
        disabled={disabled}
        title="مدیریت"
        className="p-0.5 text-gray-400 hover:text-purple-600 rounded leading-none text-base disabled:opacity-60 disabled:cursor-not-allowed"
      >
        ⋯
      </button>
    </div>
  );
}