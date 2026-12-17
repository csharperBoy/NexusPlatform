/**
 * FEATURES · master-detail, master-detail-crud-api
 * LAYER    · templates
 * ──────────────────────────────────────────────────────────── */
import React, { useMemo, useRef, useState } from 'react';
import type { BaseEntity, SelectionListDto } from '../api/entities';
import type { MasterDetailApi } from '../api/createMasterDetailCrudApi';
import type { PermissionMode } from '../domain/permissions/checks';
import type { ColumnDef } from '../domain/columns/types';
import type { FlatStoreConfig, FlatStoreInstance } from '../store/createFlatStore';
import { createFlatStore, scopeMasterDetailApi } from '../store';
import type { PaginationState, SelectionMode } from '../slices/types';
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

/** Detail configuration — مشابه AssociationApi، singleton */
export interface DetailPaneConfig<TDetail extends BaseEntity, TDetailCreate, TDetailUpdate> {
  detailApi: MasterDetailApi<TDetail, TDetailCreate, TDetailUpdate>;
  title: string;
  columns: ColumnDef<TDetail>[];
  pageFeatures?: GenericCrudPageFeatures<TDetail>;

  // ─── optional config ───
  mapToCreate?: (item: TDetail) => TDetailCreate;
  mapToUpdate?: (item: TDetail) => TDetailUpdate;
  getCreateDefaults?: () => Record<string, unknown>;
  initialPagination?: PaginationState | null;
  selectionMode?: SelectionMode;
  selectionApis?: Record<string, () => Promise<SelectionListDto[]>>;
  excelMatchKey?: string;
  excelParentHeader?: string;
  excelExportFilename?: string;
  permissionMode?: PermissionMode;
}

interface GenericMasterDetailPageProps<
  TMaster extends BaseEntity,
  TMasterCreate,
  TMasterUpdate,
  TDetail extends BaseEntity,
  TDetailCreate,
  TDetailUpdate,
  TMasterSearch = unknown,
> {
  master: MasterDetailPaneConfig<TMaster, TMasterCreate, TMasterUpdate, TMasterSearch>;
  detail: (
    masterId: string | null,
  ) => DetailPaneConfig<TDetail, TDetailCreate, TDetailUpdate>;
  columnTemplate?: [string, string];
  showMaster?: boolean;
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
  TMasterSearch
>) {
  const [selectedMasterId, setSelectedMasterId] = useState<string | null>(null);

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

  const detailConfig = useMemo(
    () => detail(selectedMasterId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedMasterId],
  );

  // ─── scoped api برای detail ───
  const detailStoreConfig = useMemo<Omit<
    FlatStoreConfig<TDetail, TDetailCreate, TDetailUpdate>,
    'columns'
  > | null>(() => {
    if (!selectedMasterId) return null;
    return {
      api: scopeMasterDetailApi(detailConfig.detailApi, selectedMasterId),
      mapToCreate: detailConfig.mapToCreate,
      mapToUpdate: detailConfig.mapToUpdate,
      getCreateDefaults: detailConfig.getCreateDefaults,
      initialPagination: detailConfig.initialPagination,
      selectionMode: detailConfig.selectionMode,
      selectionApis: detailConfig.selectionApis,
      excelMatchKey: detailConfig.excelMatchKey,
      excelParentHeader: detailConfig.excelParentHeader,
      excelExportFilename: detailConfig.excelExportFilename,
      permissionMode: detailConfig.permissionMode,
    };
  }, [selectedMasterId, detailConfig]);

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
                if (ids.size === 1) setSelectedMasterId(Array.from(ids)[0]);
                else if (ids.size === 0) setSelectedMasterId(null);
              }}
            />
          </div>
        )}

        <div className="min-w-0">
          {detailStoreConfig ? (
            <GenericCrudPage<TDetail, TDetailCreate, TDetailUpdate>
              key={selectedMasterId ?? 'no-master'}
              title={detailConfig.title}
              columns={detailConfig.columns}
              storeConfig={detailStoreConfig}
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