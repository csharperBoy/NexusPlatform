import type { HierarchicalEntity } from '../../../api/entities';
import { sortByDependency } from '../../tree/topological';
import { emptySaveResult, SaveStrategy } from '../types';

/**
 * استراتژی ذخیره برای درخت.
 *
 * ترتیب:
 *   ۱. batchCreate با ترتیب توپولوژیک (والد قبل از فرزند)
 *      — هر آیتم با clientTempId ارسال می‌شود
 *      — بک‌اند در حلقه، parentIdهای tempId را با map حل می‌کند
 *   ۲. ساخت tempToReal از response
 *   ۳. batchUpdate با parentIdهای resolved شده (اگر والد جدید بود)
 *   ۴. batchDelete به ترتیب leaves-first (فرزند قبل از والد)
 *
 * ⚠️ اگر create به‌صورت offline queue شود، ادامه نمی‌دهیم:
 *    updateهایی که به والد جدید ارجاع می‌دهند، parentId واقعی ندارند.
 *    در این حالت، کاربر باید پس از آنلاین شدن، صفحه را reload کند.
 */
export function createTreeSaveStrategy<
  TDto extends HierarchicalEntity,
  TCreateCmd,
  TUpdateCmd,
>(): SaveStrategy<TDto, TCreateCmd, TUpdateCmd> {
  return async (ctx) => {
    const result = emptySaveResult();

    const itemsMap = new Map<string, TDto>();
    ctx.items.forEach((it) => itemsMap.set(ctx.getId(it), it));

    const tempToReal = new Map<string, string>();

    // ═══ ۱. Create (توپولوژیک) ═══
    if (ctx.newItemIds.size > 0) {
      const { order } = sortByDependency(ctx.items, ctx.newItemIds);

      const newItems = order
        .map((id) => itemsMap.get(id))
        .filter((it): it is TDto => !!it);

      const cmds = newItems.map((it) => {
        const base = ctx.mapToCreate
          ? ctx.mapToCreate(it)
          : (it as unknown as TCreateCmd);
        return { ...(base as object), clientTempId: ctx.getId(it) };
      });

      const res = await ctx.api.batchCreate(cmds as TCreateCmd[], ctx.apiOptions);

      result.offlineQueued ||= res.offlineQueued;

      // ساخت map از tempId → realId
      Object.entries(res.itemResults).forEach(([tempId, realId]) => {
        if (realId && realId !== tempId) tempToReal.set(tempId, realId);
      });

      result.createdCount = Object.values(res.itemResults).filter(Boolean).length;

      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);

      // اگر offline شد، هیچ update/delete بیشتر نمی‌فرستیم
      if (res.offlineQueued) return result;
    }

    // ═══ ۲. Update ═══
    if (ctx.modifiedIds.size > 0) {
      const modifiedItems = Array.from(ctx.modifiedIds)
        .map((id) => itemsMap.get(id))
        .filter((it): it is TDto => !!it);

      const cmds = modifiedItems.map((it) => {
        const base = ctx.mapToUpdate
          ? ctx.mapToUpdate(it)
          : ({ ...it } as unknown as TUpdateCmd);

        // اگر parentId فعلی به یک tempId اشاره می‌کند، به realId تبدیل کن
        const pid = it.parentId;
        if (pid && tempToReal.has(pid)) {
          return { ...(base as object), parentId: tempToReal.get(pid) };
        }
        return base;
      });

      const res = await ctx.api.batchUpdate(cmds as TUpdateCmd[], ctx.apiOptions);

      result.offlineQueued ||= res.offlineQueued;
      result.updatedCount = Object.values(res.itemResults).filter(Boolean).length;

      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);
    }

    // ═══ ۳. Delete (leaves-first) ═══
    if (ctx.deletedIds.size > 0) {
      const { order } = sortByDependency(ctx.items, ctx.deletedIds);
      const leavesFirst = [...order].reverse();

      const res = await ctx.api.batchDelete(leavesFirst, undefined, ctx.apiOptions);

      result.offlineQueued ||= res.offlineQueued;
      result.deletedCount = Object.values(res.itemResults).filter(Boolean).length;

      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);
    }

    return result;
  };
}