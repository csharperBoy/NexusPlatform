//src/core/components/crud/components/GenericCrudPage.tsx
import React, { useMemo } from "react";
import {
  GenericColumnDef,
  TableClassNames,
  UseGenericCrudOptions,
} from "../types";
import { useGenericCrud } from "../hooks/useGenericCrud";
import { GenericAddModal } from "./GenericAddModal";
import { SearchableMultiSelect } from "../../Selection/SearchableMultiSelect";
import { TagInput } from "../../Input/TagInput";
import { BaseEntity } from "@/core/models/BaseEntity";

type StickySide = "left" | "right";
type StickyInfo = { side: StickySide; offset: number };
interface StickyLayout {
  byKey: Record<string, StickyInfo>;
  action?: StickyInfo;
}

/* ─────────────────────────── Default classes ─────────────────────────── */

const DEFAULT_CLASSES: Required<TableClassNames> = {
  wrapper:
    "overflow-x-auto rounded-lg border border-gray-200 shadow-sm dark:border-gray-700 w-full max-w-full min-w-0 [contain:inline-size]",
  table: "text-right text-sm text-gray-700 dark:text-gray-300",
  thead: "bg-gray-50 text-xs text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  th: "p-3",
  thAction: "p-3 text-center",
  filterInput:
    "w-full rounded border border-gray-300 p-1 text-xs font-normal dark:border-gray-600 dark:bg-gray-800 dark:text-white",
  tbody: "divide-y divide-gray-200 dark:divide-gray-700",
  tr: "group hover:bg-gray-50 dark:hover:bg-gray-800/50",
  td: "p-2",
  tdAction: "p-2 text-center",
  tdEmpty: "p-4 text-center",
  stickyTh: "bg-inherit",
  stickyTd: "bg-inherit",
  deleteButton:
    "rounded p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30",
};

interface GenericCrudPageProps<T extends BaseEntity, TCreateCmd, TUpdateCmd> {
  title: string;
  columns: GenericColumnDef<T>[];
  crudOptions: UseGenericCrudOptions<T, TCreateCmd, TUpdateCmd>;
}

export function GenericCrudPage<T extends BaseEntity, TCreateCmd, TUpdateCmd>({
  title,
  columns,
  crudOptions,
}: GenericCrudPageProps<T, TCreateCmd, TUpdateCmd>) {
  const crud = useGenericCrud<T, TCreateCmd, TUpdateCmd>({
    ...crudOptions,
    columns,
  });

  const { tableFeatures, pageFeatures } = crudOptions;

  /* ─── Configurable classes (defaults + user overrides) ─── */
  const classes: Required<TableClassNames> = {
    ...DEFAULT_CLASSES,
    ...(tableFeatures?.classNames ?? {}),
  };

  /* ─── Feature flags ─── */
  const showSearch = tableFeatures?.enableSearch !== false;
  const showColumnFilter = tableFeatures?.enableColumnFilter !== false;
  const showDeleteAction = tableFeatures?.enableDelete !== false;
  const showAddButton = pageFeatures?.enableAdd !== false;
  const showActionColumn = tableFeatures?.enableDelete !== false;
  const horizontalScroll = tableFeatures?.horizontalScroll === true;

  /* ─── Sticky layout ─── */
  const stickyLayout = useMemo<StickyLayout | null>(() => {
    const anyColumnSticky = columns.some((c) => c.sticky);
    const actionSticky = tableFeatures?.stickyAction;
    if (!anyColumnSticky && !actionSticky) return null;

    const isRtl =
      typeof document === "undefined" ||
      document.documentElement.dir === "rtl" ||
      document.documentElement.dir === "";

    const allItems: Array<{ key: string; sticky?: StickySide; width: number }> = [
      ...columns.map((c) => ({
        key: String(c.key),
        sticky: c.sticky,
        width: c.stickyWidth ?? 120,
      })),
      ...(actionSticky
        ? [
            {
              key: "__action__",
              sticky: actionSticky,
              width: tableFeatures?.stickyActionWidth ?? 100,
            },
          ]
        : []),
    ];

    const byKey: Record<string, StickyInfo> = {};

    let leftOffset = 0;
    const leftItems = isRtl ? [...allItems].reverse() : allItems;
    for (const item of leftItems) {
      if (item.sticky === "left") {
        byKey[item.key] = { side: "left", offset: leftOffset };
        leftOffset += item.width;
      }
    }

    let rightOffset = 0;
    const rightItems = isRtl ? allItems : [...allItems].reverse();
    for (const item of rightItems) {
      if (item.sticky === "right") {
        byKey[item.key] = { side: "right", offset: rightOffset };
        rightOffset += item.width;
      }
    }

    return { byKey, action: byKey["__action__"] };
  }, [columns, tableFeatures?.stickyAction, tableFeatures?.stickyActionWidth]);

  const stickyCellStyle = (
    info: StickyInfo,
    zIndex: number,
  ): React.CSSProperties =>
    info.side === "left"
      ? { position: "sticky", left: `${info.offset}px`, zIndex }
      : { position: "sticky", right: `${info.offset}px`, zIndex };

  const tableClassName = `${classes.table} ${
    horizontalScroll ? "min-w-max w-full" : "w-full"
  }`;

  return (
    <div className="space-y-4 p-6">
      {/* Header & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
          {title}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {crud.hasChanges && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
              {crud.modifiedCount} رکورد تغییر یافته
            </span>
          )}

          <button
            onClick={() => crud.handleSaveAll()}
            disabled={!crud.hasChanges || crud.saving}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {crud.saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
          </button>

          {showAddButton && (
            <button
              onClick={() => crud.setIsAddModalOpen(true)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              افزودن جدید
            </button>
          )}
        </div>
      </div>

      {/* Global Search Input */}
      {showSearch && (
        <div className="max-w-md">
          <input
            type="text"
            placeholder="جستجوی کلی..."
            value={crud.globalSearch}
            onChange={(e) => crud.setGlobalSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
        </div>
      )}

      {/* Data Table */}
      <div className={classes.wrapper}>
        <table className={tableClassName}>
          <thead className={classes.thead}>
            <tr>
              {columns.map((col) => {
                const stickyInfo = stickyLayout?.byKey[String(col.key)];

                return (
                  <th
                    key={String(col.key)}
                    className={`${classes.th} ${
                      stickyInfo ? classes.stickyTh : ""
                    }`}
                    style={{
                      ...(col.minWidth
                        ? { minWidth: `${col.minWidth}px` }
                        : {}),
                      ...(stickyInfo ? stickyCellStyle(stickyInfo, 10) : {}),
                    }}
                  >
                    <div className="flex flex-col gap-2">
                      <span>{col.label}</span>
                      {showColumnFilter && (
                        <input
                          type="text"
                          placeholder="فیلتر..."
                          value={crud.columnFilters[String(col.key)] || ""}
                          onChange={(e) =>
                            crud.setColumnFilters((prev) => ({
                              ...prev,
                              [String(col.key)]: e.target.value,
                            }))
                          }
                          className={classes.filterInput}
                        />
                      )}
                    </div>
                  </th>
                );
              })}
              {showActionColumn && (
                <th
                  className={`${classes.thAction} ${
                    stickyLayout?.action ? classes.stickyTh : ""
                  }`}
                  style={
                    stickyLayout?.action
                      ? stickyCellStyle(stickyLayout.action, 10)
                      : undefined
                  }
                >
                  عملیات
                </th>
              )}
            </tr>
          </thead>

          <tbody className={classes.tbody}>
            {crud.loading ? (
              <tr>
                <td
                  colSpan={columns.length + (showActionColumn ? 1 : 0)}
                  className={classes.tdEmpty}
                >
                  در حال بارگذاری داده‌ها...
                </td>
              </tr>
            ) : crud.items.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (showActionColumn ? 1 : 0)}
                  className={classes.tdEmpty}
                >
                  رکوردی یافت نشد.
                </td>
              </tr>
            ) : (
              crud.items.map((item) => (
                <tr key={item.id} className={classes.tr}>
                  {columns.map((col) => {
                    const key = col.key as keyof T;
                    const value = item[key];
                    const stickyInfo = stickyLayout?.byKey[String(key)];

                    const options = col.staticOptions
                      ? col.staticOptions
                      : col.selectionKey
                        ? crud.selectionLists[col.selectionKey] || []
                        : [];

                    return (
                      <td
                        key={String(key)}
                        className={`${classes.td} ${
                          col.noWrap ? "whitespace-nowrap" : ""
                        } ${stickyInfo ? classes.stickyTd : ""}`}
                        style={{
                          ...(col.minWidth
                            ? { minWidth: `${col.minWidth}px` }
                            : {}),
                          ...(stickyInfo
                            ? stickyCellStyle(stickyInfo, 5)
                            : {}),
                        }}
                      >
                        {col.editable !== false ? (
                          col.type === "select" ? (
                            <select
                              value={value == null ? "" : String(value)}
                              onChange={(e) =>
                                crud.handleFieldChange(
                                  item.id,
                                  key,
                                  e.target.value,
                                )
                              }
                              className="w-full rounded border border-gray-300 p-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            >
                              <option value="">انتخاب کنید...</option>
                              {options.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.display || opt.label}
                                </option>
                              ))}
                            </select>
                          ) : col.type === "multi-select" ? (
                            <SearchableMultiSelect
                              options={options}
                              value={
                                Array.isArray(value)
                                  ? (value as any[]).map((x) =>
                                      String(
                                        typeof x === "object" && x != null
                                          ? x.id
                                          : x,
                                      ),
                                    )
                                  : []
                              }
                              onChange={(selected) =>
                                crud.handleFieldChange(item.id, key, selected)
                              }
                            />
                          ) : col.type === "taginput" ? (
                            <TagInput
                              value={(value as string[]) || []}
                              onChange={(selected) =>
                                crud.handleFieldChange(item.id, key, selected)
                              }
                            />
                          ) : col.type === "boolean" ? (
                            <input
                              type="checkbox"
                              checked={!!value}
                              onChange={(e) =>
                                crud.handleFieldChange(
                                  item.id,
                                  key,
                                  e.target.checked,
                                )
                              }
                              className="h-4 w-4 rounded border-gray-300 text-blue-600"
                            />
                          ) : (
                            <input
                              type={col.type === "number" ? "number" : "text"}
                              value={value == null ? "" : String(value)}
                              dir={col.dir || "rtl"}
                              onChange={(e) =>
                                crud.handleFieldChange(
                                  item.id,
                                  key,
                                  e.target.value,
                                )
                              }
                              className={`w-full rounded border border-gray-300 p-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white ${
                                col.className || ""
                              }`}
                            />
                          )
                        ) : col.render ? (
                          col.render(value, item)
                        ) : (
                          <span dir={col.dir || "rtl"} className={col.className}>
                            {String(value ?? "")}
                          </span>
                        )}
                      </td>
                    );
                  })}

                  {showActionColumn && (
                    <td
                      className={`${classes.tdAction} ${
                        stickyLayout?.action ? classes.stickyTd : ""
                      }`}
                      style={
                        stickyLayout?.action
                          ? stickyCellStyle(stickyLayout.action, 5)
                          : undefined
                      }
                    >
                      {showDeleteAction && (
                        <button
                          onClick={() => crud.prepareDelete(item)}
                          className={classes.deleteButton}
                        >
                          حذف
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      <GenericAddModal
        isOpen={crud.isAddModalOpen}
        onClose={() => crud.setIsAddModalOpen(false)}
        onSubmit={crud.handleCreate}
        columns={columns}
        selectionLists={crud.selectionLists}
        saving={crud.saving}
      />

      {/* Delete Confirmation Modal */}
      {crud.deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800">
            <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">
              تایید حذف
            </h3>
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
              آیا از حذف این رکورد اطمینان دارید؟
            </p>

            {crud.deleteTarget.isModified && (
              <div className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                ⚠️ این رکورد دارای تغییرات ذخیره‌نشده است. با حذف آن،
                تغییرات نیز از دست خواهند رفت.
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                onClick={() => crud.setDeleteTarget(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300"
              >
                انصراف
              </button>
              <button
                onClick={() => crud.confirmDelete()}
                disabled={crud.saving}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {crud.saving ? "در حال حذف..." : "حذف قطعی"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}