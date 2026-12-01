//src/modules/EPM/pages/Category/CategoriesManagementPage.tsx
import React from "react";
import {
  GenericTreeCrudPage,
  TreeColumnDef,
} from "@/core/components/treeCrud";
import {
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand,
} from "../../models";
import { useCategoryManagement } from "../../hooks/useCategoryManagement";

// columns داده‌ی Presentational است، جای درستش همین‌جاست
const columns: TreeColumnDef<CategoryDto>[] = [
  { key: "title",       label: "عنوان",   type: "text",   valueType: "string",   required: true,  editable: true, excelHeaders: ["عنوان", "title", "نام"] },
  { key: "code",        label: "کد",      type: "text",   valueType: "string",   required: true,  editable: true, excelHeaders: ["کد", "code"] },
  { key: "orderNum",    label: "ترتیب",   type: "number", valueType: "number", required: true,  editable: true, excelHeaders: ["ترتیب", "orderNum"] },
  { key: "description", label: "توضیحات", type: "text",   valueType: "string",   required: false, editable: true, excelHeaders: ["توضیحات", "description"] },
];

export const CategoriesManagementPage: React.FC = () => {
  const { Options } = useCategoryManagement();

  return (
    <GenericTreeCrudPage<
      CategoryDto,
      CreateCategoryCommand,
      UpdateCategoryCommand
    >
      title="مدیریت ساختار دسته‌بندی‌ها"
      columns={columns}
      crudOptions={{ ...Options, columns }}      
    />
  );
};