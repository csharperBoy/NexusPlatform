# Generic CRUD — Feature Index

نقشه‌ی قابلیت‌ها به فایل‌ها. برای پیدا کردن فایل‌های مربوط به یک قابلیت، از این فهرست استفاده کن.
هر فایل هم در ابتدای خودش تگ FEATURES دارد.

---

## Table & Layout

| Feature                       | Files                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------- |
| `table-shell`                 | `ui/organisms/CrudTableShell.tsx`                                                               |
| `sticky-headers` (vertical)   | `ui/organisms/CrudTableShell.tsx`                                                               |
| `sticky-columns` (horizontal) | `ui/organisms/CrudTableShell.tsx`, `ui/sticky.ts`, `ui/rows/FlatRow.tsx`, `ui/rows/TreeRow.tsx` |
| `column-filter-row`           | `ui/organisms/CrudTableShell.tsx`                                                               |
| `status-column`               | `ui/atoms/StatusBadge.tsx`, `ui/rows/FlatRow.tsx`, `ui/rows/TreeRow.tsx`                        |
| `pagination-ui`               | `ui/organisms/CrudPagination.tsx`                                                               |
| `empty-and-loading-states`    | `ui/organisms/CrudTableShell.tsx`                                                               |

## Data & Pagination

| Feature                                          | Files                                                                                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `data-slice`                                     | `slices/dataSlice.ts`                                                                                                          |
| `pagination-modes` (client/server/infinite/none) | `templates/GenericCrudPage.tsx`, `templates/GenericTreeCrudPage.tsx`, `slices/dataSlice.ts`, `slices/paginationSlice.ts`       |
| `infinite-scroll`                                | `ui/organisms/CrudTableShell.tsx`, `slices/dataSlice.ts`, `templates/GenericCrudPage.tsx`, `templates/GenericTreeCrudPage.tsx` |
| `server-side-filters`                            | `types/serverFilters.ts`, `ui/molecules/CrudServerFilterBar.tsx`, `slices/filtersSlice.ts`                                     |
| `client-filters` (global + column)               | `slices/filtersSlice.ts`, `domain/filters/matches.ts`, `hooks/useFilteredItems.ts`                                             |

## Editing

| Feature                        | Files                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `cell-edit-mode` (open/locked) | `slices/editingSlice.ts`, `ui/rows/FlatRow.tsx`, `ui/rows/TreeRow.tsx`, `templates/*` |
| `row-lock` (✏️ → ✓/✕)          | `slices/editingSlice.ts`, `ui/rows/FlatRow.tsx`, `ui/rows/TreeRow.tsx`                |
| `inline-add`                   | `slices/editingSlice.ts`, `hooks/useFilteredItems.ts`, `templates/*`                  |
| `inline-edit`                  | `ui/atoms/CrudCell.tsx`, `slices/editingSlice.ts`                                     |
| `readonly-rendering`           | `ui/atoms/ReadonlyCell.tsx`                                                           |
| `batch-save`                   | `slices/saveSlice.ts`, `domain/save/strategies/*`                                     |
| `has-changes-tracking`         | `domain/diff/modified.ts`, `hooks/useCrudChanges.ts`                                  |

## Form (Modal & Page)

| Feature                          | Files                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| `form-modal`                     | `ui/organisms/CrudFormModal.tsx`, `ui/molecules/GenericCrudForm.tsx`, `ui/atoms/FormField.tsx` |
| `form-page-shell`                | `ui/organisms/CrudFormPageShell.tsx`                                                           |
| `form-presentation` (modal/page) | `slices/formSlice.ts`, `templates/*`                                                           |

## Permissions

| Feature                                 | Files                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| `permission-modes` (off/table/row/full) | `domain/permissions/checks.ts`, `slices/permissionsSlice.ts`, `store/*`         |
| `row-permissions`                       | `domain/permissions/checks.ts`, `ui/rows/*`                                     |
| `field-permissions`                     | `domain/permissions/checks.ts`, `ui/rows/*`, `ui/molecules/GenericCrudForm.tsx` |
| `resource-permissions` (canCreate/etc)  | `api/types.ts`, `slices/permissionsSlice.ts`, `templates/*`                     |

## Delete

| Feature                                  | Files                                                       |
| ---------------------------------------- | ----------------------------------------------------------- |
| `delete-confirmation`                    | `ui/organisms/CrudDeleteModal.tsx`, `slices/deleteSlice.ts` |
| `delete-mode` (restrict/cascade/promote) | `api/entities.ts`, `api/createCrudApi.ts`                   |

## Tree (Hierarchical)

| Feature                                  | Files                                                                                                    |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `tree-flatten`                           | `domain/tree/flatten.ts`, `hooks/useTreeRows.ts`                                                         |
| `tree-drag-drop`                         | `domain/tree/drop.ts`, `slices/treeSlice.ts`, `ui/rows/TreeRow.tsx`, `templates/GenericTreeCrudPage.tsx` |
| `tree-expand-collapse`                   | `slices/treeSlice.ts`, `ui/rows/TreeRow.tsx`                                                             |
| `tree-max-depth`                         | `domain/tree/depth.ts`, `slices/treeSlice.ts`                                                            |
| `tree-parent-resolution` (tempId → real) | `domain/save/strategies/tree.ts`, `domain/tree/topological.ts`                                           |
| `tree-root-drop-zone`                    | `ui/molecules/RootDropZone.tsx`                                                                          |
| `tree-inline-child-add`                  | `slices/treeSlice.ts`, `ui/rows/TreeRow.tsx`                                                             |

## Date

| Feature                | Files                                                                          |
| ---------------------- | ------------------------------------------------------------------------------ |
| `persian-date-picker`  | `ui/molecules/PersianDatePicker.tsx`                                           |
| `persian-date-display` | `ui/atoms/ReadonlyCell.tsx`, `ui/atoms/CrudCell.tsx`, `ui/atoms/FormField.tsx` |

## API & Networking

| Feature                      | Files                                              |
| ---------------------------- | -------------------------------------------------- |
| `crud-api-factory`           | `api/createCrudApi.ts`                             |
| `offline-queue`              | `api/createCrudApi.ts`, `core/api/offlineQueue.ts` |
| `api-response-normalization` | `api/createCrudApi.ts`                             |
| `selection-lists`            | `slices/selectionListsSlice.ts`, `store/*`         |

## Columns & Cells

| Feature                                                    | Files                                                             |
| ---------------------------------------------------------- | ----------------------------------------------------------------- |
| `column-defs`                                              | `domain/columns/types.ts`                                         |
| `column-options` (static/dynamic)                          | `domain/columns/resolveOptions.ts`                                |
| `column-search-text`                                       | `domain/columns/searchText.ts`                                    |
| `column-value-normalization`                               | `domain/columns/normalize.ts`                                     |
| `column-types` (text/number/select/multi/tag/date/boolean) | `ui/atoms/CrudCell.tsx`, `ui/atoms/FormField.tsx`                 |
| `hidden-columns` (hideInTable)                             | `domain/columns/types.ts`, `templates/*`                          |
| `cell-edit-modes`                                          | `domain/columns/types.ts` (editable/editableInAdd/editableInEdit) |

## Searchable Selects

| Feature                   | Files                                                  |
| ------------------------- | ------------------------------------------------------ |
| `searchable-select`       | `core/components/Selection/SearchableSelect.tsx`       |
| `searchable-multi-select` | `core/components/Selection/SearchableMultiSelect.tsx`  |
| `portal-dropdown`         | `core/components/Selection/computeDropdownPosition.ts` |
| `keyboard-navigation`     | `core/components/Selection/SearchableSelect.tsx`       |

## Excel

| Feature          | Files                                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `excel-import`   | `domain/excel/parse.ts`, `domain/excel/applyFlat.ts`, `domain/excel/applyTree.ts`, `slices/excelSlice.ts`, `ui/organisms/CrudExcelToolbar.tsx` |
| `excel-export`   | `domain/excel/export.ts`, `slices/excelSlice.ts`, `ui/organisms/CrudExcelToolbar.tsx`                                                          |
| `excel-template` | `domain/excel/template.ts`, `slices/excelSlice.ts`, `ui/organisms/CrudExcelToolbar.tsx`                                                        |

## View & Double-Click

| Feature               | Files                                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `view-mode`           | `slices/types.ts` (FormMode), `slices/formSlice.ts` (openViewForm), `ui/molecules/GenericCrudForm.tsx`, `ui/organisms/CrudFormModal.tsx`, `ui/organisms/CrudFormPageShell.tsx`, `ui/rows/*` |
| `row-double-click`    | `ui/rows/FlatRow.tsx`, `ui/rows/TreeRow.tsx`, `templates/*`                                                                                                                                 |
| `column-double-click` | `domain/columns/types.ts` (cellDoubleClickModal), `ui/organisms/CrudCellContentModal.tsx`, `ui/rows/*`, `templates/*`                                                                       |

## Relations (Many-to-Many)

| Feature            | Files                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `relation-column`  | `domain/columns/types.ts` (RelationColumnConfig), `ui/atoms/CrudCell.tsx`, `ui/atoms/ReadonlyCell.tsx`, `ui/atoms/FormField.tsx` |
| `relation-manager` | `ui/organisms/CrudRelationManagerModal.tsx`, `ui/rows/FlatRow.tsx`, `ui/rows/TreeRow.tsx`, `templates/*`                         |
