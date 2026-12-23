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
    code?: string | null;   // ← NEW

  assigneeType: AssigneeType;
  entityId: string;
  effect: PermissionEffect;
  action: PermissionAction;
  mode: IndicatorValuePermissionMode;

  // Direct
  indicatorIds?: string[] | null;
  indicatorTitles?: string[] | null;
  valueTypes?: number[] | null;

  // Conditional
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
  entityId: string;
  action: PermissionAction;
  effect: PermissionEffect;
  mode: 'Direct' | 'Conditional' | 'ConditionalIndicator';
  indicatorIds?: string[] | null;
  valueTypes?: number[] | null;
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
  indicatorIds?: string[] | null;
  valueTypes?: number[] | null;
  conditionField?: string | null;
  conditionJoin?: string | null;
  conditionOperator?: string | null;
  conditionValue?: string | null;
  effectiveFrom?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
  description?: string | null;
}

// ═══════════════════════════════════════════════════════════
//  Access Inquiry
// ═══════════════════════════════════════════════════════════

export type AccessDecision = 'Allow' | 'Deny' | 'Conditional' | 'NoPermission';

export interface ActionDecision {
  action: PermissionAction;
  valueType?: number | null;
  valueTypeLabel?: string | null;
  decision: AccessDecision;
  isUnconditional: boolean;
  conditions: string[];
}

export interface AppliedPermission {
  permissionId: string;
    code?: string | null;   // ← NEW

  assigneeType: AssigneeType;
  /** Fk — internal */
  assigneeId: string;
  /** resolved by EPM — User.Id / Post.Id / Role.Id / Party.Id */
  entityId?: string | null;
  action: PermissionAction;
  effect: PermissionEffect;
  mode: string;
  rulesMatch: boolean;
  scopeMatch: boolean;
  isEffective: boolean;
  failureReason?: string | null;
  valueType?: number | null;

  // NEW: display config
  indicatorIds?: string[] | null;
  valueTypes?: number[] | null;
  conditionField?: string | null;
  conditionJoin?: string | null;
  conditionValue?: string | null;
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

// ─── Labels ───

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