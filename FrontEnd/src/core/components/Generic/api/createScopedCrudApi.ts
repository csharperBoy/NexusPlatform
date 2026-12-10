/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · scoped-crud-api, master-detail
 * LAYER    · api
 * ────────────────────────────────────────────────────────────
 */
import type { CrudApi, BatchCreateResponse, BatchUpdateResponse, BatchDeleteResponse, CreateResponse } from './types';
import type { CrudApiOptions } from './apiOptions';
import type { DeleteMode, SelectionListDto } from './entities';

export interface ScopedCrudApiConfig<TChild, TCreateCmd, TUpdateCmd> {
  /** API پایه‌ی فرزند (بدون scope) */
  childApi: CrudApi<TChild, TCreateCmd, TUpdateCmd>;

  /**
   * scope فعلی را برمی‌گرداند. اگر null → یعنی master انتخاب نشده.
   * مثلاً `() => masterIdRef.current ? { indicatorId: masterIdRef.current } : null`
   */
  getScope: () => Record<string, unknown> | null;

  /**
   * اگر true (پیش‌فرض)، وقتی scope null است، getList خالی برمی‌گرداند
   * (بدون درخواست به سرور).
   */
  blockWhenNoScope?: boolean;

  /**
   * scope را در create command تزریق می‌کند.
   * پیش‌فرض: `(cmd, scope) => ({ ...cmd, ...scope })`
   */
  enrichCreate?: (cmd: TCreateCmd, scope: Record<string, unknown>) => TCreateCmd;

  /**
   * scope را در batchCreate تزریق می‌کند.
   * پیش‌فرض: برای هر cmd، `enrichCreate` صدا زده می‌شود.
   */
  enrichBatchCreate?: (cmds: TCreateCmd[], scope: Record<string, unknown>) => TCreateCmd[];
}

export function createScopedCrudApi<TChild, TCreateCmd, TUpdateCmd>(
  config: ScopedCrudApiConfig<TChild, TCreateCmd, TUpdateCmd>,
): CrudApi<TChild, TCreateCmd, TUpdateCmd> {
  const {
    childApi,
    getScope,
    blockWhenNoScope = true,
    enrichCreate = (cmd, scope) => ({ ...(cmd as object), ...scope } as TCreateCmd),
    enrichBatchCreate = (cmds, scope) => cmds.map((c) => enrichCreate(c, scope)),
  } = config;

  const emptyList = async () => ({ items: [] as TChild[], totalCount: 0 });

  return {
        getList: async (params, opts) => {
      const scope = getScope();
      if (!scope) {
        if (blockWhenNoScope) return emptyList();
        return childApi.getList(params, opts);
      }
      return childApi.getList(
        {
          ...(params ?? {}),
          filters: { ...(params?.filters ?? {}), ...scope },
        },
        opts,
      );
    },

    search: childApi.search
      ? async (req, opts) => {
          const scope = getScope();
          if (!scope && blockWhenNoScope) return emptyList();
          if (!scope) return childApi.search!(req, opts);
          // merge scope into search request if it's a plain object
          const merged = (
            typeof req === 'object' && req !== null
              ? { ...req, ...scope }
              : req
          ) as typeof req;
          return childApi.search!(merged, opts);
        }
      : undefined,

    create: async (cmd, opts): Promise<CreateResponse> => {
      const scope = getScope();
      if (!scope) throw new Error('هیچ master انتخاب نشده است.');
      return childApi.create(enrichCreate(cmd, scope), opts);
    },

    batchCreate: async (cmds, opts): Promise<BatchCreateResponse> => {
      const scope = getScope();
      if (!scope) {
        return {
          succeeded: false,
          status: 'AllFailed',
          successMessages: [],
          errors: ['هیچ master انتخاب نشده است.'],
          itemResults: {},
          itemErrors: {},
          offlineQueued: false,
        };
      }
      return childApi.batchCreate(enrichBatchCreate(cmds, scope), opts);
    },

    update: (id, cmd, opts) => childApi.update(id, cmd, opts),
    batchUpdate: (cmds, opts) => childApi.batchUpdate(cmds, opts),
    delete: (id, mode, opts) => childApi.delete(id, mode, opts),
    batchDelete: (ids, mode, opts) => childApi.batchDelete(ids, mode, opts),

    getSelectionList: childApi.getSelectionList
      ? (opts) => childApi.getSelectionList!(opts)
      : undefined,

    getResourcePermissions: childApi.getResourcePermissions
      ? (opts) => childApi.getResourcePermissions!(opts)
      : undefined,
  };
}