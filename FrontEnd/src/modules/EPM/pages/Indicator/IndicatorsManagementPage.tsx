import React, { useMemo, useState } from "react";
import {
  GenericCrudPage,
  GenericTreeCrudPageFeatures,
  type ColumnDef,
  type GenericCrudPageFeatures,
  type SelectionListDto,
} from "@/core/components/Generic";
import type {
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand,
  CategoryDto,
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

// ─── Columns ─────────────────────────────────────────
const categoryColumns: ColumnDef<CategoryDto>[] = [
  {
    key: "title",
    label: "عنوان",
    type: "text",
    required: true,
    minWidth: 240,
    excelHeaders: ["عنوان", "title", "نام"],
  },
  {
    key: "code",
    label: "کد",
    type: "text",
    required: true,
    minWidth: 120,
    excelHeaders: ["کد", "code"],
  },
  {
    key: "description",
    label: "توضیحات",
    type: "text",
    required: false,
    minWidth: 200,
    excelHeaders: ["توضیحات", "description"],
  },
];
const categoryPageFeatures:GenericTreeCrudPageFeatures<CategoryDto> = {
  enableAddAsRoot: false,
  enableInlineAddChild: false,
  enableEdit: false,
  enableDelete: true,
  enableDragDrop: false,
  enableSearch: true,
  enableColumnFilter: true,
  enableStatusColumn: true,
  enableExpandCollapseAll: true,
  addMode: "inline",  
  editMode: "inline",
  paginationMode: "client",
  cellEditMode: "locked",
  serverFilterMode: "manual",
  stickyAction: "left",
  stickyActionWidth: 100,
  enableExcelImport: false,
  enableExcelExport: false,
  enableExcelTemplate: false,
   enableView: true,
  viewPresentation: 'modal',
  rowDoubleClickAction: 'view',
};
const columns: ColumnDef<IndicatorDto>[] = [
  { key: 'title', label: 'عنوان', type: 'text', required: true, minWidth: 220, sortable: true },
  { key: 'code', label: 'کد', type: 'text', required: true, minWidth: 120, sortable: true },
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
  key: 'categoryIds',
  label: 'دسته‌بندی‌ها',
  type: 'relation',
  required: false,
  minWidth: 220,
  relationConfig: {
    selectionKey: 'categories',
    displayField: 'categories',
    displayLimit: 3,
    relationColumns: categoryColumns,
    relationPageFeature: categoryPageFeatures,
  },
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
  editPresentation: "modal",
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