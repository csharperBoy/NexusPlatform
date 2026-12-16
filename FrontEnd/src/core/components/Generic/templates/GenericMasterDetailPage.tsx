/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · master-detail, scoped-crud-api
 * LAYER    · templates
 * ────────────────────────────────────────────────────────────
 */
import React, { useMemo, useRef, useState } from 'react';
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
  /** config فرزند بر اساس masterId فعلی */
  detail: (
    masterId: string | null,
  ) => MasterDetailPaneConfig<TDetail, TDetailCreate, TDetailUpdate, TDetailSearch>;
  /** نسبت عرض پنل‌ها. پیش‌فرض: ['1fr', '1fr'] */
  columnTemplate?: [string, string];
  /** اگر true، پنل master نمایش داده نمی‌شود */
  showMaster?: boolean;
  /** پیام placeholder وقتی هیچ master انتخاب نشده */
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

  // ─── Master store (یک‌بار، ثابت) ───
  const masterStoreRef = useRef<FlatStoreInstance<
    TMaster,
    TMasterCreate,
    TMasterUpdate,
    TMasterSearch
  > | null>(null);
  if (!masterStoreRef.current) {
    masterStoreRef.current = createFlatStore<TMaster, TMasterCreate, TMasterUpdate, TMasterSearch>({
      ...master.storeConfig,
      columns: master.columns,
    });
  }

  // ─── Detail config بر اساس masterId فعلی ───
  const detailConfig = useMemo(
    () => detail(selectedMasterId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedMasterId],
  );

  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: showMaster ? columnTemplate.join(' ') : '1fr',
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
              }}
            />
          </div>
        )}

        <div className="min-w-0">
          {selectedMasterId || !showMaster ? (
            <GenericCrudPage<TDetail, TDetailCreate, TDetailUpdate, TDetailSearch>
              // ─── key: باعث می‌شود با تغییر master، store کاملاً از نو ساخته شود ───
              key={selectedMasterId ?? 'no-master'}
              title={detailConfig.title}
              columns={detailConfig.columns}
              storeConfig={detailConfig.storeConfig}
              pageFeatures={detailConfig.pageFeatures}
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