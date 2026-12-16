/**
 * FEATURES · relation-column, modal-mode
 * LAYER    · ui/atoms
 */
import React from 'react';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';

interface RelationModalFieldProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  value: string[];
  selectionLists: Record<string, SelectionListDto[]>;
  disabled: boolean;
  onOpenManager: () => void;
}

export function RelationModalField<T extends BaseEntity>({
  col,
  value,
  selectionLists,
  disabled,
  onOpenManager,
}: RelationModalFieldProps<T>) {
  const cfg = col.relationConfig!;
  const options = selectionLists[cfg.selectionKey] ?? [];
  const limit = cfg.displayLimit ?? 3;

  const items = value.map((id) => {
    const opt = options.find((o) => o.value === id);
    return { id, title: opt?.display || opt?.label || String(id) };
  });

  const shown = items.slice(0, limit);
  const hidden = items.length - shown.length;

  if (items.length === 0) {
    return (
      <button
        type="button"
        onClick={onOpenManager}
        disabled={disabled}
        className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-blue-600 disabled:opacity-60 disabled:cursor-not-allowed"
        title="مدیریت"
      >
        <span>—</span>
        <span className="opacity-60">⋯</span>
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {shown.map((it) => (
        <span
          key={it.id}
          className="inline-flex items-center px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-xs font-medium"
          title={it.title}
        >
          {it.title}
        </span>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={onOpenManager}
          disabled={disabled}
          className="text-xs text-blue-600 hover:text-blue-800 font-medium disabled:opacity-60"
        >
          +{hidden}
        </button>
      )}
      <button
        type="button"
        onClick={onOpenManager}
        disabled={disabled}
        title="مدیریت"
        className="p-0.5 text-gray-400 hover:text-blue-600 rounded leading-none text-base disabled:opacity-60 disabled:cursor-not-allowed"
      >
        ⋯
      </button>
    </div>
  );
}