import type { BaseEntity } from '../../../api/entities';
import { emptySaveResult, SaveStrategy } from '../types';

export function createFlatSaveStrategy<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): SaveStrategy<TDto, TCreateCmd, TUpdateCmd, TSearchReq> {
  return async (ctx) => {
    const result = emptySaveResult();
    const itemsMap = new Map<string, TDto>();
    ctx.items.forEach((it) => itemsMap.set(it.id, it));

    if (ctx.deletedIds.size > 0) {
      const ids = Array.from(ctx.deletedIds);
      const res = await ctx.api.batchDelete(ids, undefined, ctx.apiOptions);
      result.offlineQueued ||= res.offlineQueued;
      result.deletedCount = Object.values(res.itemResults).filter(Boolean).length;
      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);
    }

       if (ctx.newItemIds.size > 0) {
      const newItems = Array.from(ctx.newItemIds)
        .map((id) => itemsMap.get(id))
        .filter((it): it is TDto => !!it);

      const cmds = newItems.map((it) => {
        if (ctx.mapToCreate) return ctx.mapToCreate(it);
        const { id, ...rest } = it as any;
        return rest as TCreateCmd;
      });

     const res = await ctx.api.batchCreate(cmds, ctx.apiOptions);
      result.offlineQueued ||= res.offlineQueued;
      result.createdCount = Object.values(res.itemResults).filter(Boolean).length;
      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);
      
      result.itemResults = { ...res.itemResults };
    }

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