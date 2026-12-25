import React, { useEffect, useMemo, useState } from 'react';
import { SearchableSelect } from '@/core/components/Selection/SearchableSelect';
import type { SelectionListDto } from '@/core/components/Generic';
import { userApi } from '@/modules/Identity/api/userApi';
import { personApi } from '@/modules/HR/api/personApi';
import { postApi } from '@/modules/HR/api/PostApi';
import { roleApi } from '@/modules/Identity/api/roleApi';
import { IndicatorApi } from '../../api/indicatorApi';
import { checkIndicatorValueAccess } from '../../api/accessInquiryApi';

import {
  AssigneeType,
  AssigneeTypeLabels,
  PermissionActionLabels,
  PermissionEffectLabels,
  PermissionAction,
  type AccessInquiryResult,
  type AccessDecision,
  type ActionDecision,
  PermissionEffect,
} from '../../models/IndicatorValuePermissionTypes';
import {
  IndicatorValueType,
  IndicatorValueTypeLabels,
} from '../../models/IndicatorValueTypes';

const ACTION_ORDER: PermissionAction[] = [
  PermissionAction.Read,
  PermissionAction.Create,
  PermissionAction.Update,
  PermissionAction.Delete,
];
const ASSIGNEE_PRIORITY: Record<AssigneeType, number> = {
  [AssigneeType.User]: 0,
  [AssigneeType.Party]: 1,
  [AssigneeType.Post]: 2,
  [AssigneeType.Role]: 3,
};
const VALUE_TYPES_ORDER: IndicatorValueType[] = [
  IndicatorValueType.Foresight,
  IndicatorValueType.Target,
  IndicatorValueType.Performance,
  IndicatorValueType.Nothing,
];

const DECISION_LABELS: Record<AccessDecision, string> = {
  Allow: 'مجاز',
  Deny: 'غیرمجاز',
  Conditional: 'مشروط',
  NoPermission: 'بدون دسترسی',
};

const DECISION_CLASSES: Record<AccessDecision, string> = {
  Allow: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Deny: 'bg-red-100 text-red-800 border-red-300',
  Conditional: 'bg-amber-100 text-amber-800 border-amber-300',
  NoPermission: 'bg-gray-100 text-gray-700 border-gray-300',
};

const DECISION_ICON: Record<AccessDecision, string> = {
  Allow: '✅',
  Deny: '❌',
  Conditional: '⚠️',
  NoPermission: '—',
};

export const AccessInquiryPage: React.FC = () => {
  const [users, setUsers] = useState<SelectionListDto[]>([]);
  const [indicators, setIndicators] = useState<SelectionListDto[]>([]);
  const [assigneeLists, setAssigneeLists] = useState<Record<AssigneeType, SelectionListDto[]>>({
    [AssigneeType.Party]: [],
    [AssigneeType.Post]: [],
    [AssigneeType.Role]: [],
    [AssigneeType.User]: [],
  });
  const [loadingLookups, setLoadingLookups] = useState(false);

  const [userId, setUserId] = useState<string>('');
  const [indicatorId, setIndicatorId] = useState<string>('');

  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AccessInquiryResult | null>(null);

  useEffect(() => {
    setLoadingLookups(true);
    Promise.all([
      userApi.GetSelectionList(),
      IndicatorApi.getSelectionList!(),
      personApi.GetSelectionList(),
      postApi.GetSelectionList(),
      roleApi.GetSelectionList(),
    ])
      .then(([u, i, persons, posts, roles]) => {
        setUsers(u);
        setIndicators(i);
        setAssigneeLists({
          [AssigneeType.Party]: persons,
          [AssigneeType.Post]: posts,
          [AssigneeType.Role]: roles,
          [AssigneeType.User]: u,
        });
      })
      .catch((e) => {
        console.error('Failed to load lookups:', e);
        setError('خطا در بارگذاری لیست‌های ورودی');
      })
      .finally(() => setLoadingLookups(false));
  }, []);

  const selectedUser = useMemo(
    () => users.find((u) => u.value === userId),
    [users, userId],
  );
  const selectedIndicator = useMemo(
    () => indicators.find((i) => i.value === indicatorId),
    [indicators, indicatorId],
  );

  const getAssigneeDisplay = (type: AssigneeType, entityId: string | null | undefined): string => {
    if (!entityId) return '—';
    const list = assigneeLists[type] ?? [];
    const found = list.find((o) => o.value === entityId);
    return found?.display || found?.label || entityId;
  };

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !indicatorId) {
      setError('لطفاً کاربر و شاخص را انتخاب کنید.');
      return;
    }
    setChecking(true);
    setError(null);
    setResult(null);
    try {
      const res = await checkIndicatorValueAccess({ userId, indicatorId, action: null });
      setResult(res);
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'خطا در استعلام');
    } finally {
      setChecking(false);
    }
  };

  // ─── matrix: action → valueType → decision ───
  const decisionMatrix = useMemo(() => {
    if (!result) return null;
    const m = new Map<PermissionAction, Map<number, ActionDecision>>();
    for (const d of result.decisions) {
      if (d.valueType == null) continue;
      if (!m.has(d.action)) m.set(d.action, new Map());
      m.get(d.action)!.set(d.valueType, d);
    }
    return m;
  }, [result]);
interface GroupedPermission {
  permissionId: string;
    code?: string;             
  assigneeType: AssigneeType;
  entityId?: string;
  action: PermissionAction;
  effect: PermissionEffect;
  mode: string;
  indicatorIds?: string[];
  valueTypes?: number[];
  conditionField?: string;
  conditionJoin?: string;
  conditionValue?: string;
  matchedValueTypes: number[];
  notMatchedValueTypes: number[];
  failureReason?: string;
}

const groupedPermissions = useMemo<GroupedPermission[]>(() => {
  if (!result) return [];

  const map = new Map<string, GroupedPermission>();

  for (const ap of result.appliedPermissions) {
    if (!map.has(ap.permissionId)) {
      map.set(ap.permissionId, {
        permissionId: ap.permissionId,
        code: ap.code ?? undefined,
        assigneeType: ap.assigneeType,
        entityId: ap.entityId ?? undefined,
        action: ap.action,
        effect: ap.effect,
        mode: ap.mode,
        indicatorIds: ap.indicatorIds ?? undefined,
        valueTypes: ap.valueTypes ?? undefined,
        conditionField: ap.conditionField ?? undefined,
        conditionJoin: ap.conditionJoin ?? undefined,
        conditionValue: ap.conditionValue ?? undefined,
        matchedValueTypes: [],
        notMatchedValueTypes: [],
      });
    }

    const entry = map.get(ap.permissionId)!;
    const matched = ap.rulesMatch && ap.scopeMatch && ap.isEffective;

    if (ap.valueType != null) {
      if (matched) entry.matchedValueTypes.push(ap.valueType);
      else entry.notMatchedValueTypes.push(ap.valueType);
    }

    if (!matched && ap.failureReason && !entry.failureReason) {
      entry.failureReason = ap.failureReason;
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    // ─── ۱. Matched قبل از unmatched ───
    const aMatched = a.matchedValueTypes.length > 0 ? 1 : 0;
    const bMatched = b.matchedValueTypes.length > 0 ? 1 : 0;
    if (aMatched !== bMatched) return bMatched - aMatched;

    // ─── ۲. اولویت: User > Party > Post > Role ───
    const aPri = ASSIGNEE_PRIORITY[a.assigneeType] ?? 99;
    const bPri = ASSIGNEE_PRIORITY[b.assigneeType] ?? 99;
    if (aPri !== bPri) return aPri - bPri;

    // ─── ۳. درون یک سطح: Deny قبل از Allow (deny wins within level) ───
    const aDeny = a.effect === PermissionEffect.Deny ? 0 : 1;
    const bDeny = b.effect === PermissionEffect.Deny ? 0 : 1;
    if (aDeny !== bDeny) return aDeny - bDeny;

    // ─── ۴. Tiebreaker ───
    return a.permissionId.localeCompare(b.permissionId);
  });
}, [result]);

  return (
    <div className="p-6 dir-rtl text-right bg-gray-50/50 min-h-screen space-y-4">
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-800 mb-1">استعلام دسترسی</h1>
        <p className="text-sm text-gray-500">
          بررسی این‌که آیا یک کاربر می‌تواند روی مقادیر یک شاخص خاص عملیات انجام دهد.
        </p>
      </div>

      <form
        onSubmit={handleCheck}
        className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">کاربر</label>
            <SearchableSelect
              options={users}
              value={userId}
              onChange={(sel) => setUserId(sel?.value ?? '')}
              placeholder={loadingLookups ? 'در حال بارگذاری...' : 'انتخاب کاربر...'}
              disabled={loadingLookups || checking}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">شاخص</label>
            <SearchableSelect
              options={indicators}
              value={indicatorId}
              onChange={(sel) => setIndicatorId(sel?.value ?? '')}
              placeholder={loadingLookups ? 'در حال بارگذاری...' : 'انتخاب شاخص...'}
              disabled={loadingLookups || checking}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={checking || !userId || !indicatorId}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {checking ? 'در حال استعلام...' : 'استعلام'}
          </button>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </form>

      {result && decisionMatrix && (
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-5">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              کاربر «{selectedUser?.display || selectedUser?.label}» روی شاخص «
              {selectedIndicator?.display || selectedIndicator?.label}»
            </h2>
          </div>

          {/* ─── matrix: per action × per value type ─── */}
          <div>
            <h3 className="text-md font-semibold text-gray-800 mb-2">
              تصمیم نهایی به تفکیک عملیات و نوع مقدار
            </h3>
            <div className="overflow-auto rounded-lg border border-gray-200">
              <table className="w-full text-right text-sm">
                <thead className="bg-gray-50 text-xs text-gray-600">
                  <tr>
                    <th className="p-2 text-right font-semibold">عملیات</th>
                    {VALUE_TYPES_ORDER.map((vt) => (
                      <th key={vt} className="p-2 text-center font-semibold">
                        {IndicatorValueTypeLabels[vt] ?? vt}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ACTION_ORDER.map((action) => (
                    <tr key={action}>
                      <td className="p-2 font-medium text-gray-700">
                        {PermissionActionLabels[action] ?? action}
                      </td>
                      {VALUE_TYPES_ORDER.map((vt) => {
                        const d = decisionMatrix.get(action)?.get(vt);
                        if (!d) {
                          return (
                            <td key={vt} className="p-2 text-center text-gray-300">
                              —
                            </td>
                          );
                        }
                        const tooltip =
                          d.decision === 'Conditional' && d.conditions.length > 0
                            ? d.conditions.join('؛ ')
                            : undefined;
                        return (
                          <td key={vt} className="p-2 text-center" title={tooltip}>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium ${DECISION_CLASSES[d.decision]}`}
                            >
                              <span>{DECISION_ICON[d.decision]}</span>
                              <span>{DECISION_LABELS[d.decision]}</span>
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              «بدون نوع» = مقادیری که نوع مشخص ندارند (IndicatorValueType.Nothing).
            </p>
          </div>

          {/* ─── applied permissions ─── */}
            <div>
            <h3 className="text-md font-semibold text-gray-800 mb-2">
                مجوزهای بررسی‌شده ({groupedPermissions.length})
                <span className="text-xs font-normal text-gray-500 mr-2">
                (مجوزهای مؤثر اول، سپس نامؤثر)
                </span>
            </h3>
            {groupedPermissions.length === 0 ? (
                <div className="text-sm text-gray-500 text-center py-4">
                هیچ مجوزی برای این کاربر روی این منبع یافت نشد.
                </div>
            ) : (
                <div className="overflow-auto rounded-lg border border-gray-200">
                <table className="w-full text-right text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-600">
                    <tr>
                        <th className="p-2 text-right">گیرنده</th>
                        <th className="p-2 text-right">عملیات</th>
                        <th className="p-2 text-right">اثر</th>
                        <th className="p-2 text-right">حالت</th>
                        <th className="p-2 text-right">شاخص‌ها</th>
                        <th className="p-2 text-right">نوع مقدار</th>
                        <th className="p-2 text-right">شرط</th>
                        <th className="p-2 text-center">نتیجه</th>
                        <th className="p-2 text-right">دلیل رد</th>
                        <th className="p-2 text-center">کد مجوز</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                    {groupedPermissions.map((p) => {
                        const isMatched = p.matchedValueTypes.length > 0;
                        const matchedLabels = p.matchedValueTypes
                        .map((vt) => IndicatorValueTypeLabels[vt as IndicatorValueType] ?? String(vt))
                        .join('، ');

                        return (
                        <tr
                            key={p.permissionId}
                            className={isMatched ? 'bg-emerald-50/40' : 'opacity-60'}
                        >
                            {/* گیرنده */}
                            <td className="p-2 text-xs">
                            <div className="font-medium">
                                {AssigneeTypeLabels[p.assigneeType]}
                            </div>
                            <div className="text-[10px] text-gray-500">
                                {getAssigneeDisplay(p.assigneeType, p.entityId)}
                            </div>
                            </td>

                            {/* عملیات */}
                            <td className="p-2 text-xs">
                            {PermissionActionLabels[p.action] ?? p.action}
                            </td>

                            {/* اثر */}
                            <td className="p-2 text-xs">
                            <span
                                className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                                p.effect === 0
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-red-100 text-red-800'
                                }`}
                            >
                                {PermissionEffectLabels[p.effect]}
                            </span>
                            </td>

                            {/* حالت */}
                            <td className="p-2 text-xs">
                            <span
                                className={`inline-block px-2 py-0.5 rounded text-xs ${
                                p.mode === 'Direct'
                                    ? 'bg-blue-100 text-blue-800'
                                    : p.mode === 'Conditional'
                                    ? 'bg-amber-100 text-amber-800'
                                    : p.mode === 'ConditionalIndicator'
                                        ? 'bg-purple-100 text-purple-800'
                                        : 'bg-gray-100 text-gray-800'
                                }`}
                            >
                                {p.mode === 'Direct' ? 'مستقیم'
                                : p.mode === 'Conditional' ? 'مشروط (مقدار)'
                                : p.mode === 'ConditionalIndicator' ? 'مشروط (شناسنامه)'
                                : 'سفارشی'}
                            </span>
                            </td>

                            {/* شاخص‌ها */}
                            <td className="p-2 text-xs">
                            {p.mode === 'Direct' && p.indicatorIds && p.indicatorIds.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1">
                                {p.indicatorIds.slice(0, 3).map((id, idx) => {
                                    const found = indicators.find((o) => o.value === id);
                                    return (
                                    <span
                                        key={id}
                                        className="inline-flex items-center px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-xs font-medium"
                                    >
                                        {found?.display || found?.label || id.slice(0, 8)}
                                    </span>
                                    );
                                })}
                                {p.indicatorIds.length > 3 && (
                                    <span className="text-xs text-blue-600 font-medium">
                                    +{p.indicatorIds.length - 3}
                                    </span>
                                )}
                                </div>
                            ) : (
                                <span className="text-gray-400">—</span>
                            )}
                            </td>

                            {/* نوع مقدار (config — not query) */}
                            <td className="p-2 text-xs">
                            {p.mode === 'Direct' && p.valueTypes && p.valueTypes.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1">
                                {p.valueTypes.map((vt) => (
                                    <span
                                    key={vt}
                                    className="inline-flex items-center px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded text-xs font-medium"
                                    >
                                    {IndicatorValueTypeLabels[vt as IndicatorValueType] ?? vt}
                                    </span>
                                ))}
                                </div>
                            ) : (
                                <span className="text-gray-400">—</span>
                            )}
                            </td>

                            {/* شرط */}
                            <td className="p-2 text-xs">
                            {(p.mode === 'Conditional' || p.mode === 'ConditionalIndicator') &&
                            p.conditionField ? (
                                <span className="font-mono text-xs" dir="ltr">
                                {p.conditionJoin ? `${p.conditionJoin}.` : ''}
                                {p.conditionField} = {p.conditionValue}
                                </span>
                            ) : (
                                <span className="text-gray-400">—</span>
                            )}
                            </td>

                            {/* نتیجه */}
                            <td className="p-2 text-center text-xs">
                            {isMatched ? (
                                <div className="flex flex-col items-center gap-0.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border bg-emerald-100 text-emerald-800 border-emerald-300 font-medium">
                                    ✅ اعمال شد
                                </span>
                                {matchedLabels && (
                                    <span className="text-[10px] text-emerald-700">
                                    برای: {matchedLabels}
                                    </span>
                                )}
                                </div>
                            ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border bg-gray-100 text-gray-700 border-gray-300 font-medium">
                                ❌ اعمال نشد
                                </span>
                            )}
                            </td>

                            {/* دلیل */}
                            <td className="p-2 text-xs text-red-700">
                            {p.failureReason || '—'}
                            </td>

                            {/* کد مجوز */}
                            <td className="p-2 text-center">
                                <span
                                    className="font-mono text-xs text-blue-700 cursor-help font-medium"
                                    dir="ltr"
                                    title={`GUID: ${p.permissionId}`}
                                >
                                    {p.code || p.permissionId.slice(0, 8)}
                                </span>
                                </td>
                        </tr>
                        );
                    })}
                    </tbody>
                </table>
                </div>
            )}
            </div>
        </div>
      )}
    </div>
  );
};