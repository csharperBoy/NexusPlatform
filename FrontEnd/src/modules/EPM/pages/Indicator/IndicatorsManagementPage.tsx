import React, { useMemo, useState } from "react";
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
// نکته: valueType: "number" برای selectهای enum عددی الزامی است
// تا SearchableSelect مقدار string ("29") را به عدد (29) تبدیل کند
const columns: ColumnDef<IndicatorDto>[] = [
 {
    key: 'title',
    label: 'عنوان',
    type: 'text',
    required: true,
    minWidth: 220,
    sticky: 'right',      
    stickyWidth: 220,
  },
  { key: "code", label: "کد", type: "text", required: true, minWidth: 120 },
  {
    key: "type",
    label: "نوع",
    type: "select",
    valueType: "number",
    staticOptions: typeOptions,
    required: true,
    minWidth: 120,
  },
  {
    key: "manuality",
    label: "ماهیت",
    type: "select",
    valueType: "number",
    staticOptions: manualityOptions,
    required: true,
    minWidth: 140,
  },
  {
    key: "desirability",
    label: "مطلوبیت",
    type: "select",
    valueType: "number",
    staticOptions: desirabilityOptions,
    required: true,
    minWidth: 160,
  },
  {
    key: "period",
    label: "دوره",
    type: "select",
    valueType: "number",
    staticOptions: periodOptions,
    required: true,
    minWidth: 120,
  },
  {
    key: "measure",
    label: "واحد",
    type: "select",
    valueType: "number",
    staticOptions: measureOptions,
    required: true,
    minWidth: 120,
  },
  // {
  //   key: "isCurrent",
  //   label: "فعلی",
  //   type: "boolean",
  //   valueType: "boolean",
  //   required: true,
  //   minWidth: 80,
  //   hideInTable: false,
  // },
  {
    key: "effectiveFrom",
    label: "از تاریخ",
    type: "date",
    required: true,
    minWidth: 130,
  },
  {
    key: "effectiveTo",
    label: "تا تاریخ",
    type: "date",
    required: true,
    minWidth: 130,
  },{
    key: "lkpForm",
    label: "فرم",
    type: "text",
    required: true,
    minWidth: 50,
  },
  {
    key: "description",
    label: "توضیحات",
    type: "text",
    required: false,
    minWidth: 200,    
    hideInTable: true,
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
  paginationMode: 'infinite',
  cellEditMode: 'locked',
  enableAddInline: false,
  serverFilterMode: 'manual',
  // tableMaxHeight: 600,  
  stickyAction: 'left',  
  stickyActionWidth: 100,
  
  renderForm: ({
    mode,
    formTarget,
    initialValues,
    fieldPermissions,
    isSaving,
    error,
    onSubmit,
    onCancel,
  }) => {
    const [title, setTitle] = useState(initialValues?.title as string ?? '');
    const [type, setType] = useState(initialValues?.type ?? null);

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>عنوان</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label>نوع</label>
            <SearchableSelect
              options={typeOptions}
              value={type == null ? '' : String(type)}
              onChange={(sel) => setType(sel?.value ?? null)}
            />
          </div>
        </div>

        {mode === 'edit' && (
          <div className="p-2 bg-gray-50 rounded">
            <span className="text-xs">شناسه: {formTarget?.id}</span>
          </div>
        )}

        {error && <p className="text-red-500">{error}</p>}

        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onCancel} disabled={isSaving}>انصراف</button>
          <button
            type="button"
            onClick={() => onSubmit({ title, type })}
            disabled={isSaving || fieldPermissions?.title === false}
          >
            {isSaving ? '...' : 'ذخیره'}
          </button>
        </div>
      </div>
    );
  },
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