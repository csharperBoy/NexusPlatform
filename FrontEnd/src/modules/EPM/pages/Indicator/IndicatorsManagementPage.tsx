//src/modules/EPM/pages/Indicator/CategoriesManagementPage.tsx
import React from "react";
import {
  GenericCrudPage,
  GenericColumnDef,
} from "@/core/components/crud";
import {
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand,
} from "../../models";
import { useIndicatorManagement } from "../../hooks/useIndicatorManagement";

// columns داده‌ی Presentational است، جای درستش همین‌جاست
const columns: GenericColumnDef<IndicatorDto>[] = [
  { key: "title",       label: "عنوان",   type: "text",   valueType: "string",   required: true,  editable: true},
  { key: "code",        label: "کد",      type: "text",   valueType: "string",   required: true,  editable: true},
    { key: "type",        label: "نوع",     type: "select", valueType: "string",   required: true,  editable: true},
    { key: "manuality",   label: "ماهیت",   type: "select", valueType: "string",   required: true,  editable: true},
    { key: "desirability",label: "مطلوبیت", type: "select", valueType: "string",   required: true,  editable: true},
    { key: "isCurrent",   label: "فعلی",    type: "boolean", valueType: "boolean", required: true,  editable: true},
    { key: "measure",     label: "واحد",    type: "text",   valueType: "string",   required: true,  editable: true},
    { key: "period",      label: "دوره",    type: "text",   valueType: "string",   required: true,  editable: true},
    { key: "effectiveFrom", label: "از تاریخ", type: "date", valueType: "date", required: true,  editable: true},
    { key: "effectiveTo",   label: "تا تاریخ", type: "date", valueType: "date", required: true,  editable: true},
  { key: "description", label: "توضیحات", type: "text",   valueType: "string",   required: false, editable: true},
];

export const IndicatorsManagementPage: React.FC = () => {
  const { Options } = useIndicatorManagement();

  return (
    <GenericCrudPage<
      IndicatorDto,
      CreateIndicatorCommand,
      UpdateIndicatorCommand
    >
      title="مدیریت ساختار شاخص‌ها"
      columns={columns}
      crudOptions={{ ...Options, columns }}      
    />
  );
};