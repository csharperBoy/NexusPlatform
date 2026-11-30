import { describe, it, expect } from 'vitest';
import { flattenTree } from '../flatten';
import type { HierarchicalEntity } from '../../../api/entities';

interface Node extends HierarchicalEntity {
  title: string;
}

const items: Node[] = [
  { id: 'a', parentId: null, title: 'A' },
  { id: 'b', parentId: 'a', title: 'B' },
  { id: 'c', parentId: 'a', title: 'C' },
  { id: 'd', parentId: 'b', title: 'D' },
  { id: 'e', parentId: null, title: 'E' },
];

describe('flattenTree', () => {
  it('بدون expand، فقط ریشه‌ها را برمی‌گرداند', () => {
    const result = flattenTree(items, { expandedIds: new Set() });
    expect(result.map((r) => r.node.id)).toEqual(['a', 'e']);
  });

  it('با expand، فرزندان را نشان می‌دهد', () => {
    const result = flattenTree(items, { expandedIds: new Set(['a']) });
    expect(result.map((r) => r.node.id)).toEqual(['a', 'b', 'c', 'e']);
  });

  it('expand چند سطح', () => {
    const result = flattenTree(items, { expandedIds: new Set(['a', 'b']) });
    expect(result.map((r) => r.node.id)).toEqual(['a', 'b', 'd', 'c', 'e']);
  });

  it('با فیلتر، مسیر تا match را باز می‌کند', () => {
    const result = flattenTree(items, {
      expandedIds: new Set(),
      matchesFilter: (n) => n.title === 'D',
    });
    // a → b → d — مسیر خودکار باز می‌شود
    expect(result.map((r) => r.node.id)).toEqual(['a', 'b', 'd']);
    expect(result.find((r) => r.node.id === 'a')!.matchesSearch).toBe(false);
    expect(result.find((r) => r.node.id === 'd')!.matchesSearch).toBe(true);
  });

  it('depth به درستی محاسبه می‌شود', () => {
    const result = flattenTree(items, { expandedIds: new Set(['a', 'b']) });
    const byId = new Map(result.map((r) => [r.node.id, r.depth]));
    expect(byId.get('a')).toBe(0);
    expect(byId.get('b')).toBe(1);
    expect(byId.get('d')).toBe(2);
    expect(byId.get('e')).toBe(0);
  });

    it('sortChildren روی همه‌ی سطح‌ها اعمال می‌شود (نزولی)', () => {
    const result = flattenTree(items, {
      expandedIds: new Set(['a']),
      sortChildren: (a, b) => b.title.localeCompare(a.title), // نزولی
    });
    // ریشه‌ها نزولی: E, A → سپس فرزندان A نزولی: C, B
    expect(result.map((r) => r.node.id)).toEqual(['e', 'a', 'c', 'b']);
  });

  it('sortChildren صعودی', () => {
    const result = flattenTree(items, {
      expandedIds: new Set(['a']),
      sortChildren: (a, b) => a.title.localeCompare(b.title), // صعودی
    });
    // ریشه‌ها صعودی: A, E → سپس فرزندان A صعودی: B, C
    expect(result.map((r) => r.node.id)).toEqual(['a', 'b', 'c', 'e']);
  });

  it('اگر والد در لیست نباشد، به‌عنوان ریشه رفتار می‌شود', () => {
    const orphans: Node[] = [
      { id: 'x', parentId: 'missing', title: 'X' },
    ];
    const result = flattenTree(orphans, { expandedIds: new Set() });
    expect(result.map((r) => r.node.id)).toEqual(['x']);
  });
});