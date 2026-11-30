import type { BaseEntity } from '../../../api/entities';
import { emptySaveResult, SaveStrategy } from '../types';

/**
 * استراتژی ذخیره برای جدول فلت.
 *
 * ترتیب:
 *   ۱. batchDelete (اول، تا اگر همان ID دوباره ایجاد نمی‌شود، تعارض نباشد)
 *   ۲. batchCreate (آیتم‌های جدید)
 *   ۳. batchUpdate (آیتم‌های تغییر‌یافته)
 *
 * نکته: در فلت، ترتیب بین create/update/delete عموماً اهمیت ندارد
 * چون آیدی‌ها مستقل‌اند. این ترتیب برای سازگاری با حالت‌های خاص (unique constraints) انتخاب شده.
 */
export function createFlatSaveStrategy<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
>(): SaveStrategy<TDto, TCreateCmd, TUpdateCmd> {
  return async (ctx) => {
    const result = emptySaveResult();

    const itemsMap = new Map<string, TDto>();
    ctx.items.forEach((it) => itemsMap.set(ctx.getId(it), it));

    // ۱. Delete
    if (ctx.deletedIds.size > 0) {
      const ids = Array.from(ctx.deletedIds);
      const res = await ctx.api.batchDelete(ids, undefined, ctx.apiOptions);

      result.offlineQueued ||= res.offlineQueued;
      result.deletedCount = Object.values(res.itemResults).filter(Boolean).length;

      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);
    }

    // ۲. Create
    if (ctx.newItemIds.size > 0) {
      const newItems = Array.from(ctx.newItemIds)
        .map((id) => itemsMap.get(id))
        .filter((it): it is TDto => !!it);

      const cmds = newItems.map((it) =>
        ctx.mapToCreate ? ctx.mapToCreate(it) : (it as unknown as TCreateCmd),
      );

      const res = await ctx.api.batchCreate(cmds, ctx.apiOptions);

      result.offlineQueued ||= res.offlineQueued;
      result.createdCount = Object.values(res.itemResults).filter(Boolean).length;

      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);
    }

    // ۳. Update
    if (ctx.modifiedIds.size > 0) {
      const modifiedItems = Array.from(ctx.modifiedIds)
        .map((id) => itemsMap.get(id))
        .filter((it): it is TDto => !!it);

      const cmds = modifiedItems.map((it) =>
        ctx.mapToUpdate ? ctx.mapToUpdate(it) : (it as unknown as TUpdateCmd),
      );

      const res = await ctx.api.batchUpdate(cmds, ctx.apiOptions);

      result.offlineQueued ||= res.offlineQueued;
      result.updatedCount = Object.values(res.itemResults).filter(Boolean).length;

      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);
    }

    return result;
  };
}