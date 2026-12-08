import { describe, it, expect } from 'vitest';
import { createFlatStore } from '../../store/createFlatStore';
import type { CrudApi } from '../../api/types';

interface Item { id: string; name: string }

const mockApi: CrudApi<Item, { name: string }, Item> = {
  getList: async () => ({ items: [{ id: '1', name: 'A' }], totalCount: 1 }),
  create: async (c) => ({ id: 'new', offlineQueued: false }),
  batchCreate: async () => ({ succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults: {}, itemErrors: {}, offlineQueued: false }),
  update: async () => true,
  batchUpdate: async () => ({ succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults: {}, itemErrors: {}, offlineQueued: false }),
  delete: async () => true,
  batchDelete: async () => ({ succeeded: true, status: 'AllSucceeded', successMessages: [], errors: [], itemResults: {}, itemErrors: {}, offlineQueued: false }),
};

describe('editingSlice + subscription', () => {
  it('modifiedIds با تغییر فیلد آپدیت می‌شود', async () => {
    const store = createFlatStore<Item, { name: string }, Item>({
      api: mockApi,
      columns: [{ key: 'name', label: 'Name' }],
      autoFetch: false,
    });

    await store.getState().fetchData();
    expect(store.getState().modifiedIds.size).toBe(0);

    store.getState().setField('1', 'name', 'B');
    await Promise.resolve();

    expect(store.getState().modifiedIds.has('1')).toBe(true);

    store.getState().setField('1', 'name', 'A');
    await Promise.resolve();

    expect(store.getState().modifiedIds.has('1')).toBe(false);
  });
});