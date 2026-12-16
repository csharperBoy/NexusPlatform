// src/modules/EPM/pages/IndicatorValue/IndicatorValuesManagementPage.tsx
import React, { useMemo } from 'react';
import {
  GenericMasterDetailPage,
  type ColumnDef,
  type GenericCrudPageFeatures,
  type SelectionListDto,
} from '@/core/components/Generic';
import type { IndicatorDto } from '../../models';
import type {
  IndicatorValueDto,
  IndicatorValueType,
} from '../../models/IndicatorValueTypes';
import {
  IndicatorValueTypeLabels,
  // IndicatorValueType,  // اگر enum را از اینجا import می‌کنی
} from '../../models/IndicatorValueTypes';
import {
  IndicatorType,
  IndicatorTypeLabels,
} from '../../models/IndicatorTypes';
import { enumToSelectionList } from '@/core/helpers/enumHelpers';
import { useIndicatorManagement } from '../../hooks/useIndicatorManagement';
import {
  createIndicatorValueStoreConfig,
  createIndicatorValuePlaceholderStoreConfig,
} from '../../hooks/useIndicatorValueManagement';

// ─── Enum options ───
const indicatorTypeOptions = enumToSelectionList(
  IndicatorType,
  IndicatorTypeLabels,
);

// ⚠️ اگر IndicatorValueType enum را از فایل IndicatorValueTypes import می‌کنی،
// باید در enumHelpers سازگار باشد. اینجا مثال:
import { IndicatorValueType as IVT } from '../../models/IndicatorValueTypes';
const valueTypeOptions = enumToSelectionList(IVT, IndicatorValueTypeLabels);

// ─── Master columns (Indicator — subset برای فضای pane) ───
const masterColumns: ColumnDef<IndicatorDto>[] = [
  {
    key: 'title',
    label: 'عنوان',
    type: 'text',
    required: true,
    minWidth: 180,
    sortable: true,
  },
  {
    key: 'code',
    label: 'کد',
    type: 'text',
    required: true,
    minWidth: 100,
    sortable: true,
  },
  {
    key: 'type',
    label: 'نوع',
    type: 'select',
    valueType: 'number',
    staticOptions: indicatorTypeOptions,
    required: true,
    minWidth: 100,
    sortable: false,
  },
];

// ─── Detail columns (IndicatorValue) ───
const valueColumns: ColumnDef<IndicatorValueDto>[] = [
  {
    key: 'type',
    label: 'نوع',
    type: 'select',
    valueType: 'number',
    staticOptions: valueTypeOptions,
    required: true,
    minWidth: 100,
  },
  {
    key: 'lkpShift',
    label: 'شیفت',
    type: 'text',
    required: true,
    minWidth: 100,
  },
  {
    key: 'dateTime',
    label: 'تاریخ',
    type: 'date',
    required: true,
    minWidth: 130,
  },
  {
    key: 'value',
    label: 'مقدار',
    type: 'number',
    valueType: 'number',
    required: true,
    minWidth: 120,
  },
  {
    key: 'valueCumulative',
    label: 'مقدار تجمعی',
    type: 'number',
    valueType: 'number',
    required: true,
    minWidth: 120,
  },
  {
    key: 'description',
    label: 'توضیحات',
    type: 'text',
    required: false,
    minWidth: 200,
    cellDoubleClickModal: true,
  },
];

const masterPageFeatures: GenericCrudPageFeatures<IndicatorDto> = {
  enableAdd: true,
  enableEdit: true,
  enableDelete: true,
  enableSearch: true,
  enableColumnFilter: false,
  enableStatusColumn: true,
  enableSort: true,
  enableRefreshButton: true,
  enableBulkDelete: false,
  addPresentation: 'modal',
  editPresentation: 'modal',
  cellEditMode: 'locked',
  paginationMode: 'server',
  stickyAction: 'left',
  stickyActionWidth: 80,
  enableExcelImport: false,
  enableExcelExport: false,
  enableExcelTemplate: false,
  enableView: false,
  rowDoubleClickAction: 'none',
  guardUnsavedChanges: true,
};

const detailPageFeatures: GenericCrudPageFeatures<IndicatorValueDto> = {
  enableAdd: true,
  enableEdit: true,
  enableDelete: true,
  enableSearch: false,
  enableColumnFilter: false,
  enableStatusColumn: true,
  enableSort: false,
  enableRefreshButton: true,
  enableBulkDelete: true,
  addPresentation: 'modal',
  editPresentation: 'modal',
  cellEditMode: 'locked',
  paginationMode: 'server',
  stickyAction: 'left',
  stickyActionWidth: 100,
  enableExcelImport: false,
  enableExcelExport: false,
  enableExcelTemplate: false,
  enableView: true,
  viewPresentation: 'modal',
  rowDoubleClickAction: 'auto',
  guardUnsavedChanges: true,
};

export const IndicatorValuesManagementPage: React.FC = () => {
  const { storeConfig: indicatorStoreConfig } = useIndicatorManagement();

  // override selectionMode به 'single' برای master pane
  const masterStoreConfig = useMemo(
    () => ({
      ...indicatorStoreConfig,
      selectionMode: 'single' as const,
    }),
    [indicatorStoreConfig],
  );

  return (
    <GenericMasterDetailPage
      master={{
        title: 'شاخص‌ها',
        columns: masterColumns,
        storeConfig: masterStoreConfig,
        pageFeatures: masterPageFeatures,
      }}
      detail={(masterId) => {
        if (!masterId) {
          return {
            title: 'مقادیر شاخص',
            columns: valueColumns,
            storeConfig: createIndicatorValuePlaceholderStoreConfig(),
            pageFeatures: detailPageFeatures,
          };
        }
        return {
          title: 'مقادیر شاخص',
          columns: valueColumns,
          storeConfig: createIndicatorValueStoreConfig(masterId),
          pageFeatures: detailPageFeatures,
        };
      }}
      detailPlaceholder="برای مشاهده مقادیر، یک شاخص از جدول بالا انتخاب کنید."
    />
  );
};