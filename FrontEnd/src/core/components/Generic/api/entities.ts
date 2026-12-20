export interface BaseEntity {
  id: string;
}

export interface HierarchicalEntity extends BaseEntity {
  parentId: string | null;
}

/** اختیاری — اگر DTO این را داشته باشد، permission بررسی می‌شود */
export interface RecordPermissions {
  canEdit: boolean;
  canDelete: boolean;
  fields?: Record<string, boolean>;
}

export interface PermissionedEntity extends BaseEntity {
  permissions?: RecordPermissions;
}

export interface SelectionListDto {
  value: string;
  label: string;
   display?: string | null;
  /** فقط برای درخت — اگر موجودیت سلسله‌مراتبی باشد */
  parentValue?: string | null;
}

export type DeleteMode = 'restrict' | 'cascade' | 'promoteChildren';