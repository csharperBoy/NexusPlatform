# Generic CRUD — Feature Index

نقشه‌ی قابلیت به فایل. هر فایل در ابتدا تگ `FEATURES · xxx` دارد.

---

## Table & Layout

| Feature                       | Files                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------- |
| `table-shell`                 | `ui/organisms/CrudTableShell.tsx`                                                               |
| `table-toolbar`               | `ui/organisms/CrudTableToolbar.tsx`                                                             |
| `page-shell`                  | `ui/organisms/CrudPageShell.tsx`                                                                |
| `sticky-headers` (vertical)   | `ui/organisms/CrudTableShell.tsx` (هر `<th>` `sticky; top: 0`)                                  |
| `sticky-columns` (horizontal) | `ui/organisms/CrudTableShell.tsx`, `ui/sticky.ts`, `ui/rows/FlatRow.tsx`, `ui/rows/TreeRow.tsx` |
| `column-filter-row`           | `ui/organisms/CrudTableShell.tsx` (داخل `<th>` هر ستون)                                         |
| `status-column`               | `ui/atoms/StatusBadge.tsx`, `ui/rows/*`                                                         |
| `pagination-ui`               | `ui/organisms/CrudPagination.tsx`                                                               |
| `empty-and-loading-states`    | `ui/organisms/CrudTableShell.tsx`                                                               |
| `infinite-scroll-trigger`     | `ui/organisms/CrudTableShell.tsx` (onScroll handler)                                            |

## Data & Pagination

| Feature                                          | Files                                                                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `data-slice`                                     | `slices/dataSlice.ts`                                                                                                 |
| `pagination-modes` (client/server/infinite/none) | `slices/dataSlice.ts`, `slices/paginationSlice.ts`, `templates/*`                                                     |
| `infinite-scroll`                                | `ui/organisms/CrudTableShell.tsx`, `slices/dataSlice.ts`                                                              |
| `sorting` (client + server)                      | `domain/sorting/sortItems.ts`, `slices/sortingSlice.ts`, `hooks/useCrudSorting.ts`, `ui/organisms/CrudTableShell.tsx` |
| `server-side-filters` (auto/manual)              | `types/serverFilters.ts`, `ui/molecules/CrudServerFilterBar.tsx`, `slices/filtersSlice.ts`                            |
| `client-filters` (global + column)               | `slices/filtersSlice.ts`, `domain/filters/matches.ts`, `hooks/useFilteredItems.ts`                                    |
| `refresh-button`                                 | `ui/molecules/CrudHeaderBar.tsx` (حذف شد → به Toolbar منتقل شد: `CrudTableToolbar`)                                   |

## Editing

| Feature                                  | Files                                                                                                    |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `cell-edit-mode` (open/locked)           | `slices/editingSlice.ts`, `ui/rows/*`, `templates/*`                                                     |
| `row-lock` (✏️ → ✓/✕)                    | `slices/editingSlice.ts`, `ui/rows/*`                                                                    |
| `inline-add` (row)                       | `slices/editingSlice.ts`, `hooks/useFilteredItems.ts`, `templates/*`                                     |
| `inline-edit`                            | `ui/atoms/CrudCell.tsx`, `slices/editingSlice.ts`                                                        |
| `readonly-rendering`                     | `ui/atoms/ReadonlyCell.tsx`                                                                              |
| `batch-save`                             | `slices/saveSlice.ts`, `domain/save/strategies/*`                                                        |
| `has-changes-tracking`                   | `domain/diff/modified.ts`, `hooks/useCrudChanges.ts`                                                     |
| `bulk-delete`                            | `slices/deleteSlice.ts`, `ui/organisms/CrudBulkDeleteModal.tsx`                                          |
| `row-double-click` (edit/view/auto/none) | `ui/rows/FlatRow.tsx`, `ui/rows/TreeRow.tsx`, `templates/*`                                              |
| `column-double-click` (modal)            | `domain/columns/types.ts` (`cellDoubleClickModal`), `ui/organisms/CrudCellContentModal.tsx`, `ui/rows/*` |
| `form-value-normalization`               | `domain/columns/normalize.ts`                                                                            |

## Form (Modal, Page, Inline)

| Feature                                 | Files                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `form-modal`                            | `ui/organisms/CrudFormModal.tsx`, `ui/molecules/GenericCrudForm.tsx`                                    |
| `form-page`                             | `ui/organisms/CrudFormPageShell.tsx`                                                                    |
| `form-presentation` (modal/page/inline) | `slices/formSlice.ts`, `templates/*`                                                                    |
| `view-mode`                             | `slices/formSlice.ts` (`openViewForm`), `ui/molecules/GenericCrudForm.tsx`, `ui/rows/*`                 |
| `custom-form-renderers`                 | `types/formRender.ts`, `ui/molecules/GenericCrudForm.tsx`, `templates/*`                                |
| `unsaved-changes-guard`                 | `hooks/useUnsavedChangesGuard.ts` (beforeunload), `ui/organisms/CrudNavigationBlocker.tsx` (useBlocker) |
| `relation-form-values`                  | `hooks/useRelationFormValues.ts`                                                                        |

## Permissions

| Feature                                 | Files                                                                                     |
| --------------------------------------- | ----------------------------------------------------------------------------------------- |
| `permission-modes` (off/table/row/full) | `domain/permissions/checks.ts`, `slices/permissionsSlice.ts`, `store/*`                   |
| `row-permissions`                       | `domain/permissions/checks.ts`, `ui/rows/*`                                               |
| `field-permissions`                     | `domain/permissions/checks.ts`, `ui/molecules/GenericCrudForm.tsx`, `ui/rows/*`           |
| `resource-permissions` (canCreate/etc)  | `api/types.ts`, `api/createCrudApi.ts` (permissionsFetcher), `slices/permissionsSlice.ts` |
| `permissions-fetcher`                   | `core/api/authPermissions.ts` (Authorization endpoint)                                    |

## Delete

| Feature                                  | Files                                                       |
| ---------------------------------------- | ----------------------------------------------------------- |
| `delete-confirmation`                    | `ui/organisms/CrudDeleteModal.tsx`, `slices/deleteSlice.ts` |
| `bulk-delete-confirmation`               | `ui/organisms/CrudBulkDeleteModal.tsx`                      |
| `delete-mode` (restrict/cascade/promote) | `api/entities.ts`, `api/createCrudApi.ts`                   |

## Tree (Hierarchical)

| Feature                                  | Files                                                               |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `tree-flatten`                           | `domain/tree/flatten.ts`, `hooks/useTreeRows.ts`                    |
| `tree-preorder` (for export)             | `domain/tree/preOrder.ts`                                           |
| `tree-drag-drop`                         | `domain/tree/drop.ts`, `slices/treeSlice.ts`, `ui/rows/TreeRow.tsx` |
| `tree-expand-collapse`                   | `slices/treeSlice.ts`, `ui/rows/TreeRow.tsx`                        |
| `tree-max-depth`                         | `domain/tree/depth.ts`, `slices/treeSlice.ts`                       |
| `tree-parent-resolution` (tempId → real) | `domain/save/strategies/tree.ts`, `domain/tree/topological.ts`      |
| `tree-root-drop-zone`                    | `ui/molecules/RootDropZone.tsx`                                     |
| `tree-inline-child-add`                  | `slices/treeSlice.ts`, `ui/rows/TreeRow.tsx`                        |

## Master-Detail

| Feature                  | Files                                   |
| ------------------------ | --------------------------------------- |
| `master-detail`          | `templates/GenericMasterDetailPage.tsx` |
| `master-detail-crud-api` | `api/createMasterDetailCrudApi.ts`      |
| `scoped-crud-api`        | `api/createScopedCrudApi.ts`            |

## Relations (M:N)

| Feature                             | Files                                                                                                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `relation-column`                   | `domain/columns/types.ts` (RelationColumnConfig), `ui/atoms/CrudCell.tsx`, `ui/atoms/ReadonlyCell.tsx`, `ui/atoms/FormField.tsx`                                                           |
| `relation-manager` (modal)          | `ui/organisms/CrudRelationManagerModal.tsx`                                                                                                                                                |
| `relation-mode` (modal/inline)      | `domain/columns/types.ts` (`mode`), `ui/rows/*`, `ui/atoms/RelationInlineField.tsx`, `ui/atoms/RelationModalField.tsx`                                                                     |
| `relation-direction` (rights/lefts) | `api/createAssociationApi.ts`, `hooks/useCrudRelationData.ts`, `hooks/useRelationFormValues.ts`, `ui/organisms/CrudRelationManagerModal.tsx`, `slices/formSlice.ts`, `slices/saveSlice.ts` |
| `association-api`                   | `api/createAssociationApi.ts` (`getRights/Lefts`, `getRightsBatch/LeftsBatch`, `getRightsFull/LeftsFull`, `syncRights/syncLefts`)                                                          |
| `use-crud-relation-data`            | `hooks/useCrudRelationData.ts`                                                                                                                                                             |

## Excel

| Feature                     | Files                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `excel-import`              | `domain/excel/parse.ts`, `domain/excel/matchHeaders.ts`, `domain/excel/applyFlat.ts`, `domain/excel/applyTree.ts`, `slices/excelSlice.ts`, `ui/organisms/CrudExcelToolbar.tsx` |
| `excel-export`              | `domain/excel/export.ts`, `slices/excelSlice.ts`, `ui/organisms/CrudExcelToolbar.tsx`                                                                                          |
| `excel-template`            | `domain/excel/template.ts`, `slices/excelSlice.ts`, `ui/organisms/CrudExcelToolbar.tsx`                                                                                        |
| `excel-parent-column`       | `domain/excel/export.ts` (parentHeader), `domain/excel/applyTree.ts` (resolveTreeParents)                                                                                      |
| `excel-relation-columns`    | `domain/excel/export.ts` (cellToString relation), `domain/excel/applyFlat.ts` (convertCellValue relation), `domain/excel/export.ts` (enrichItemsForExport)                     |
| `excel-no-change-detection` | `domain/excel/applyFlat.ts` (sameDateOnly, sameIdSet), `domain/excel/applyFlat.ts` (currentRelations)                                                                          |

## Dates

| Feature                | Files                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `persian-date-picker`  | `ui/molecules/PersianDatePicker.tsx`                                                                         |
| `persian-date-display` | `domain/utils/jalaliDate.ts`, `ui/atoms/ReadonlyCell.tsx`, `ui/atoms/CrudCell.tsx`, `ui/atoms/FormField.tsx` |

## Text

| Feature                      | Files                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `persian-text-normalization` | `domain/utils/normalizeText.ts`, `domain/filters/matches.ts`, `domain/columns/resolveOptions.ts` |

## API & Networking

| Feature                      | Files                                                                                   |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `crud-api-factory`           | `api/createCrudApi.ts`                                                                  |
| `offline-queue`              | `api/createCrudApi.ts` (detect `_isOfflineQueued`), `core/api/offlineQueue.ts`          |
| `api-response-normalization` | `api/createCrudApi.ts` (camelCase/PascalCase)                                           |
| `selection-lists`            | `slices/selectionListsSlice.ts`, `store/*`                                              |
| `data-router-migration`      | `main.tsx` (createBrowserRouter), `ui/organisms/CrudNavigationBlocker.tsx` (useBlocker) |

## Columns & Cells

| Feature                                                                                     | Files                                             |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `column-defs`                                                                               | `domain/columns/types.ts`                         |
| `column-options` (static/dynamic)                                                           | `domain/columns/resolveOptions.ts`                |
| `column-search-text`                                                                        | `domain/columns/searchText.ts`                    |
| `column-value-normalization`                                                                | `domain/columns/normalize.ts`                     |
| `column-types` (text/number/select/multi-select/taginput/date/boolean/tree-select/relation) | `ui/atoms/CrudCell.tsx`, `ui/atoms/FormField.tsx` |
| `hidden-columns` (hideInTable)                                                              | `domain/columns/types.ts`, `templates/*`          |
| `cell-edit-modes` (`editable`, `editableInAdd`, `editableInEdit`)                           | `domain/columns/types.ts`                         |

## Searchable Selects

| Feature                   | Files                                                                         |
| ------------------------- | ----------------------------------------------------------------------------- |
| `searchable-select`       | `core/components/Selection/SearchableSelect.tsx`                              |
| `searchable-multi-select` | `core/components/Selection/SearchableMultiSelect.tsx`                         |
| `portal-dropdown`         | `core/components/Selection/computeDropdownPosition.ts`                        |
| `keyboard-navigation`     | `core/components/Selection/SearchableSelect.tsx`                              |
| `tree-multi-select`       | `core/components/Selection/SearchableMultiSelect.tsx` (auto-detect tree mode) |
| `disabled-and-canDelete`  | `core/components/Selection/SearchableMultiSelect.tsx`                         |
