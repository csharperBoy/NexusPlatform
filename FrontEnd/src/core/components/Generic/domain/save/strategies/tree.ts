import type { HierarchicalEntity } from '../../../api/entities';
import { sortByDependency } from '../../tree/topological';
import { emptySaveResult, SaveStrategy } from '../types';

export function createTreeSaveStrategy<
  TDto extends HierarchicalEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): SaveStrategy<TDto, TCreateCmd, TUpdateCmd, TSearchReq> {
  return async (ctx) => {
    const result = emptySaveResult();
    const itemsMap = new Map<string, TDto>();
    ctx.items.forEach((it) => itemsMap.set(it.id, it));

    const tempToReal = new Map<string, string>();

    if (ctx.newItemIds.size > 0) {
      const { order } = sortByDependency(ctx.items, ctx.newItemIds);
      const newItems = order
        .map((id) => itemsMap.get(id))
        .filter((it): it is TDto => !!it);

           const cmds = newItems.map((it) => {
        const base = ctx.mapToCreate
          ? ctx.mapToCreate(it)
          : (() => {
              const { id, ...rest } = it as any;
              return rest as TCreateCmd;
            })();
        return { ...(base as object), clientTempId: it.id };
      });

      const res = await ctx.api.batchCreate(cmds as TCreateCmd[], ctx.apiOptions);
      result.offlineQueued ||= res.offlineQueued;

      Object.entries(res.itemResults).forEach(([tempId, realId]) => {
        if (realId && realId !== tempId) tempToReal.set(tempId, realId);
      });

      result.createdCount = Object.values(res.itemResults).filter(Boolean).length;
      if (!res.succeeded) result.errors.push(...res.errors);
      Object.assign(result.itemErrors, res.itemErrors);
      result.itemResults = { ...res.itemResults };
      if (res.offlineQueued) return result;
    }

    if (ctx.modifiedIds.size > 0) {
      const modifiedItems = Array.from(ctx.modifiedIds)
        .map((id) => itemsMap.get(id))
        .filter((it): it is TDto => !!it);

      const cmds = modifiedItems.map((it) => {
        const base = ctx.mapToUpdate
          ? ctx.mapToUpdate(it)
          : ({ ...it } as unknown as TUpdateCmd);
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