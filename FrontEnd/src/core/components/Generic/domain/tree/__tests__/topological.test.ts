import { describe, it, expect } from 'vitest';
import { sortByDependency } from '../topological';
import type { HierarchicalEntity } from '../../../api/entities';

interface Node extends HierarchicalEntity {
  title: string;
}

describe('sortByDependency', () => {
  it('والد قبل از فرزند در order قرار می‌گیرد', () => {
    const items: Node[] = [
      { id: 'c', parentId: 'b', title: 'C' },
      { id: 'b', parentId: 'a', title: 'B' },
      { id: 'a', parentId: null, title: 'A' },
    ];
    const { order } = sortByDependency(items, new Set(['c', 'b', 'a']));
    expect(order.indexOf('a')).toBeLessThan(order.indexOf('b'));
    expect(order.indexOf('b')).toBeLessThan(order.indexOf('c'));
  });

  it('layers درست ساخته می‌شود', () => {
    const items: Node[] = [
      { id: 'a', parentId: null, title: 'A' },
      { id: 'b', parentId: 'a', title: 'B' },
      { id: 'c', parentId: 'a', title: 'C' },
      { id: 'd', parentId: 'b', title: 'D' },
    ];
    const { layers } = sortByDependency(items, new Set(['a', 'b', 'c', 'd']));
    expect(layers).toEqual([['a'], ['b', 'c'], ['d']]);
  });

  it('حلقه را تشخیص می‌دهد و dump می‌کند', () => {
    const items: Node[] = [
      { id: 'a', parentId: 'b', title: 'A' },
      { id: 'b', parentId: 'a', title: 'B' },
    ];
    const { order } = sortByDependency(items, new Set(['a', 'b']));
    // هر دو باید در order باشند، ترتیب مهم نیست
    expect(order.sort()).toEqual(['a', 'b']);
  });

  it('گره ناموجود نادیده گرفته می‌شود', () => {
    const items: Node[] = [
      { id: 'a', parentId: null, title: 'A' },
    ];
    const { order } = sortByDependency(items, new Set(['a', 'ghost']));
    expect(order).toEqual(['a']);
  });
});