// src/modules/EPM/models/IndicatorValuePermissionTypes.ts

export enum AssigneeType {
  Party = 0,
  Post = 1,
  Role = 2,
  User = 3,
}

export enum PermissionAction {
  Read = 0,
  Create = 1,
  Update = 2,
  Delete = 3,
  Export = 4,
  Full = 99,
}

export enum PermissionEffect {
  Allow = 0,
  Deny = 1,
}

export type IndicatorValuePermissionMode =
  | 'Direct'
  | 'Conditional'
  | 'ConditionalIndicator'
  | 'Custom';

export interface IndicatorValuePermissionDto {
  id: string;
  assigneeType: AssigneeType;
  assigneeId: string;
  effect: PermissionEffect;
  action: PermissionAction;
  mode: IndicatorValuePermissionMode;

  indicatorId?: string | null;
  indicatorTitle?: string | null;

  conditionField?: string | null;
  conditionJoin?: string | null;
  conditionOperator?: string | null;
  conditionValue?: string | null;

  isActive: boolean;
  effectiveFrom?: string | null;
  expiresAt?: string | null;
  description?: string | null;

  isValid: boolean;
}

export interface CreateIndicatorValuePermissionCommand {
  assigneeType: AssigneeType;
  assigneeId: string;
  action: PermissionAction;
  effect: PermissionEffect;
  mode: 'Direct' | 'Conditional' | 'ConditionalIndicator';
  indicatorId?: string | null;
  conditionField?: string | null;
  conditionJoin?: string | null;
  conditionOperator?: string | null;
  conditionValue?: string | null;
  effectiveFrom?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
  description?: string | null;
}

export interface UpdateIndicatorValuePermissionCommand {
  effect: PermissionEffect;
  mode: 'Direct' | 'Conditional' | 'ConditionalIndicator';
  indicatorId?: string | null;
  conditionField?: string | null;
  conditionJoin?: string | null;
  conditionOperator?: string | null;
  conditionValue?: string | null;
  effectiveFrom?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
  description?: string | null;
}

// ─── Enum labels ───

export const AssigneeTypeLabels: Record<AssigneeType, string> = {
  [AssigneeType.Party]: 'شخص',
  [AssigneeType.Post]: 'پست سازمانی',
  [AssigneeType.Role]: 'نقش',
  [AssigneeType.User]: 'کاربر',
};

export const PermissionActionLabels: Record<PermissionAction, string> = {
  [PermissionAction.Read]: 'مشاهده',
  [PermissionAction.Create]: 'ایجاد',
  [PermissionAction.Update]: 'ویرایش',
  [PermissionAction.Delete]: 'حذف',
  [PermissionAction.Export]: 'خروجی',
  [PermissionAction.Full]: 'کامل',
};

export const PermissionEffectLabels: Record<PermissionEffect, string> = {
  [PermissionEffect.Allow]: 'مجاز',
  [PermissionEffect.Deny]: 'غیرمجاز',
};

// ═══════════════════════════════════════════════════════════
//  Access Inquiry
// ═══════════════════════════════════════════════════════════

export type AccessDecision = 'Allow' | 'Deny' | 'Conditional' | 'NoPermission';

export interface ActionDecision {
  action: PermissionAction;
  decision: AccessDecision;
  isUnconditional: boolean;
  conditions: string[];
}

export interface AppliedPermission {
  permissionId: string;
  assigneeType: AssigneeType;
  assigneeId: string;
  action: PermissionAction;
  effect: PermissionEffect;
  mode: string;
  rulesMatch: boolean;
  scopeMatch: boolean;
  isEffective: boolean;
  failureReason?: string | null;
}

export interface AccessInquiryResult {
  userId: string;
  resourceKey: string;
  decisions: ActionDecision[];
  appliedPermissions: AppliedPermission[];
}

export interface CheckAccessRequest {
  userId: string;
  indicatorId: string;
  action?: PermissionAction | null;
}