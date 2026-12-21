// src/modules/EPM/pages/IndicatorValuePermission/IndicatorValuePermissionForm.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { SearchableSelect } from '@/core/components/Selection/SearchableSelect';
import { PersianDatePicker } from '@/core/components/Generic/ui';
import type { SelectionListDto } from '@/core/components/Generic';
import { personApi } from '@/modules/HR/api/personApi';
import { postApi } from '@/modules/HR/api/PostApi';
import { roleApi } from '@/modules/Identity/api/roleApi';
import { userApi } from '@/modules/Identity/api/userApi';
import {
  AssigneeType,
  AssigneeTypeLabels,
  PermissionAction,
  PermissionActionLabels,
  PermissionEffect,
  PermissionEffectLabels,
  type IndicatorValuePermissionDto,
} from '../../models/IndicatorValuePermissionTypes';
import {
  IndicatorType,
  IndicatorTypeLabels,
  IndicatorManuality,
  IndicatorManualityLabels,
  IndicatorPeriod,
  IndicatorPeriodLabels,
  IndicatorMeasure,
  IndicatorMeasureLabels,
  IndicatorDesirability,
  IndicatorDesirabilityLabels,
} from '../../models/IndicatorTypes';
import {
  IndicatorValueType,
  IndicatorValueTypeLabels,
} from '../../models/IndicatorValueTypes';
import { enumToSelectionList } from '@/core/helpers/enumHelpers';

// ─── Enum options ───
const indicatorTypeOptions = enumToSelectionList(IndicatorType, IndicatorTypeLabels);
const indicatorManualityOptions = enumToSelectionList(IndicatorManuality, IndicatorManualityLabels);
const indicatorPeriodOptions = enumToSelectionList(IndicatorPeriod, IndicatorPeriodLabels);
const indicatorMeasureOptions = enumToSelectionList(IndicatorMeasure, IndicatorMeasureLabels);
const indicatorDesirabilityOptions = enumToSelectionList(IndicatorDesirability, IndicatorDesirabilityLabels);
const valueTypeOptions = enumToSelectionList(IndicatorValueType, IndicatorValueTypeLabels);

// ─── AssigneeType / Effect / Action options ───
const assigneeTypeOptions: SelectionListDto[] = [
  { value: String(AssigneeType.Party), label: AssigneeTypeLabels[AssigneeType.Party], display: AssigneeTypeLabels[AssigneeType.Party] },
  { value: String(AssigneeType.Post), label: AssigneeTypeLabels[AssigneeType.Post], display: AssigneeTypeLabels[AssigneeType.Post] },
  { value: String(AssigneeType.Role), label: AssigneeTypeLabels[AssigneeType.Role], display: AssigneeTypeLabels[AssigneeType.Role] },
  { value: String(AssigneeType.User), label: AssigneeTypeLabels[AssigneeType.User], display: AssigneeTypeLabels[AssigneeType.User] },
];

const effectOptions: SelectionListDto[] = [
  { value: String(PermissionEffect.Allow), label: PermissionEffectLabels[PermissionEffect.Allow], display: PermissionEffectLabels[PermissionEffect.Allow] },
  { value: String(PermissionEffect.Deny), label: PermissionEffectLabels[PermissionEffect.Deny], display: PermissionEffectLabels[PermissionEffect.Deny] },
];

const actionOptions: SelectionListDto[] = [
  { value: String(PermissionAction.Create), label: PermissionActionLabels[PermissionAction.Create], display: PermissionActionLabels[PermissionAction.Create] },
  { value: String(PermissionAction.Update), label: PermissionActionLabels[PermissionAction.Update], display: PermissionActionLabels[PermissionAction.Update] },
];

// ─── Condition field catalog ───
interface ConditionFieldDef {
  value: string;
  label: string;
  join: string | null;
  fieldName: string;
  type: 'text' | 'number' | 'date' | 'bool' | 'enum';
  enumOptions?: SelectionListDto[];
}

// ─── Local fields (IndicatorValue) — Conditional mode ───
const indicatorValueConditionFields: ConditionFieldDef[] = [
  { value: 'Type', label: 'نوع مقدار', join: null, fieldName: 'Type', type: 'enum', enumOptions: valueTypeOptions },
  { value: 'LkpShift', label: 'شیفت', join: null, fieldName: 'LkpShift', type: 'text' },
  { value: 'DateTime', label: 'تاریخ', join: null, fieldName: 'DateTime', type: 'date' },
  { value: 'Value', label: 'مقدار', join: null, fieldName: 'Value', type: 'number' },
  { value: 'ValueCumulative', label: 'مقدار تجمعی', join: null, fieldName: 'ValueCumulative', type: 'number' },
  { value: 'Description', label: 'توضیحات', join: null, fieldName: 'Description', type: 'text' },
];

// ─── Joined fields (Indicator) — ConditionalIndicator mode ───
const indicatorConditionFields: ConditionFieldDef[] = [
  { value: 'Type', label: 'نوع شاخص', join: 'Indicator', fieldName: 'Type', type: 'enum', enumOptions: indicatorTypeOptions },
  { value: 'Manuality', label: 'ماهیت شاخص', join: 'Indicator', fieldName: 'Manuality', type: 'enum', enumOptions: indicatorManualityOptions },
  { value: 'Period', label: 'دوره شاخص', join: 'Indicator', fieldName: 'Period', type: 'enum', enumOptions: indicatorPeriodOptions },
  { value: 'Measure', label: 'واحد شاخص', join: 'Indicator', fieldName: 'Measure', type: 'enum', enumOptions: indicatorMeasureOptions },
  { value: 'Desirability', label: 'مطلوبیت شاخص', join: 'Indicator', fieldName: 'Desirability', type: 'enum', enumOptions: indicatorDesirabilityOptions },
  { value: 'IsCurrent', label: 'شاخص فعلی', join: 'Indicator', fieldName: 'IsCurrent', type: 'bool' },
];

const toOptions = (catalog: ConditionFieldDef[]): SelectionListDto[] =>
  catalog.map(f => ({ value: f.value, label: f.label, display: f.label }));



// ─── Form Props ───
export interface IndicatorValuePermissionFormProps {
  mode: 'add' | 'edit' | 'view';
  initialValues?: Partial<IndicatorValuePermissionDto>;
  selectionLists: Record<string, SelectionListDto[]>;
  fieldPermissions?: Record<string, boolean>;
  isSaving: boolean;
  error: string | null;
  onSubmit: (data: Record<string, unknown>) => void;
  onCancel: () => void;
}

export function IndicatorValuePermissionForm({
  mode,
  initialValues,
  selectionLists,
  isSaving,
  error,
  onSubmit,
  onCancel,
}: IndicatorValuePermissionFormProps) {
  const isView = mode === 'view';
  const isEdit = mode === 'edit';

  // ─── state ───
  const [assigneeType, setAssigneeType] = useState<AssigneeType>(
    initialValues?.assigneeType ?? AssigneeType.User,
  );
  const [assigneeId, setAssigneeId] = useState<string>(initialValues?.assigneeId ?? '');
  const [action, setAction] = useState<PermissionAction>(
    initialValues?.action ?? PermissionAction.Create,
  );
  const [effect, setEffect] = useState<PermissionEffect>(
    initialValues?.effect ?? PermissionEffect.Allow,
  );
const [modeVal, setModeVal] = useState<'Direct' | 'Conditional' | 'ConditionalIndicator'>(() => {
  if (initialValues?.mode === 'Conditional') return 'Conditional';
  if (initialValues?.mode === 'ConditionalIndicator') return 'ConditionalIndicator';
  return 'Direct';
});
  const [indicatorId, setIndicatorId] = useState<string>(initialValues?.indicatorId ?? '');
  const [conditionFieldValue, setConditionFieldValue] = useState<string>(() => {
    if (initialValues?.conditionField) {
      return initialValues.conditionJoin
        ? `${initialValues.conditionJoin}.${initialValues.conditionField}`
        : initialValues.conditionField;
    }
    return '';
  });
  const currentFieldCatalog = useMemo(() => {
  if (modeVal === 'Conditional') return indicatorValueConditionFields;
  if (modeVal === 'ConditionalIndicator') return indicatorConditionFields;
  return [];
}, [modeVal]);

const currentFieldOptions = useMemo(
  () => toOptions(currentFieldCatalog),
  [currentFieldCatalog],
);

const selectedFieldDef = useMemo(
  () => currentFieldCatalog.find(f => f.value === conditionFieldValue) ?? null,
  [currentFieldCatalog, conditionFieldValue],
);
  const [conditionValue, setConditionValue] = useState<string>(initialValues?.conditionValue ?? '');
  const [effectiveFrom, setEffectiveFrom] = useState<string | null>(
    initialValues?.effectiveFrom ? String(initialValues.effectiveFrom).slice(0, 10) : null,
  );
  const [expiresAt, setExpiresAt] = useState<string | null>(
    initialValues?.expiresAt ? String(initialValues.expiresAt).slice(0, 10) : null,
  );
  const [isActive, setIsActive] = useState<boolean>(initialValues?.isActive ?? true);
  const [description, setDescription] = useState<string>(initialValues?.description ?? '');

  const [assigneeOptions, setAssigneeOptions] = useState<SelectionListDto[]>([]);
  const [assigneeLoading, setAssigneeLoading] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // ─── load assignee options بر اساس نوع ───
  useEffect(() => {
    let cancelled = false;
    setAssigneeLoading(true);

    const fetcher = (() => {
      switch (assigneeType) {
        case AssigneeType.Party: return () => personApi.GetSelectionList();
        case AssigneeType.Post: return () => postApi.GetSelectionList();
        case AssigneeType.Role: return () => roleApi.GetSelectionList();
        case AssigneeType.User: return () => userApi.GetSelectionList();
      }
    })();

    fetcher()
      .then((data: SelectionListDto[]) => {
        if (cancelled) return;
        setAssigneeOptions(data);
      })
      .catch((e) => {
        if (cancelled) return;
        console.error('Failed to load assignee options:', e);
        setAssigneeOptions([]);
      })
      .finally(() => {
        if (!cancelled) setAssigneeLoading(false);
      });

    return () => { cancelled = true; };
  }, [assigneeType]);

  const indicatorOptions = selectionLists['indicators'] ?? [];

 

  // ─── validation ───
    const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!assigneeId) e.assigneeId = 'گیرنده مجوز الزامی است';
    if (modeVal === 'Direct' && !indicatorId) e.indicatorId = 'شاخص الزامی است';
    if (modeVal === 'Conditional' || modeVal === 'ConditionalIndicator') {
        if (!conditionFieldValue) e.conditionField = 'فیلد شرط الزامی است';
        if (selectedFieldDef && conditionValue === '') e.conditionValue = 'مقدار شرط الزامی است';
    }
    return e;
    }, [assigneeId, modeVal, indicatorId, conditionFieldValue, conditionValue, selectedFieldDef]);

  const hasErrors = Object.keys(errors).length > 0;

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (isView) { onCancel(); return; }
    setSubmitAttempted(true);
    if (hasErrors) return;

    const fieldDef = selectedFieldDef;
    const isConditional = modeVal === 'Conditional' || modeVal === 'ConditionalIndicator';
    const forceJoin = modeVal === 'ConditionalIndicator' ? 'Indicator' : null;

    const payload: Record<string, unknown> = {
    assigneeType,
    assigneeId,
    action,
    effect,
    mode: modeVal,
    indicatorId: modeVal === 'Direct' ? indicatorId : null,
    conditionField: isConditional ? fieldDef?.fieldName ?? null : null,
    conditionJoin: isConditional ? forceJoin : null,
    conditionOperator: isConditional ? 'Equal' : null,
    conditionValue: isConditional ? conditionValue : null,
    effectiveFrom: effectiveFrom ? `${effectiveFrom}T00:00:00` : null,
    expiresAt: expiresAt ? `${expiresAt}T23:59:59` : null,
    isActive,
    description: description || null,
    };

    onSubmit(payload);
  };

  // ─── helper: render condition value input ───
  const renderConditionValueInput = () => {
    if (!selectedFieldDef) {
      return (
        <input
          type="text"
          disabled
          placeholder="ابتدا فیلد شرط را انتخاب کنید"
          className="w-full rounded-lg border border-gray-300 p-2 text-sm bg-gray-50"
        />
      );
    }

    if (selectedFieldDef.type === 'enum' && selectedFieldDef.enumOptions) {
      return (
        <SearchableSelect
          options={selectedFieldDef.enumOptions}
          value={conditionValue}
          onChange={(sel) => setConditionValue(sel?.value ?? '')}
          placeholder="انتخاب مقدار..."
          disabled={isView}
        />
      );
    }

    if (selectedFieldDef.type === 'bool') {
      return (
        <select
          value={conditionValue}
          onChange={(e) => setConditionValue(e.target.value)}
          disabled={isView}
          className="w-full rounded-lg border border-gray-300 p-2 text-sm"
        >
          <option value="">انتخاب...</option>
          <option value="true">بله</option>
          <option value="false">خیر</option>
        </select>
      );
    }

    if (selectedFieldDef.type === 'date') {
      return (
        <PersianDatePicker
          value={conditionValue}
          onChange={(iso) => setConditionValue(iso ?? '')}
          disabled={isView}
        />
      );
    }

    if (selectedFieldDef.type === 'number') {
      return (
        <input
          type="number"
          value={conditionValue}
          onChange={(e) => setConditionValue(e.target.value)}
          disabled={isView}
          className="w-full rounded-lg border border-gray-300 p-2 text-sm"
        />
      );
    }

    return (
      <input
        type="text"
        value={conditionValue}
        onChange={(e) => setConditionValue(e.target.value)}
        disabled={isView}
        className="w-full rounded-lg border border-gray-300 p-2 text-sm"
      />
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-4 px-1">

        {/* ─── Assignee ─── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">نوع گیرنده *</label>
            <SearchableSelect
              options={assigneeTypeOptions}
              value={String(assigneeType)}
              onChange={(sel) => {
                const v = Number(sel?.value ?? 0) as AssigneeType;
                setAssigneeType(v);
                setAssigneeId('');
              }}
              disabled={isView || isEdit}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">گیرنده *</label>
            <SearchableSelect
              options={assigneeOptions}
              value={assigneeId}
              onChange={(sel) => setAssigneeId(sel?.value ?? '')}
              placeholder={assigneeLoading ? 'در حال بارگذاری...' : 'انتخاب گیرنده...'}
              disabled={isView || isEdit || assigneeLoading}
            />
            {submitAttempted && errors.assigneeId && (
              <p className="text-xs text-red-500">{errors.assigneeId}</p>
            )}
          </div>
        </div>

        {/* ─── Action + Effect ─── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">عملیات *</label>
            <SearchableSelect
              options={actionOptions}
              value={String(action)}
              onChange={(sel) => setAction(Number(sel?.value ?? 1) as PermissionAction)}
              disabled={isView || isEdit}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">اثر مجوز *</label>
            <SearchableSelect
              options={effectOptions}
              value={String(effect)}
              onChange={(sel) => setEffect(Number(sel?.value ?? 0) as PermissionEffect)}
              disabled={isView}
            />
          </div>
        </div>

        {/* ─── Mode ─── */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">حالت مجوز *</label>
          <div className="flex gap-2 flex-wrap">
            <button
                type="button"
                onClick={() => { setModeVal('Direct'); setConditionFieldValue(''); setConditionValue(''); }}
                disabled={isView}
                className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                modeVal === 'Direct'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }`}
            >
                مستقیم
            </button>
            <button
                type="button"
                onClick={() => { setModeVal('Conditional'); setConditionFieldValue(''); setConditionValue(''); }}
                disabled={isView}
                className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                modeVal === 'Conditional'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }`}
            >
                مشروط (بر مقدار)
            </button>
            <button
                type="button"
                onClick={() => { setModeVal('ConditionalIndicator'); setConditionFieldValue(''); setConditionValue(''); }}
                disabled={isView}
                className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                modeVal === 'ConditionalIndicator'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }`}
            >
                مشروط (بر شناسنامه)
            </button>
            </div>
        </div>

        {/* ─── Direct: Indicator picker ─── */}
        {modeVal === 'Direct' && (
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">شاخص *</label>
            <SearchableSelect
              options={indicatorOptions}
              value={indicatorId}
              onChange={(sel) => setIndicatorId(sel?.value ?? '')}
              placeholder="انتخاب شاخص..."
              disabled={isView}
            />
            {submitAttempted && errors.indicatorId && (
              <p className="text-xs text-red-500">{errors.indicatorId}</p>
            )}
          </div>
        )}

        {/* ─── Conditional: field + value ─── */}
        {(modeVal === 'Conditional' || modeVal === 'ConditionalIndicator') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                <label className="text-sm font-medium">
                    فیلد شرط {modeVal === 'ConditionalIndicator' ? '(از شناسنامه شاخص)' : '(از مقدار)'} *
                </label>
                <SearchableSelect
                    options={currentFieldOptions}
                    value={conditionFieldValue}
                    onChange={(sel) => {
                    setConditionFieldValue(sel?.value ?? '');
                    setConditionValue('');
                    }}
                    placeholder="انتخاب فیلد..."
                    disabled={isView}
                />
                {submitAttempted && errors.conditionField && (
                    <p className="text-xs text-red-500">{errors.conditionField}</p>
                )}
                </div>

                <div className="flex flex-col gap-1">
                <label className="text-sm font-medium">مقدار شرط *</label>
                {renderConditionValueInput()}
                {submitAttempted && errors.conditionValue && (
                    <p className="text-xs text-red-500">{errors.conditionValue}</p>
                )}
                </div>
            </div>
            )}

        {/* ─── Dates ─── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">تاریخ شروع اثر</label>
            <PersianDatePicker
              value={effectiveFrom}
              onChange={(iso) => setEffectiveFrom(iso)}
              disabled={isView}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">تاریخ انقضا</label>
            <PersianDatePicker
              value={expiresAt}
              onChange={(iso) => setExpiresAt(iso)}
              disabled={isView}
            />
          </div>
        </div>

        {/* ─── Description ─── */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">توضیحات</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isView}
            rows={2}
            className="w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-blue-500"
          />
        </div>

        {/* ─── IsActive ─── */}
        <div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              disabled={isView}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            <span className="text-sm font-medium">مجوز فعال باشد</span>
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
        >
          {isView ? 'بستن' : 'انصراف'}
        </button>
        {!isView && (
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isSaving ? 'در حال ارسال...' : mode === 'add' ? 'افزودن' : 'ذخیره تغییرات'}
          </button>
        )}
      </div>
    </form>
  );
}