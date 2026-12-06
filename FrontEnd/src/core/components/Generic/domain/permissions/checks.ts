import type { BaseEntity, PermissionedEntity } from '../../api/entities';
import type { ColumnDef } from '../columns/types';
import type { ResourcePermissions } from '../../api/types';

export type PermissionMode = 'off' | 'table' | 'row' | 'full';

export function canCreateResource(mode: PermissionMode, rp: ResourcePermissions | null): boolean {
  if (mode === 'off' || !rp) return true;
  return rp.canCreate;
}

export function canEditRow<T extends BaseEntity>(
  item: T,
  mode: PermissionMode,
  rp: ResourcePermissions | null,
): boolean {
  if (mode === 'off') return true;
  const rowPerms = (item as PermissionedEntity).permissions;
  if (mode === 'table') return rp ? rp.canUpdate : true;
  if (rp && !rp.canUpdate) return false;
  if (rowPerms && rowPerms.canEdit === false) return false;
  return true;
}

export function canDeleteRow<T extends BaseEntity>(
  item: T,
  mode: PermissionMode,
  rp: ResourcePermissions | null,
): boolean {
  if (mode === 'off') return true;
  const rowPerms = (item as PermissionedEntity).permissions;
  if (mode === 'table') return rp ? rp.canDelete : true;
  if (rp && !rp.canDelete) return false;
  if (rowPerms && rowPerms.canDelete === false) return false;
  return true;
}

export function canEditField<T extends BaseEntity>(
  item: T,
  col: ColumnDef<T>,
  mode: PermissionMode,
  rp: ResourcePermissions | null,
): boolean {
  if (!canEditRow(item, mode, rp)) return false;
  if (mode !== 'full') return true;
  const rowPerms = (item as PermissionedEntity).permissions;
  const fields = rowPerms?.fields;
  if (fields && fields[String(col.key)] === false) return false;
  return true;
}

/**
 * برای فرم ادیت: نگاشت fieldKey → canEdit برای هر فیلد رکورد جاری.
 */
export function buildFieldPermissions<T extends BaseEntity>(
  item: T | null,
  columns: ColumnDef<T>[],
  mode: PermissionMode,
  rp: ResourcePermissions | null,
): Record<string, boolean> | undefined {
  if (!item || mode !== 'full') return undefined;
  const rowPerms = (item as PermissionedEntity).permissions;
  if (!rowPerms?.fields) return undefined;
  const out: Record<string, boolean> = {};
  for (const col of columns) {
    const key = String(col.key);
    if (rowPerms.fields[key] === false) out[key] = false;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}