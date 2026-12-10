/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · master-detail, scoped-crud-api
 * LAYER    · templates
 * ────────────────────────────────────────────────────────────
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BaseEntity } from '../api/entities';
import type { ColumnDef } from '../domain/columns/types';
import type { FlatStoreConfig, FlatStoreInstance } from '../store/createFlatStore';
import { createFlatStore } from '../store';
import { GenericCrudPage, type GenericCrudPageFeatures } from './GenericCrudPage';

export interface MasterDetailPaneConfig<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
> {
  title: string;
  columns: ColumnDef<TDto>[];
  storeConfig: Omit<FlatStoreConfig<TDto, TCreateCmd, TUpdateCmd, TSearchReq>, 'columns'>;
  pageFeatures?: GenericCrudPageFeatures<TDto>;
}

interface GenericMasterDetailPageProps<
  TMaster extends BaseEntity,
  TMasterCreate,
  TMasterUpdate,
  TDetail extends BaseEntity,
  TDetailCreate,
  TDetailUpdate,
  TMasterSearch = unknown,
  TDetailSearch = unknown,
> {
  master: MasterDetailPaneConfig<TMaster, TMasterCreate, TMasterUpdate, TMasterSearch>;
  /**
   * config فرزند را بر اساس masterId فعلی بساز.
   * وقتی masterId null است، می‌توانی یک config با api خالی برگردانی (یا از getScope با null استفاده کنی).
   */
  detail: (
    masterId: string | null,
  ) => MasterDetailPaneConfig<TDetail, TDetailCreate, TDetailUpdate, TDetailSearch>;
  /** نسبت عرض پنل‌ها. پیش‌فرض: ['1fr', '1fr'] */
  columnTemplate?: [string, string];
  /** اگر true، پنل master نمایش داده نمی‌شود (برای relation manager) */
  showMaster?: boolean;
  /** عنوان placeholder وقتی هیچ master انتخاب نشده */
  detailPlaceholder?: React.ReactNode;
}

export function GenericMasterDetailPage<
  TMaster extends BaseEntity,
  TMasterCreate,
  TMasterUpdate,
  TDetail extends BaseEntity,
  TDetailCreate,
  TDetailUpdate,
  TMasterSearch = unknown,
  TDetailSearch = unknown,
>({
  master,
  detail,
  columnTemplate = ['1fr', '1fr'],
  showMaster = true,
  detailPlaceholder,
}: GenericMasterDetailPageProps<
  TMaster,
  TMasterCreate,
  TMasterUpdate,
  TDetail,
  TDetailCreate,
  TDetailUpdate,
  TMasterSearch,
  TDetailSearch
>) {
  const [selectedMasterId, setSelectedMasterId] = useState<string | null>(null);
  const masterIdRef = useRef<string | null>(null);
  masterIdRef.current = selectedMasterId;

  // ─── Master store ───
  const masterStoreRef = useRef<FlatStoreInstance<TMaster, TMasterCreate, TMasterUpdate, TMasterSearch> | null>(null);
  if (!masterStoreRef.current) {
    masterStoreRef.current = createFlatStore<TMaster, TMasterCreate, TMasterUpdate, TMasterSearch>({
      ...master.storeConfig,
      columns: master.columns,
    });
  }

  // ─── Detail store (initial config with null master) ───
  const initialDetailConfig = useMemo(() => detail(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const detailStoreRef = useRef<FlatStoreInstance<TDetail, TDetailCreate, TDetailUpdate, TDetailSearch> | null>(null);
  if (!detailStoreRef.current) {
    detailStoreRef.current = createFlatStore<TDetail, TDetailCreate, TDetailUpdate, TDetailSearch>({
      ...initialDetailConfig.storeConfig,
      columns: initialDetailConfig.columns,
      autoFetch: false,
    });
  }

  // ─── On master change: update detail store's api/mapToCreate + refetch ───
  useEffect(() => {
    const store = detailStoreRef.current;
    if (!store) return;

    if (!selectedMasterId) {
      store.setState({
        items: [],
        initialItems: [],
        totalCount: 0,
        selectedIds: new Set(),
        lastSelectedId: null,
        newItemIds: new Set(),
        modifiedIds: new Set(),
        deletedIds: new Set(),
        editingRowId: null,
      });
      return;
    }

    const cfg = detail(selectedMasterId);

    const currentPagination = store.getState().pagination;

    store.setState({
      api: cfg.storeConfig.api,
      apiOptions: cfg.storeConfig.apiOptions,
      mapToCreate: cfg.storeConfig.mapToCreate,
      mapToUpdate: cfg.storeConfig.mapToUpdate,
      getCreateDefaults: cfg.storeConfig.getCreateDefaults,
      excelMatchKey: cfg.storeConfig.excelMatchKey,
      excelParentHeader: cfg.storeConfig.excelParentHeader,
      excelExportFilename: cfg.storeConfig.excelExportFilename,
      permissionMode: cfg.storeConfig.permissionMode ?? 'off',

      // reset
      items: [],
      initialItems: [],
      totalCount: 0,
      selectedIds: new Set(),
      lastSelectedId: null,
      newItemIds: new Set(),
      modifiedIds: new Set(),
      deletedIds: new Set(),
      editingRowId: null,
      pagination: currentPagination
        ? { ...currentPagination, pageIndex: 0, totalCount: 0 }
        : null,
    });

    store.getState().fetchData().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMasterId]);

  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: showMaster
      ? columnTemplate.join(' ')
      : '1fr',
    gap: '1rem',
  };

  return (
    <div className="p-6 dir-rtl text-right bg-gray-50/50 min-h-screen dark:bg-gray-900">
      <div style={gridStyle}>
        {showMaster && (
          <div className="min-w-0">
            <GenericCrudPage<TMaster, TMasterCreate, TMasterUpdate, TMasterSearch>
              title={master.title}
              columns={master.columns}
              storeConfig={master.storeConfig}
              pageFeatures={master.pageFeatures}
              layout="pane"
              onSelectionChange={(ids) => {
                if (ids.size === 1) {
                  setSelectedMasterId(Array.from(ids)[0]);
                } else if (ids.size === 0) {
                  setSelectedMasterId(null);
                }
                // size > 1 → کاربر multi-select می‌کند، master تغییر نمی‌کند
              }}
            />
          </div>
        )}

        <div className="min-w-0">
          {selectedMasterId || !showMaster ? (
            <GenericCrudPage<TDetail, TDetailCreate, TDetailUpdate, TDetailSearch>
              title={detail(selectedMasterId).title}
              columns={detail(selectedMasterId).columns}
              storeConfig={detail(selectedMasterId).storeConfig}
              pageFeatures={detail(selectedMasterId).pageFeatures}
              layout="pane"
            />
          ) : (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center text-gray-500 dark:border-gray-700 dark:bg-gray-800">
              {detailPlaceholder ?? 'برای مشاهده جزئیات، یک ردیف از جدول بالا انتخاب کنید.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}