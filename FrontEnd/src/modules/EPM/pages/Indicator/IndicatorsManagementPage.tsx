import React, { useMemo, useState } from "react";
import { IndicatorCategoryApi } from '../../api/indicatorCategoryApi';
import {
  GenericCrudPage,
  type ColumnDef,
  type GenericCrudPageFeatures,
  type SelectionListDto,
} from "@/core/components/Generic";
import type {
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand,
} from "../../models";
import {
  IndicatorType,
  IndicatorManuality,
  IndicatorPeriod,
  IndicatorMeasure,
  IndicatorDesirability,
  
  IndicatorTypeLabels,
  IndicatorManualityLabels,
  IndicatorPeriodLabels,
  IndicatorMeasureLabels,
  IndicatorDesirabilityLabels,
} from "../../models/IndicatorTypes";
import { enumToSelectionList } from "@/core/helpers/enumHelpers";
import { useIndicatorManagement } from "../../hooks/useIndicatorManagement";
import { SearchableSelect } from "@/core/components/Selection/SearchableSelect";
import { IndicatorValueApi } from '../../api/indicatorValueApi';
import {
  IndicatorValueType,
  IndicatorValueTypeLabels,
  type IndicatorValueDto,
  type CreateIndicatorValueCommand,
  type UpdateIndicatorValueCommand,
} from '../../models/IndicatorValueTypes';

// ─── Options از enumها (یک‌بار در ماژول، نه در هر render) ───
const typeOptions: SelectionListDto[] = enumToSelectionList(
  IndicatorType,
  IndicatorTypeLabels,
);

const manualityOptions: SelectionListDto[] = enumToSelectionList(
  IndicatorManuality,
  IndicatorManualityLabels,
);

const periodOptions: SelectionListDto[] = enumToSelectionList(
  IndicatorPeriod,
  IndicatorPeriodLabels,
);

const measureOptions: SelectionListDto[] = enumToSelectionList(
  IndicatorMeasure,
  IndicatorMeasureLabels,
);

const desirabilityOptions: SelectionListDto[] = enumToSelectionList(
  IndicatorDesirability,
  IndicatorDesirabilityLabels,
);
const valueTypeOptions = enumToSelectionList(
  IndicatorValueType,
  IndicatorValueTypeLabels,
);

// ستون‌های فرم/modal مقادیر شاخص
const indicatorValueColumns: ColumnDef<IndicatorValueDto>[] = [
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
// ─── Columns ─────────────────────────────────────────+
const columns: ColumnDef<IndicatorDto>[] = [
  { key: 'title', label: 'عنوان',
     validation: {
      minLength: 3,
      maxLength: 200,
    },
    type: 'text', required: true, minWidth: 220, sortable: true },
  { key: 'code', label: 'کد',
     validation: {
      pattern: /^[A-Z0-9-]+$/,
      patternMessage: 'فقط حروف بزرگ انگلیسی، اعداد، و خط تیره مجاز است',
    },
    type: 'text', required: true, minWidth: 120, sortable: true },
  {
    key: 'type',
    label: 'نوع',
    type: 'select',
    valueType: 'number',
    staticOptions: typeOptions,
    required: true,
    minWidth: 120,
    sortable: false,
  },
  {
  key: 'values',
  label: 'مقادیر',
  type: 'detail',
  required: false,
  minWidth: 200,    
  sortable: false,
  detailConfig: {        
    detailApi: IndicatorValueApi,   // ← دقیقاً مثل associationApi
    columns: indicatorValueColumns,
    managerColumns: [
      { key: 'type', label: 'نوع' },
      { key: 'lkpShift', label: 'شیفت' },
      { key: 'dateTime', label: 'تاریخ' },
      { key: 'value', label: 'مقدار' },
      { key: 'valueCumulative', label: 'مقدار تجمعی' },
    ],
    summaryFormatter: (v) => {
      const label = IndicatorValueTypeLabels[v.type as IndicatorValueType] ?? '?';
      return `${label}: ${v.value}`;
    },
    displayLimit: 3,
    mapToCreate: (v): CreateIndicatorValueCommand => ({
      type: v.type,
      lkpShift: String(v.lkpShift ?? ''),
      dateTime: String(v.dateTime ?? ''),
      value: Number(v.value ?? 0),
      valueCumulative: Number(v.valueCumulative ?? 0),
      description: v.description ?? null,
    }),
    mapToUpdate: (v): UpdateIndicatorValueCommand => ({
      id: v.id,
      type: v.type,
      lkpShift: String(v.lkpShift ?? ''),
      dateTime: String(v.dateTime ?? ''),
      value: Number(v.value ?? 0),
      valueCumulative: Number(v.valueCumulative ?? 0),
      description: v.description ?? null,
    }),
  },
},
  {
    key: 'categoryIds',
    label: 'دسته‌بندی‌ها',
    type: 'relation',
    required: false,
    minWidth: 220,
    sortable: false,
    relationConfig: {
        selectionKey: 'categories',
        associationApi: IndicatorCategoryApi,
        mode: 'modal',
        displayLimit: 3,
      }
    // relationConfig: {
    //   selectionKey: 'categories',
    //   associationApi: IndicatorCategoryApi,
    //   mode: "inline",
    //   displayLimit: 3,
    //   managerColumns: [
    //     { key: 'title', label: 'عنوان' },
    //     { key: 'code', label: 'کد' },
    //     { key: 'description', label: 'توضیحات' },
    //   ],
    // },
  },
  {
    key: 'manuality',
    label: 'ماهیت',
    type: 'select',
    valueType: 'number',
    staticOptions: manualityOptions,
    required: true,
    minWidth: 140,
    sortable: false,
  },
  {
    key: 'desirability',
    label: 'مطلوبیت',
    type: 'select',
    valueType: 'number',
    staticOptions: desirabilityOptions,
    required: true,
    minWidth: 160,
    sortable: false,
  },
  {
    key: 'period',
    label: 'دوره',
    type: 'select',
    valueType: 'number',
    staticOptions: periodOptions,
    required: true,
    minWidth: 120,
    sortable: false,
  },
  {
    key: 'measure',
    label: 'واحد',
    type: 'select',
    valueType: 'number',
    staticOptions: measureOptions,
    required: true,
    minWidth: 120,
    sortable: false,
  },
  
  {
    key: 'effectiveFrom',
    label: 'از تاریخ',
    type: 'date',
    required: true,
    minWidth: 130,
    sortable: true,
  },
  {
    key: 'effectiveTo',
    label: 'تا تاریخ',
    type: 'date',
    required: true,
    minWidth: 130,
    sortable: false,  
    validation: {
      // cross-field: باید بعد از effectiveFrom باشد
      customAsync: async (value, values) => {
          if (!value || !values.effectiveFrom) return null;
          if (new Date(String(value)) <= new Date(String(values.effectiveFrom))) {
            return 'تا تاریخ باید بعد از از تاریخ باشد.';
          }
          return null;
        }
      }
  },
   {
    key: 'lkpForm',
    label: 'فرم',
    type: 'text',
    required: false,
    // hideInTable: true,
    cellDoubleClickModal: true,
    minWidth: 50,
    sortable: false,   // ← غیرفعال
  },
  {
    key: 'description',
    label: 'توضیحات',
    type: 'text',
    required: false,
    // hideInTable: true,
    cellDoubleClickModal: true,
    minWidth: 200,
    sortable: false,   // ← غیرفعال
  },
];
const pageFeatures: GenericCrudPageFeatures<IndicatorDto> = {
  enableAdd: true,
  enableEdit: true,
  enableDelete: true,
  enableSearch: false,
  enableColumnFilter: false,
  enableStatusColumn: true,
  addPresentation: "modal",  
  editPresentation: "inline",
  cellEditMode: 'locked',
  enableAddInline: false,
  serverFilterMode: 'manual',
  // tableMaxHeight: 600,  
  stickyAction: 'left',  
  stickyActionWidth: 100,
  
    // ─── Server pagination + sort ───
  paginationMode: 'infinite',
  enableSort: true,
  enableRefreshButton: true,
  enableBulkDelete: true,
  guardUnsavedChanges: true,
  enableExcelImport: true,
  enableExcelExport: true,
  enableExcelTemplate: true,
  excelExportScope: 'filtered',
   enableView: true,
  viewPresentation: 'modal',
  rowDoubleClickAction: 'auto',
  serverFilterDefs: [
    {
      key: 'searchText',
      label: 'جستجو در عنوان',
      type: 'text',
      placeholder: 'نام شاخص...',
    },
    {
      key: 'type',
      label: 'نوع',
      type: 'select',
      staticOptions: typeOptions,
    },
    {
      key: 'effectiveFrom',
      label: 'از تاریخ',
      type: 'date',
    },
  ],
};

export const IndicatorsManagementPage: React.FC = () => {
  const { storeConfig } = useIndicatorManagement();

  return (
    <GenericCrudPage<
      IndicatorDto,
      CreateIndicatorCommand,
      UpdateIndicatorCommand
    >
      title="مدیریت ساختار شاخص‌ها"
      columns={columns}
      storeConfig={storeConfig}
      pageFeatures={pageFeatures}
    />
  );
};