import React from "react";
import {
  GenericTreeCrudPage,
  type ColumnDef,
  type GenericTreeCrudPageFeatures,
} from "@/core/components/Generic";
import type {
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand,
} from "../../models";
import { useCategoryManagement } from "../../hooks/useCategoryManagement";
import { IndicatorCategoryApi } from '../../api/indicatorCategoryApi';

// columns داده‌ی presentational است — همین‌جا تعریف می‌شود
const columns: ColumnDef<CategoryDto>[] = [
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
    key: 'indicatorIds',
    label: 'شاخص‌ها',
    type: 'relation',
    required: false,
    minWidth: 220,
    sortable: false,
    relationConfig: {
      selectionKey: 'indicators',
      associationApi: IndicatorCategoryApi,
      direction: 'lefts',
      mode: "inline",
      displayLimit: 3,
      managerColumns: [
        { key: 'title', label: 'عنوان' },
        { key: 'code', label: 'کد' },
      ],
    },
  },
  {
    key: "orderNum",
    label: "ترتیب",
    type: "number",
    valueType: "number",
    required: true,
    minWidth: 100,
    excelHeaders: ["ترتیب", "orderNum"],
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

const pageFeatures:GenericTreeCrudPageFeatures<CategoryDto> = {
  enableAddAsRoot: true,
  enableInlineAddChild: true,
  enableEdit: true,
  enableDelete: true,
  enableDragDrop: true,
  enableSearch: true,
  enableColumnFilter: true,
  enableStatusColumn: true,
  enableExpandCollapseAll: true,
  addMode: "page",  
  editMode: "page",
  paginationMode: "client",
  cellEditMode: "locked",
  serverFilterMode: "manual",
  stickyAction: "left",
  stickyActionWidth: 100,
  enableExcelImport: true,
  enableExcelExport: true,
  enableExcelTemplate: true,
   enableView: true,
  viewPresentation: 'modal',
  rowDoubleClickAction: 'view',
  // tableMaxHeight: 600,
  // serverFilterDefs: [
  //   {
  //     key: 'searchText',
  //     label: 'جستجو در عنوان',
  //     type: 'text',
  //     placeholder: 'نام دسته‌بندی...',
  //   },
  // ],
};

export const CategoriesManagementPage: React.FC = () => {
  const { storeConfig } = useCategoryManagement();

  return (
    <GenericTreeCrudPage<
      CategoryDto,
      CreateCategoryCommand,
      UpdateCategoryCommand
    >
      title="مدیریت ساختار دسته‌بندی‌ها"
      columns={columns}
      storeConfig={storeConfig}
      pageFeatures={pageFeatures}

    />
  );
};