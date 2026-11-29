export interface BaseEntity {
  id: string;
}

export interface HierarchicalEntity extends BaseEntity {
  parentId: string | null;
}

export interface SelectionListDto {
  value: string;
  label: string;
  display: string;
  /** فقط برای درخت — اگر موجودیت سلسله‌مراتبی باشد */
  parentValue?: string | null;
}

export type DeleteMode = 'restrict' | 'cascade' | 'promoteChildren';