// src/modules/EPM/pages/IndicatorValuePermission/IndicatorValuePermissionsManagementPage.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  IndicatorValueType,
  IndicatorValueTypeLabels,
} from '../../models/IndicatorValueTypes';
import {
  GenericCrudPage,
  type ColumnDef,
  type GenericCrudPageFeatures,
  type SelectionListDto,
} from '@/core/components/Generic';
import {
  AssigneeType,
  AssigneeTypeLabels,
  PermissionEffect,
  PermissionEffectLabels,
  PermissionActionLabels,
  type IndicatorValuePermissionDto,
  type CreateIndicatorValuePermissionCommand,
  type UpdateIndicatorValuePermissionCommand,
} from '../../models/IndicatorValuePermissionTypes';
import { useIndicatorValuePermissionManagement } from '../../hooks/useIndicatorValuePermissionManagement';
import { IndicatorValuePermissionForm } from './IndicatorValuePermissionForm';
import { personApi } from '@/modules/HR/api/personApi';
import { postApi } from '@/modules/HR/api/PostApi';
import { roleApi } from '@/modules/Identity/api/roleApi';
import { userApi } from '@/modules/Identity/api/userApi';

export const IndicatorValuePermissionsManagementPage: React.FC = () => {
  const { storeConfig } = useIndicatorValuePermissionManagement();

  // ─── بارگذاری همه‌ی selection listهای assignee ───
  const [assigneeLists, setAssigneeLists] = useState<Record<number, SelectionListDto[]>>({});

  useEffect(() => {
    Promise.all([
      personApi.GetSelectionList().then(d => [AssigneeType.Party, d] as const),
      postApi.GetSelectionList().then(d => [AssigneeType.Post, d] as const),
      roleApi.GetSelectionList().then(d => [AssigneeType.Role, d] as const),
      userApi.GetSelectionList().then(d => [AssigneeType.User, d] as const),
    ]).then(results => {
      const map: Record<number, SelectionListDto[]> = {};
      results.forEach(([type, list]) => { map[type] = list; });
      setAssigneeLists(map);
    }).catch(console.error);
  }, []);

  const getAssigneeDisplay = (type: AssigneeType, id: string): string => {
    const list = assigneeLists[type] ?? [];
    const found = list.find(o => o.value === id);
    return found?.display || found?.label || id;
  };

  // ─── columns ───
  const columns = useMemo<ColumnDef<IndicatorValuePermissionDto>[]>(() => [
    {
    key: 'code',
    label: 'کد',
    minWidth: 100,
    sortable: false,
    editable: false,
    render: (_, item) => (
      <span className="font-mono text-xs text-gray-600" dir="ltr">
        {item.code || '—'}
      </span>
    ),
  },
    {
      key: 'entityId',
      label: 'گیرنده',
      minWidth: 200,
      sortable: false,
      editable: false,
      render: (_, item) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-gray-500">
            {AssigneeTypeLabels[item.assigneeType]}
          </span>
          <span className="text-sm font-medium">
            {getAssigneeDisplay(item.assigneeType, item.entityId)}
          </span>
        </div>
      ),
    },
    {
      key: 'action',
      label: 'عملیات',
      minWidth: 100,
      sortable: false,
      editable: false,
      render: (_, item) => (
        <span className="inline-block text-xs bg-gray-100 text-gray-800 px-2 py-0.5 rounded">
          {PermissionActionLabels[item.action] ?? item.action}
        </span>
      ),
    },
    {
      key: 'effect',
      label: 'اثر',
      minWidth: 100,
      sortable: false,
      editable: false,
      render: (_, item) => {
        const allow = item.effect === PermissionEffect.Allow;
        return (
          <span
            className={`inline-block text-xs px-2 py-0.5 rounded font-medium ${
              allow
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'bg-red-100 text-red-800 border border-red-300'
            }`}
          >
            {PermissionEffectLabels[item.effect]}
          </span>
        );
      },
    },
    {
      key: 'mode',
      label: 'حالت',
      minWidth: 100,
      sortable: false,
      editable: false,
      render: (_, item) => (
        <span
          className={`inline-block text-xs px-2 py-0.5 rounded ${
            item.mode === 'Direct'
              ? 'bg-blue-100 text-blue-800'
              : item.mode === 'Conditional'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-gray-100 text-gray-800'
          }`}
        >
          {item.mode === 'Direct' ? 'مستقیم' : item.mode === 'Conditional' ? 'مشروط' : 'سفارشی'}
        </span>
      ),
    },
    // ─── شاخص‌ها (Direct mode) ───
{
  key: 'indicatorTitles',
  label: 'شاخص‌ها',
  minWidth: 240,
  sortable: false,
  editable: false,
  render: (_, item) => {
    if (item.mode !== 'Direct') return <span className="text-gray-400">—</span>;

    const titles = item.indicatorTitles ?? [];
    const ids = item.indicatorIds ?? [];
    const total = Math.max(titles.length, ids.length);
    if (total === 0) return <span className="text-gray-400">—</span>;

    const limit = 3;
    const shown = titles.slice(0, limit);
    const shownIds = ids.slice(0, limit);
    const hidden = total - limit;

    return (
      <div className="flex flex-wrap items-center gap-1">
        {shown.map((t, idx) => (
          <span
            key={idx}
            className="inline-flex items-center px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-xs font-medium"
          >
            {t || shownIds[idx]}
          </span>
        ))}
        {hidden > 0 && (
          <span className="text-xs text-blue-600 font-medium">+{hidden}</span>
        )}
      </div>
    );
  },
},
// ─── نوع مقدار (Direct mode) ───
{
  key: 'valueTypes',
  label: 'نوع مقدار',
  minWidth: 180,
  sortable: false,
  editable: false,
  render: (_, item) => {
    if (item.mode !== 'Direct') return <span className="text-gray-400">—</span>;

    const types = item.valueTypes ?? [];
    if (types.length === 0) {
      return <span className="text-gray-500 text-xs">همه</span>;
    }

    return (
      <div className="flex flex-wrap items-center gap-1">
        {types.map((t) => (
          <span
            key={t}
            className="inline-flex items-center px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded text-xs font-medium"
          >
            {IndicatorValueTypeLabels[t as IndicatorValueType] ?? t}
          </span>
        ))}
      </div>
    );
  },
},
// ─── شرط (Conditional / ConditionalIndicator mode) ───
{
  key: 'condition',
  label: 'شرط',
  minWidth: 200,
  sortable: false,
  editable: false,
  render: (_, item) => {
    if (item.mode !== 'Conditional' && item.mode !== 'ConditionalIndicator') {
      return <span className="text-gray-400">—</span>;
    }
    return (
      <span className="text-sm font-mono text-xs" dir="ltr">
        {item.conditionJoin ? `${item.conditionJoin}.` : ''}
        {item.conditionField} = {item.conditionValue}
      </span>
    );
  },
},
    {
      key: 'isActive',
      label: 'فعال',
      minWidth: 80,
      sortable: false,
      editable: false,
      render: (_, item) => (
        <span
          className={`inline-block text-xs px-2 py-0.5 rounded ${
            item.isActive
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          {item.isActive ? '✓' : '✗'}
        </span>
      ),
    },
    {
      key: 'effectiveFrom',
      label: 'از تاریخ',
      type: 'date',
      minWidth: 120,
      sortable: false,
      editable: false,
    },
    {
      key: 'expiresAt',
      label: 'تا تاریخ',
      type: 'date',
      minWidth: 120,
      sortable: false,
      editable: false,
    },
    {
        key: 'mode',
        label: 'حالت',
        minWidth: 140,
        sortable: false,
        editable: false,
        render: (_, item) => (
            <span
            className={`inline-block text-xs px-2 py-0.5 rounded ${
                item.mode === 'Direct'
                ? 'bg-blue-100 text-blue-800'
                : item.mode === 'Conditional'
                    ? 'bg-amber-100 text-amber-800'
                    : item.mode === 'ConditionalIndicator'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-gray-100 text-gray-800'
            }`}
            >
            {item.mode === 'Direct' ? 'مستقیم'
                : item.mode === 'Conditional' ? 'مشروط (مقدار)'
                : item.mode === 'ConditionalIndicator' ? 'مشروط (شناسنامه)'
                : 'سفارشی'}
            </span>
        ),
    },
    
    {
      key: 'description',
      label: 'توضیحات',
      minWidth: 200,
      sortable: false,
      editable: false,
      cellDoubleClickModal: true,
    },
  ], [assigneeLists]);

  const pageFeatures: GenericCrudPageFeatures<IndicatorValuePermissionDto> = {
    enableAdd: true,
    enableEdit: true,
    enableDelete: true,
    enableSearch: false,
    enableColumnFilter: false,
    enableStatusColumn: true,
    enableSort: false,
    enableRefreshButton: true,
    enableBulkDelete: true,
    paginationMode: 'server',
    stickyAction: 'left',
    stickyActionWidth: 100,
    addPresentation: 'modal',
    editPresentation: 'modal',
    cellEditMode: 'locked',
    enableAddInline: false,
    serverFilterMode: 'manual',
    serverFilterDefs: [
        {
    key: 'searchText',
    label: 'کد مجوز',
    type: 'text',
    placeholder: 'P-00001',
  },
    {
      key: 'indicatorIds',
      label: 'شاخص',
      type: 'multi-select',
      selectionKey: 'indicators',
    },
    {
      key: 'personIds',
      label: 'شخص',
      type: 'multi-select',
      selectionKey: 'persons',
    },
    {
      key: 'postIds',
      label: 'پست سازمانی',
      type: 'multi-select',
      selectionKey: 'posts',
    },
  ],
    guardUnsavedChanges: true,
    enableView: true,
    viewPresentation: 'modal',
    rowDoubleClickAction: 'view',
    renderForm: (ctx) => (
      <IndicatorValuePermissionForm
        mode={ctx.mode}
        initialValues={ctx.initialValues as Partial<IndicatorValuePermissionDto>}
        selectionLists={ctx.selectionLists}
        fieldPermissions={ctx.fieldPermissions}
        isSaving={ctx.isSaving}
        error={ctx.error}
        onSubmit={(data) => ctx.onSubmit(data)}
        onCancel={ctx.onCancel}
      />
    ),
  };

  return (
    <GenericCrudPage<IndicatorValuePermissionDto, CreateIndicatorValuePermissionCommand, UpdateIndicatorValuePermissionCommand>
      title="مدیریت مجوزهای ورود مقادیر شاخص‌ها"
      columns={columns}
      storeConfig={storeConfig}
      pageFeatures={pageFeatures}
    />
  );
};