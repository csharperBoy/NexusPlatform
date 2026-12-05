import type { CSSProperties } from 'react';

export interface StickyInfo {
  side: 'left' | 'right';
  offset: number;
}

export type StickyLayout = Record<string, StickyInfo>;

interface StickyColumnInput {
  key: string | number | symbol;
  sticky?: 'left' | 'right';
  stickyWidth?: number;
}

export function computeStickyLayout<T extends StickyColumnInput>(
  columns: T[],
  stickyAction?: 'left' | 'right',
  stickyActionWidth?: number,
): StickyLayout {
  const isRtl =
    typeof document === 'undefined' ||
    document.documentElement.dir === 'rtl' ||
    document.documentElement.dir === '';

  const items = [
    ...columns.map((c) => ({
      key: String(c.key),
      sticky: c.sticky,
      width: c.stickyWidth ?? 120,
    })),
    ...(stickyAction
      ? [{ key: '__action__', sticky: stickyAction, width: stickyActionWidth ?? 100 }]
      : []),
  ];

  const byKey: StickyLayout = {};

  // ─── چپ ───
  let leftOffset = 0;
  const leftItems = isRtl ? [...items].reverse() : items;
  for (const item of leftItems) {
    if (item.sticky === 'left') {
      byKey[item.key] = { side: 'left', offset: leftOffset };
      leftOffset += item.width;
    }
  }

  // ─── راست ───
  let rightOffset = 0;
  const rightItems = isRtl ? items : [...items].reverse();
  for (const item of rightItems) {
    if (item.sticky === 'right') {
      byKey[item.key] = { side: 'right', offset: rightOffset };
      rightOffset += item.width;
    }
  }

  return byKey;
}

export function stickyCellStyle(
  info: StickyInfo | undefined,
  zIndex = 5,
): CSSProperties | undefined {
  if (!info) return undefined;
  return info.side === 'left'
    ? { position: 'sticky', left: `${info.offset}px`, zIndex }
    : { position: 'sticky', right: `${info.offset}px`, zIndex };
}