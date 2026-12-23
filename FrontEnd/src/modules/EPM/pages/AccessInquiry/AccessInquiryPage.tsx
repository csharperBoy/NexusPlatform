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
} from '../../models/IndicatorValuePermissionTypes';

const ACTION_ORDER: PermissionAction[] = [
  PermissionAction.Read,
  PermissionAction.Create,
  PermissionAction.Update,
  PermissionAction.Delete,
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
  // ─── Lookup lists ───
  const [users, setUsers] = useState<SelectionListDto[]>([]);
  const [indicators, setIndicators] = useState<SelectionListDto[]>([]);
  const [assigneeLists, setAssigneeLists] = useState<Record<AssigneeType, SelectionListDto[]>>({
    [AssigneeType.Party]: [],
    [AssigneeType.Post]: [],
    [AssigneeType.Role]: [],
    [AssigneeType.User]: [],
  });
  const [loadingLookups, setLoadingLookups] = useState(false);

  // ─── Form ───
  const [userId, setUserId] = useState<string>('');
  const [indicatorId, setIndicatorId] = useState<string>('');

  // ─── Result ───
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

  // ─── Assignee display lookup ───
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

  const orderedDecisions = useMemo(() => {
    if (!result) return [];
    return [...result.decisions].sort(
      (a, b) => ACTION_ORDER.indexOf(a.action) - ACTION_ORDER.indexOf(b.action),
    );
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

      {result && (
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-5">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              کاربر «{selectedUser?.display || selectedUser?.label}» روی شاخص «
              {selectedIndicator?.display || selectedIndicator?.label}»
            </h2>
          </div>

          <div>
            <h3 className="text-md font-semibold text-gray-800 mb-2">
              تصمیم نهایی به تفکیک عملیات
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {orderedDecisions.map((d) => (
                <div
                  key={d.action}
                  className={`rounded-lg border p-3 ${DECISION_CLASSES[d.decision]}`}
                >
                  <div className="text-xs opacity-80 mb-1">
                    {PermissionActionLabels[d.action] || d.action}
                  </div>
                  <div className="text-sm font-bold flex items-center gap-1.5">
                    <span>{DECISION_ICON[d.decision]}</span>
                    <span>{DECISION_LABELS[d.decision]}</span>
                  </div>
                  {d.decision === 'Conditional' && d.conditions.length > 0 && (
                    <div className="mt-2 text-[10px] font-mono opacity-80 space-y-0.5">
                      {d.conditions.map((c, idx) => (
                        <div key={idx}>{c}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-md font-semibold text-gray-800 mb-2">
              مجوزهای مؤثر ({result.appliedPermissions.length})
            </h3>
            {result.appliedPermissions.length === 0 ? (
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
                      <th className="p-2 text-center">Rule</th>
                      <th className="p-2 text-center">Scope</th>
                      <th className="p-2 text-center">فعال</th>
                      <th className="p-2 text-right">دلیل رد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {result.appliedPermissions.map((p) => {
                      const applies = p.rulesMatch && p.scopeMatch && p.isEffective;
                      return (
                        <tr
                          key={`${p.permissionId}-${p.action}`}
                          className={applies ? '' : 'opacity-60'}
                        >
                          <td className="p-2 text-xs">
                            <div className="font-medium">
                              {AssigneeTypeLabels[p.assigneeType]}
                            </div>
                            <div className="text-[10px] text-gray-500">
                              {getAssigneeDisplay(p.assigneeType, p.entityId)}
                            </div>
                          </td>
                          <td className="p-2 text-xs">
                            {PermissionActionLabels[p.action] ?? p.action}
                          </td>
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
                          <td className="p-2 text-xs">{p.mode}</td>
                          <td className="p-2 text-center">{p.rulesMatch ? '✅' : '❌'}</td>
                          <td className="p-2 text-center">{p.scopeMatch ? '✅' : '❌'}</td>
                          <td className="p-2 text-center">{p.isEffective ? '✅' : '❌'}</td>
                          <td className="p-2 text-xs text-red-700">
                            {p.failureReason || '—'}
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