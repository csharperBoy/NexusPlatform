/**
 * FEATURES · excel-import, excel-export, excel-template
 * LAYER    · slices */
import type { StateCreator } from 'zustand';
import type { BaseEntity, HierarchicalEntity } from '../api/entities';
import type { ExcelSlice } from './types';
import type { CrudBaseState } from './storeType';
import {
  parseExcelFile,
  applyFlatRows,
  resolveTreeParents,
  exportToXlsx,
  downloadTemplate,  
  enrichItemsForExport, 
  findColumnKeyInRow,
} from '../domain/excel';

export const createExcelSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  ExcelSlice<TDto>
> => (set, get) => ({
  isImporting: false,
  isExporting: false,
  excelError: null,
  excelSuccessMessage: null,

  importFromExcel: async (file: File) => {
    const state = get();
    set({ isImporting: true, excelError: null, excelSuccessMessage: null });

    try {
      const rows = await parseExcelFile(file);
      if (rows.length === 0) {
        set({ isImporting: false, excelError: 'فایل خالی است.' });
        return;
      }

      const matchKey = state.excelMatchKey ?? 'id';
      const isTree = state.permissionMode !== undefined && 'maxDepth' in state;

      // ─── Pass 0: prepare ───
      const matchCol =
        state.columns.find((c) => String(c.key) === matchKey) ??
        ({ key: matchKey, label: matchKey, excelHeaders: [] } as any);
      const parentHeaderLower = (state.excelParentHeader ?? '').trim().toLowerCase();

      const prepared: import('../domain/excel').PreparedRow[] = [];
      for (const row of rows) {
        const mkKey = findColumnKeyInRow(row, matchCol);
        if (!mkKey) continue;
        const matchVal = String(row[mkKey] ?? '').trim();
        if (!matchVal) continue;

        let parentMatchVal: string | null = null;
        if (parentHeaderLower) {
          const pKey = Object.keys(row).find(
            (k) => k.trim().toLowerCase() === parentHeaderLower,
          );
          if (pKey) {
            const pv = row[pKey];
            if (pv != null && String(pv).trim() !== '') parentMatchVal = String(pv).trim();
          }
        }
        prepared.push({ row, matchVal, parentMatchVal });
      }

      // ─── Pass 1: applyFlat ───
      const flat = await applyFlatRows<TDto>(
        rows,
        state.items,
        state.columns,
        state.selectionLists,
        matchKey,
        state.getCreateDefaults,
      );

      // ─── Pass 2: tree parent resolution ───
      let extras = '';
      if (isTree && state.excelParentHeader) {
        const idxByMatch = new Map<string, number>();
        flat.items.forEach((it, idx) => {
          const v = (it as any)[matchKey];
          if (v != null && String(v).trim() !== '') idxByMatch.set(String(v).trim(), idx);
        });

        const changedIds = new Set(flat.updatedIds);
        const tree = resolveTreeParents(
          prepared,
          flat.items as unknown as HierarchicalEntity[],
          idxByMatch,
          flat.addedIds,
          changedIds,
          (state as any).maxDepth,
        );

        const parts = [
          tree.parentResolved > 0 && `${tree.parentResolved} ارتباط فرزندی`,
          tree.parentPromotedToRoot > 0 && `${tree.parentPromotedToRoot} به ریشه منتقل شد`,
          tree.parentUnresolved > 0 && `${tree.parentUnresolved} والد نامشخص (ریشه شدند)`,
          tree.parentSelfRef > 0 && `${tree.parentSelfRef} خودارجاعی (نادیده)`,
          tree.parentCycles > 0 && `${tree.parentCycles} چرخه (ریشه شدند)`,
          tree.parentMaxDepth > 0 && `${tree.parentMaxDepth} عبور از maxDepth (ریشه شدند)`,
        ].filter(Boolean);
        if (parts.length > 0) extras = ' — ' + parts.join('، ');
      }

      // ─── Commit ───
      set((s) => {
        const nextNew = new Set(s.newItemIds);
        flat.addedIds.forEach((id) => nextNew.add(id));
        return {
          items: flat.items,
          newItemIds: nextNew,
          isImporting: false,
          excelSuccessMessage:
            `${flat.addedIds.length} رکورد جدید و ${flat.updatedIds.length} رکورد به‌روزرسانی از اکسل` +
            (flat.skipped > 0 ? ` (${flat.skipped} ردیف نادیده)` : '') +
            extras +
            ' — ذخیره نشده (روی «ذخیره تغییرات» بزنید)',
        };
      });

      setTimeout(() => {
        if (get().excelSuccessMessage) set({ excelSuccessMessage: null });
      }, 8000);
    } catch (err: any) {
      set({
        isImporting: false,
        excelError: 'خطا در پردازش اکسل: ' + (err?.message ?? ''),
      });
    }
  },

  exportToExcel: async (items: TDto[], filenameOverride?: string) => {
    const state = get();
    set({ isExporting: true, excelError: null, excelSuccessMessage: null });
    try {
      // ─── enrich items با داده relation ───
      const enriched = await enrichItemsForExport(items, state.columns);

      const filename =
        filenameOverride ??
        state.excelExportFilename ??
        `${state.columns[0]?.label ?? 'export'}-${new Date().toISOString().slice(0, 10)}.xlsx`;

      exportToXlsx(enriched, state.columns, state.selectionLists, filename, {
        parentHeader: state.excelParentHeader,
        matchKey: state.excelMatchKey,
      });

      set({ isExporting: false });
    } catch (err: any) {
      set({
        isExporting: false,
        excelError: 'خطا در خروجی اکسل: ' + (err?.message ?? ''),
      });
    }
  },

  downloadExcelTemplate: (filenameOverride?: string) => {
    const state = get();
    try {
      const filename =
        filenameOverride ??
        `template-${state.columns[0]?.label ?? 'data'}.xlsx`;
      downloadTemplate(state.columns, filename, state.excelParentHeader);
    } catch (err: any) {
      set({ excelError: 'خطا در تولید قالب: ' + (err?.message ?? '') });
    }
  },

  clearExcelMessages: () => set({ excelError: null, excelSuccessMessage: null }),
});