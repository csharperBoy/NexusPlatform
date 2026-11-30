import { describe, it, expect } from 'vitest';
import { normalizeValue } from '../normalize';
import type { ColumnDef } from '../types';

interface Foo { id: string; age: number | null; active: boolean; name: string }

describe('normalizeValue', () => {
  it('برای valueType=number، رشته‌ی عددی را تبدیل می‌کند', () => {
    const col: ColumnDef<Foo> = { key: 'age', label: 'Age', valueType: 'number' };
    expect(normalizeValue(col, '42')).toBe(42);
    expect(normalizeValue(col, '0')).toBe(0);
    expect(normalizeValue(col, 3.14)).toBe(3.14);
  });

  it('برای valueType=number، خالی/نامعتبر → null', () => {
    const col: ColumnDef<Foo> = { key: 'age', label: 'Age', valueType: 'number' };
    expect(normalizeValue(col, '')).toBeNull();
    expect(normalizeValue(col, null)).toBeNull();
    expect(normalizeValue(col, undefined)).toBeNull();
    expect(normalizeValue(col, 'null')).toBeNull();
    expect(normalizeValue(col, 'abc')).toBeNull();
  });

  it('برای valueType=boolean، با !! تبدیل می‌کند', () => {
    const col: ColumnDef<Foo> = { key: 'active', label: 'Active', valueType: 'boolean' };
    expect(normalizeValue(col, true)).toBe(true);
    expect(normalizeValue(col, false)).toBe(false);
    expect(normalizeValue(col, '')).toBe(false);
    expect(normalizeValue(col, 1)).toBe(true);
  });

  it('بدون valueType، مقدار بدون تغییر برمی‌گردد', () => {
    const col: ColumnDef<Foo> = { key: 'name', label: 'Name' };
    expect(normalizeValue(col, 'Ali')).toBe('Ali');
    expect(normalizeValue(col, '42')).toBe('42');
  });

  it('بدون ستون، مقدار بدون تغییر برمی‌گردد', () => {
    expect(normalizeValue(undefined, '42')).toBe('42');
  });
});