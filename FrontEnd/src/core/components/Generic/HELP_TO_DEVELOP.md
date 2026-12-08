# راهنمای توسعه و پشتیبانی — Generic CRUD Component

این سند مرجع اصلی برای هر کسی است که می‌خواهد این کامپوننت را توسعه یا دیباگ کند.

---

## فهرست

1. [۵ دقیقه اول — اگر عجله داری](#۵-دقیقه-اول--اگر-عجله-داری)
2. [نقشه‌ی معماری](#نقشهی-معماری)
3. [قانون ۳ لایه](#قانون-۳-لایه)
4. [نقشه‌ی کامل فایل‌ها](#نقشهی-کامل-فایلها)
5. [جریان داده](#جریان-داده)
6. [۳ پرچم رفتاری](#۳-پرچم-رفتاری)
7. [Feature → File Index](#feature--file-index)
8. [باگ‌های رایج و جای جستجو](#باگهای-رایج-و-جای-جستجو)
9. [دستور‌پخت‌های توسعه](#دستورپختهای-توسعه)
10. [قواعد و آنتی‌پترن‌ها](#قواعد-و-آنتیپترنها)
11. [قرارداد بک‌اند](#قرارداد-بکاند)
12. [تست](#تست)
13. [محدودیت‌های فعلی](#محدودیتهای-فعلی)
14. [واژه‌نامه](#واژهنامه)

---

## ۵ دقیقه اول — اگر عجله داری

**اگر داده لود نمی‌شود** → `api/createCrudApi.ts` → `slices/dataSlice.ts` → `hooks/useCrudData.ts`

**اگر فرم ذخیره نمی‌کند** → `slices/formSlice.ts` (متد `submitForm` باید `api.create`/`api.update` صدا بزند)

**اگر save (دکمه پایین) کار نمی‌کند** → `domain/save/strategies/*.ts` + `slices/saveSlice.ts`

**اگر permission اعمال نمی‌شود** → `permissionMode` در `useXxxManagement.ts` + `domain/permissions/checks.ts`

**اگر درخت به‌هم ریخته** → `domain/tree/flatten.ts` + `slices/treeSlice.ts`

**اگر sticky کار نمی‌کند** → `ui/sticky.ts` + `ui/organisms/CrudTableShell.tsx` + `ui/rows/FlatRow.tsx`

**اگر فیلتر کار نمی‌کند** → `slices/filtersSlice.ts` + `domain/filters/matches.ts`

**اگر sort کار نمی‌کند** → `slices/sortingSlice.ts` + `domain/sorting/sortItems.ts`

**اگر صفحه‌بندی کار نمی‌کند** → `slices/dataSlice.ts` (در `fetchData`، `pageIndex`/`pageSize` درست فرستاده می‌شود؟) + `templates/GenericCrudPage.tsx` (effect روی `pageIndex`)

---

## نقشه‌ی معماری

```
┌──────────────────────────────────────────────────────────┐
│  Templates     (GenericCrudPage, GenericTreeCrudPage)    │  ← صفحه‌های نهایی
├──────────────────────────────────────────────────────────┤
│  UI            (Atoms, Molecules, Organisms, Rows)       │  ← فقط presentation
├──────────────────────────────────────────────────────────┤
│  Hooks         (useCrudData, useCrudEditing, ...)        │  ← پل بین store و UI
├──────────────────────────────────────────────────────────┤
│  Store         (createFlatStore, createTreeStore)        │  ← ترکیب sliceها
├──────────────────────────────────────────────────────────┤
│  Slices        (data, filters, editing, form, ...)       │  ← state هر قابلیت
├──────────────────────────────────────────────────────────┤
│  Domain        (columns, filters, tree, save, sorting)   │  ← منطق pure
├──────────────────────────────────────────────────────────┤
│  API           (createCrudApi, types, entities)          │  ← I/O
└──────────────────────────────────────────────────────────┘
```

**قاعده‌ی وابستگی**: هر لایه فقط به لایه‌های پایین‌تر وابسته است. برعکس هرگز.

---

## قانون ۳ لایه

**برای هر قابلیت، دنبال ۳ جا بگرد:**

| لایه | نقش | مثال (Sort) |
|---|---|---|
| **State** (`slices/*Slice.ts`) | وضعیت و actionها | `slices/sortingSlice.ts` |
| **Logic** (`domain/*`) | منطق خالص | `domain/sorting/sortItems.ts` |
| **UI** (`ui/*`, `hooks/*`) | نمایش و اتصال | `hooks/useCrudSorting.ts` + دکمه‌های sort در `CrudTableShell` |

**مثال**: Permission = ۳ فایل:

- State: `slices/permissionsSlice.ts`
- Logic: `domain/permissions/checks.ts`
- UI: `ui/rows/FlatRow.tsx` (چک می‌کند) + `hooks/useCrudPermissions.ts`

---

## نقشه‌ی کامل فایل‌ها

### `api/` — I/O

| فایل | مسئولیت |
|---|---|
| `entities.ts` | `BaseEntity`, `HierarchicalEntity`, `SelectionListDto`, `RecordPermissions`, `DeleteMode` |
| `apiOptions.ts` | `CrudApiOptions`, `OfflineStrategy` |
| `types.ts` | `CrudApi` interface, `BatchResponse`, `ResourcePermissions`, `CrudListParams` |
| `createCrudApi.ts` | Factory — endpoint URLs، normalize response، offline detect |
| `index.ts` | Barrel export |

### `domain/` — منطق خالص (بدون React، بدون I/O)

| فایل | مسئولیت |
|---|---|
| `columns/types.ts` | `ColumnDef<T>` — تعریف ستون |
| `columns/normalize.ts` | `normalizeValue(col, value)` |
| `columns/resolveOptions.ts` | `resolveColumnOptions`, `findOption`, `findOptionId` |
| `columns/searchText.ts` | `getColumnSearchText` (شامل تبدیل تاریخ) |
| `filters/matches.ts` | `matchesGlobalSearch`, `matchesColumnFilters`, `isAnyFilterActive` |
| `diff/modified.ts` | `computeModifiedIds`, `computeHasChanges` |
| `tree/hierarchy.ts` | `buildChildrenMap`, `isDescendant`, `findRoots` |
| `tree/depth.ts` | `computeDepthInfo`, `canPlaceChildAt` |
| `tree/flatten.ts` | `flattenTree` — درخت → آرایه خطی |
| `tree/topological.ts` | `sortByDependency` — برای batch create |
| `tree/drop.ts` | `canDrop` — بررسی drag&drop |
| `save/types.ts` | `SaveStrategy`, `SaveContext`, `SaveResult` |
| `save/strategies/flat.ts` | ذخیره‌ی فلت (create/update/delete) |
| `save/strategies/tree.ts` | ذخیره‌ی درخت (topological + temp→real) |
| `permissions/checks.ts` | `canCreateResource`, `canEditRow`, `canDeleteRow`, `canEditField`, `buildFieldPermissions` |
| `sorting/sortItems.ts` | `sortItems`, `buildSortComparator` |
| `utils/normalizeText.ts` | `normalizePersianText` (ي/ی، ك/ک، اعراب، ...) |
| `utils/jalaliDate.ts` | `isoToJalaliDisplay`, `toIsoDateString` |

### `slices/` — State

| فایل | مسئولیت |
|---|---|
| `types.ts` | همه‌ی interfaceهای slice + `ColumnDef` |
| `storeType.ts` | `CrudBaseState`, `FlatStoreState`, `TreeStoreState` |
| `dataSlice.ts` | `items`, `initialItems`, `totalCount`, `fetchData`, `loadMore`, `refresh` |
| `selectionListsSlice.ts` | `selectionLists` map |
| `filtersSlice.ts` | `globalSearch`, `columnFilters`, `serverFilterValues` |
| `editingSlice.ts` | `newItemIds`, `modifiedIds`, `deletedIds`, `editingRowId`, `addRowInline`, ... |
| `permissionsSlice.ts` | `resourcePermissions` |
| `selectionSlice.ts` | `selectedIds`, `lastSelectedId` |
| `deleteSlice.ts` | single + bulk delete |
| `saveSlice.ts` | `runSave()` (استراتژی می‌گیرد) |
| `paginationSlice.ts` | `pagination` state |
| `formSlice.ts` | `formMode`, `openAddForm`, `submitForm` (مستقیم به API) |
| `sortingSlice.ts` | `sortState`, `toggleSort` |
| `treeSlice.ts` | `expandedIds`, drag state، `addChild`, `discardNew` |

### `store/` — ترکیب

| فایل | مسئولیت |
|---|---|
| `CrudContext.ts` | Context — `StoreApi<unknown>` |
| `CrudProvider.tsx` | Provider wrapper |
| `useCrudStore.ts` | `useStore(store, selector)` |
| `createFlatStore.ts` | Factory برای فلت — همه‌ی sliceها را ترکیب می‌کند |
| `createTreeStore.ts` | Factory برای درخت — `createTreeSlice` هم اضافه |
| `index.ts` | Barrel |

### `hooks/` — پل UI ↔ Store

| فایل | مسئولیت |
|---|---|
| `useCrudData.ts` | items, isLoading, hasMore, pagination, refresh |
| `useFilteredItems.ts` | filter + sort + client-paginate |
| `useTreeRows.ts` | flatten tree + filter + sort |
| `useCrudEditing.ts` | newItemIds, setField, openRowEdit, ... |
| `useCrudFilters.ts` | globalSearch, columnFilters, serverFilters |
| `useCrudSelection.ts` | selectedIds, toggle, range |
| `useCrudDelete.ts` | single + bulk delete state |
| `useCrudSave.ts` | saving, runSave, error, success |
| `useCrudPagination.ts` | pagination state |
| `useCrudSelectionLists.ts` | selectionLists map |
| `useCrudForm.ts` | form state (open, target, submit) |
| `useCrudPermissions.ts` | resourcePermissions |
| `useCrudChanges.ts` | hasChanges, counts |
| `useCrudSorting.ts` | sortState, toggleSort |
| `useUnsavedChangesGuard.ts` | beforeunload |

### `ui/atoms/`

| فایل | مسئولیت |
|---|---|
| `CrudCell.tsx` | رندر سلول editable (بر اساس `col.type`) |
| `ReadonlyCell.tsx` | رندر سلول readonly (شامل تاریخ شمسی) |
| `FormField.tsx` | رندر فیلد فرم (بر اساس `col.type`) |
| `StatusBadge.tsx` | نشانگر «جدید» / «تغییر یافته» |

### `ui/molecules/`

| فایل | مسئولیت |
|---|---|
| `GenericCrudForm.tsx` | فرم کامل از `columns` |
| `CrudHeaderBar.tsx` | هدر صفحه + دکمه‌ها (save, refresh, bulk delete, add) |
| `CrudSearchBar.tsx` | جستجوی سراسری |
| `CrudServerFilterBar.tsx` | فیلترهای سرور (auto/manual) |
| `CrudBanners.tsx` | error + success |
| `RootDropZone.tsx` | drop zone ریشه درخت |
| `PersianDatePicker.tsx` | DatePicker شمسی |

### `ui/organisms/`

| فایل | مسئولیت |
|---|---|
| `CrudPageShell.tsx` | **قالب کلی صفحه** — header + search + filters + table + footer + modals |
| `CrudTableShell.tsx` | جدول + thead + sticky + sort + infinite scroll |
| `CrudFormModal.tsx` | مودال فرم (با `formBody` برای سطح ۱) |
| `CrudFormPageShell.tsx` | صفحه‌ی فرم (با back button) |
| `CrudDeleteModal.tsx` | modal حذف تکی |
| `CrudBulkDeleteModal.tsx` | modal حذف گروهی |
| `CrudPagination.tsx` | کنترل‌های صفحه |
| `CrudNavigationBlocker.tsx` | modal «تغییرات ذخیره‌نشده» برای ناوبری |
| `CrudUnsavedChangesModal.tsx` | UI modal |

### `ui/rows/`

| فایل | مسئولیت |
|---|---|
| `FlatRow.tsx` | ردیف جدول فلت — شامل inline edit، row lock، permission |
| `TreeRow.tsx` | ردیف درخت — همان + indent + expand + add-child |

### `ui/`

| فایل | مسئولیت |
|---|---|
| `sticky.ts` | `computeStickyLayout`, `stickyCellStyle` (horizontal) |

### `templates/`

| فایل | مسئولیت |
|---|---|
| `GenericCrudPage.tsx` | Orchestrator فلت — state + CrudPageShell |
| `GenericTreeCrudPage.tsx` | Orchestrator درخت — state + CrudPageShell |

### `types/`

| فایل | مسئولیت |
|---|---|
| `serverFilters.ts` | `ServerFilterDef`, `ServerFilterType` |
| `formRender.ts` | `FormRenderContext`, `FormRenderer` |

---

## جریان داده

### سناریو ۱: بارگذاری اولیه

```
CrudPageShell (mount)
  → store factory autoFetch → fetchData()
    → api.getList({filters, pagination})
      → axiosClient (interceptors, offline)
        → Backend /GetList
    → dataSlice: set items, initialItems, totalCount
  → useCrudData hook (subscription) → re-render
  → CrudTableShell → FlatRow/TreeRow → CrudCell
```

### سناریو ۲: ویرایش inline + Save

```
کاربر سلول را ویرایش می‌کند
  → CrudCell.onChange
    → setField (editingSlice) → items عوض می‌شود
    → subscription در store factory: computeModifiedIds
      → modifiedIds Set عوض می‌شود
    → badge «N تغییر» ظاهر می‌شود

کاربر «ذخیره تغییرات» می‌زند
  → runSave (saveSlice)
    → SaveStrategy(ctx) — flat یا tree
      → api.batchCreate / batchUpdate / batchDelete
    → fetchData() (reload)
  → successMessage نمایش داده می‌شود
```

### سناریو ۳: افزودن از مودال

```
کاربر «افزودن جدید» می‌زند
  → openAddForm (formSlice) → formMode: 'add'
  → CrudFormModal باز می‌شود
  → GenericCrudForm (or custom renderForm)

کاربر submit می‌زند
  → GenericCrudForm.onSubmit(data) → normalize
    → submitForm (formSlice) → api.create (مستقیم به سرور)
      → response: { id, offlineQueued }
    → items و initialItems به‌روزرسانی
    → successMessage
```

### سناریو ۴: افزودن inline (درون‌جدولی)

```
کاربر «افزودن درون‌جدولی» می‌زند
  → addRowInline (editingSlice)
    → tempId ساخته می‌شود
    → items: [draft, ...items] + newItemIds.add(tempId)

کاربر فیلدها را پر می‌کند
  → setField(...)

کاربر «ذخیره تغییرات» می‌زند
  → runSave → SaveStrategy → batchCreate (با clientTempId)
    → درخت: topological + temp→real
```

### سناریو ۵: permission

```
store factory → fetchResourcePermissions()
  → resourcePermissions: ResourcePermissions

FlatRow/TreeRow:
  → canEditRow(item, mode, resourcePermissions)
    → اگر false: ✏️ disabled
  → canEditField(item, col, mode, resourcePermissions)
    → اگر false: ReadonlyCell به‌جای CrudCell
```

---

## ۳ پرچم رفتاری

این سه پرچم در `pageFeatures` و `storeConfig` بیشترین تغییر را در رفتار می‌دهند:

### ۱. `permissionMode` (در `storeConfig`)

```typescript
permissionMode: 'off' | 'table' | 'row' | 'full'
```

| مقدار | اثر |
|---|---|
| `'off'` | بدون permission (همیشه مجاز) |
| `'table'` | فقط resource-level (`canCreate/Update/Delete`) |
| `'row'` | + per-row (`item.permissions.canEdit/canDelete`) |
| `'full'` | + field-level (`item.permissions.fields[key] === false`) |

**جای اعمال**: `domain/permissions/checks.ts`

### ۲. `paginationMode` (در `pageFeatures`)

```typescript
paginationMode: 'client' | 'server' | 'infinite' | 'none'
```

| مقدار | رفتار |
|---|---|
| `'client'` | یک fetch، paginate/sort/filter در مرورگر |
| `'server'` | هر صفحه fetch جدا، sort/filter به سرور |
| `'infinite'` | مثل server ولی append به‌جای replace |
| `'none'` | یک fetch، همه چیز |

**جای اعمال**: `slices/dataSlice.ts` (`fetchData`, `loadMore`) + `GenericCrudPage` effect.

### ۳. `cellEditMode` (در `pageFeatures`)

```typescript
cellEditMode: 'open' | 'locked'
```

| مقدار | رفتار |
|---|---|
| `'open'` | همه‌ی سلول‌ها مستقیم editable |
| `'locked'` | سلول‌ها readonly، تا ✏️ بزنی → باز می‌شود → ✓/✕ |

**جای اعمال**: `slices/editingSlice.ts` (`editingRowId`) + `ui/rows/FlatRow.tsx`.

### ۴ پرچم مرتبط دیگر

```typescript
addPresentation: 'modal' | 'inline' | 'page'   // نحوه‌ی افزودن
editPresentation: 'modal' | 'inline' | 'page'  // نحوه‌ی ویرایش
serverFilterMode: 'auto' | 'manual'             // فیلتر فوری یا با دکمه
```

---

## Feature → File Index

جدول کامل‌تر در `FEATURES.md` موجود است. اما خلاصه‌ی مهم‌ترین‌ها:

| قابلیت | فایل‌های اصلی |
|---|---|
| **جدول** | `ui/organisms/CrudTableShell.tsx` |
| **ردیف فلت** | `ui/rows/FlatRow.tsx` |
| **ردیف درخت** | `ui/rows/TreeRow.tsx` |
| **مودال/صفحه/Inline** | `slices/formSlice.ts` + `templates/*` |
| **ذخیره** | `slices/saveSlice.ts` + `domain/save/strategies/*` |
| **Permission** | `domain/permissions/checks.ts` + `slices/permissionsSlice.ts` |
| **فیلتر client** | `domain/filters/matches.ts` + `slices/filtersSlice.ts` |
| **فیلتر server** | `ui/molecules/CrudServerFilterBar.tsx` + `slices/filtersSlice.ts` |
| **Sort** | `domain/sorting/sortItems.ts` + `slices/sortingSlice.ts` |
| **صفحه‌بندی** | `slices/dataSlice.ts` + `slices/paginationSlice.ts` |
| **درگ‌واِدراپ** | `slices/treeSlice.ts` + `domain/tree/drop.ts` |
| **Expand/Collapse** | `slices/treeSlice.ts` + `ui/rows/TreeRow.tsx` |
| **sticky ستون‌ها** | `ui/sticky.ts` + `CrudTableShell` + `FlatRow`/`TreeRow` |
| **sticky هدر (vertical)** | `CrudTableShell.tsx` (هر `<th>` `position: sticky; top: 0`) |
| **تاریخ شمسی (نمایش)** | `domain/utils/jalaliDate.ts` + `ReadonlyCell` |
| **تاریخ شمسی (فرم)** | `ui/molecules/PersianDatePicker.tsx` |
| **نرمال‌سازی متن فارسی** | `domain/utils/normalizeText.ts` + `domain/filters/matches.ts` |
| **حذف تکی** | `slices/deleteSlice.ts` + `CrudDeleteModal` |
| **حذف گروهی** | `slices/deleteSlice.ts` + `CrudBulkDeleteModal` |
| **Unsaved guard** | `hooks/useUnsavedChangesGuard.ts` + `ui/organisms/CrudNavigationBlocker.tsx` |
| **Custom form** | `types/formRender.ts` + `CUSTOM_FORMS.md` |

---

## باگ‌های رایج و جای جستجو

### جدول خالی یا در حال بارگذاری گیر کرده

۱. `api/createCrudApi.ts` — URL درست؟ (`apiPrefix + resourcePath`)
۲. `slices/dataSlice.ts` — `fetchData` خطا را log می‌کند؟
۳. Network tab — پاسخ بک‌اند `{items, totalCount}` است؟
۴. `hooks/useFilteredItems.ts` — filter/sort چیزی را حذف نمی‌کند؟

### فرم ذخیره نمی‌کند (به جدول اضافه می‌شود ولی سرور نمی‌رود)

`slices/formSlice.ts` — متد `submitForm` باید `api.create` یا `api.update` صدا بزند (نه فقط `set items`).

### دکمه «ذخیره تغییرات» کار نمی‌کند

۱. `domain/save/strategies/flat.ts` یا `tree.ts` — منطق درست؟
۲. `slices/saveSlice.ts` — `runSave` صدا زده می‌شود؟
۳. `hooks/useCrudChanges.ts` — `hasChanges` درست محاسبه می‌شود؟

### Permission اعمال نمی‌شود

۱. `useXxxManagement.ts` — `permissionMode` صریح ست شده؟
۲. `domain/permissions/checks.ts` — منطق درست؟
۳. `ui/rows/FlatRow.tsx` — `canEditRow`/`canEditField` صدا زده می‌شود؟

### درخت به‌هم ریخته

۱. `domain/tree/flatten.ts` — `expandedIds`، `matchesFilter` درست؟
۲. `slices/treeSlice.ts` — `moveNodes` درست؟
۳. `domain/tree/hierarchy.ts` — `buildChildrenMap` به‌درستی parentId را resolve می‌کند؟

### save درخت با والد temp خطا می‌دهد

- فرانت: `domain/save/strategies/tree.ts` — `sortByDependency` (topological order)
- بک‌اند: `CreateCategoryCommand` باید `ParentId: string?` باشد (نه `Guid?`) + `clientTempId` دریافت + `itemResults` برگرداند

### sticky کار نمی‌کند

- `ui/sticky.ts` — `computeStickyLayout` درست؟
- `CrudTableShell` — `<th>` `position: sticky` دارد؟
- `FlatRow`/`TreeRow` — `<td>` sticky، `bg` سالید دارد؟

### فیلتر کار نمی‌کند

- client: `domain/filters/matches.ts` — منطق
- server: `slices/filtersSlice.ts` — `setServerFilter` بعد از تغییر fetch می‌زند؟
- `ui/molecules/CrudServerFilterBar.tsx` — `mode='auto'` یا `'manual'`؟

### sort کار نمی‌کند

- client: `domain/sorting/sortItems.ts` + `useFilteredItems`
- server: `slices/sortingSlice.ts` — `setSort` بعد از تغییر `fetchData` صدا می‌زند؟
- بک‌اند: `GetList` باید `sortBy` + `sortDirection` را بفهمد

### صفحه‌بندی کار نمی‌کند

- `slices/dataSlice.ts` — در `fetchData`، `pageIndex` فعلی می‌رود یا ریست می‌شود؟
- `GenericCrudPage.tsx` — effect روی `[pageIndex, pageSize]` هست؟
- `paginationMode` روی `'server'` است؟

### تاریخ شمسی نمایش داده نمی‌شود

- `domain/utils/jalaliDate.ts` — `isoToJalaliDisplay` درست؟
- `ReadonlyCell.tsx` — برای `col.type === 'date'` صدا زده می‌شود؟
- `PersianDatePicker.tsx` — value ISO است؟

### جستجو با حرف «ی» کار نمی‌کند

- `domain/utils/normalizeText.ts` — نرمال‌سازی اعمال می‌شود؟
- `domain/filters/matches.ts` — **هر دو طرف** (haystack و needle) نرمال می‌شوند؟

### Unsaved guard کار نمی‌کند

- `hooks/useUnsavedChangesGuard.ts` — `beforeunload` برای بستن تب
- `ui/organisms/CrudNavigationBlocker.tsx` — `useBlocker` برای ناوبری داخلی
- **پیش‌نیاز**: اپ باید در `createBrowserRouter` + `RouterProvider` باشد

---

## دستور‌پخت‌های توسعه

### 🍳 افزودن نوع ستون جدید (مثلاً `time`)

**۱. `domain/columns/types.ts`**
```typescript
export type ColumnType = 'text' | ... | 'time';
```

**۲. `domain/columns/normalize.ts`**
اگر نیاز به normalize دارد (مثلاً `HH:mm` → ثانیه):
```typescript
if (valueType === 'number') { ... }
```

**۳. `domain/columns/searchText.ts`**
اگر format خاصی برای جستجو دارد:
```typescript
if (col.type === 'time') return String(raw);
```

**۴. `ui/atoms/CrudCell.tsx`**
```typescript
if (col.type === 'time') {
  return <input type="time" ... />;
}
```

**۵. `ui/atoms/ReadonlyCell.tsx`**
```typescript
if (col.type === 'time') {
  return <span>{String(raw)}</span>;
}
```

**۶. `ui/atoms/FormField.tsx`**
```typescript
if (col.type === 'time') {
  return <input type="time" ... />;
}
```

**۷. تست**: یک ستون با `type: 'time'` در یک صفحه.

---

### 🍳 افزودن server filter جدید

فقط در صفحه، در `pageFeatures`:

```typescript
serverFilterDefs: [
  {
    key: 'type',
    label: 'نوع',
    type: 'select',
    staticOptions: typeOptions,
  },
  // ← جدید:
  {
    key: 'isCurrent',
    label: 'فعال؟',
    type: 'boolean',
  },
]
```

**Backend**: `GetListQuery` فیلد جدید + `IndicatorSearchSpec` فیلتر جدید.

**بدون تغییر در Generic** — مگر نوع فیلتر جدیدی (مثل `date-range`) بخواهی → `ui/molecules/CrudServerFilterBar.tsx` (بخش `FilterField`).

---

### 🍳 افزودن قابلیت جدید (مثلاً Export)

**۱. State** — اگر نیاز به state دارد، در `slices/types.ts` + یک slice جدید.

**۲. Logic** — اگر منطق pure دارد، در `domain/`.

**۳. UI** — یک کامپوننت در `ui/molecules/` یا `ui/organisms/`.

**۴. Slot** — اگر slot موجود است (مثل `searchBarExtras`)، در `CrudPageShell` استفاده کن. وگرنه slot جدید اضافه کن.

**۵. Template** — در `GenericCrudPage`/`GenericTreeCrudPage` (هر دو!) وصل کن.

**۶. `FEATURES.md`** — ردیف جدید اضافه کن.

---

### 🍳 افزودن variant جدید (مثلاً Master-Detail)

**۱. Slice** — `slices/masterDetailSlice.ts` (state مختص master-detail).

**۲. Save Strategy** — `domain/save/strategies/masterDetail.ts` (parent + child logic).

**۳. Store Factory** — `store/createMasterDetailStore.ts` (ترکیب sliceهای مشترک + جدید).

**۴. Row Component** — `ui/rows/MasterDetailRow.tsx` یا استفاده از `FlatRow` داخلی.

**۵. Template** — `templates/GenericMasterDetailPage.tsx`.

**۶. Type** — `MasterDetailStoreState` در `storeType.ts`.

**همه‌ی sliceهای مشترک (data, filters, editing, save, form, permission, ...) بازاستفاده می‌شوند.**

---

### 🍳 افزودن سطح فرم سفارشی جدید

در `types/formRender.ts`، interface را گسترش بده. در `GenericCrudPage`، slot جدید (`renderFormXxx`) اضافه کن.

**مستند**: `CUSTOM_FORMS.md` را هم آپدیت کن.

---

### 🍳 رفع باگ در back-end

قرارداد با بک‌اند در `api/createCrudApi.ts` نرمال می‌شود. اگر بک‌اند تغییر کرد (مثلاً `PascalCase` به‌جای `camelCase`، یا response shape عوض شد):

- `api/createCrudApi.ts` — `normalizeBatchResponse`, `normalizeListResponse`
- `api/types.ts` — types

---

## قواعد و آنتی‌پترن‌ها

### ✅ بکن

- منطق pure → `domain/`
- State هر قابلیت → یک `slice` مستقل
- کامپوننت متصل به store → از `hooks/` بخواند (نه prop-drill)
- صفحه → `templates/` — orchestrator نازک
- تگ `FEATURES · xxx` در بالای هر فایل
- `ColumnDef` را در صفحه تعریف کن (نه در Generic)

### ❌ نکن

- **API call از کامپوننت** — همیشه از hook/slice
- **منطق business در UI** — در `domain/`
- **`if (isTree)` در shared code** — strategy یا variant جدا
- **Fork کردن کد** — مشترک بساز
- **`useState` برای state که باید مشترک باشد** — در store
- **`as any` در types** — generic استفاده کن
- **آپدیت مستقیم state** — slice actionها
- **نادیده گرفتن permission** — همیشه از `domain/permissions/checks.ts`

---

## قرارداد بک‌اند

### `GetList`

```
GET {apiPrefix}/{resourcePath}/GetList?searchText=...&take=20&skip=0&sortBy=title&sortDirection=asc
```

پاسخ:
```json
{
  "items": [ ... ],
  "totalCount": 42
}
```

### `BatchCreate`

```
POST {apiPrefix}/{resourcePath}/Batch
Body: { "commands": [ { ...command, "clientTempId": "temp-xxx" } ] }
```

پاسخ:
```json
{
  "succeeded": true,
  "status": "AllSucceeded",
  "successMessages": [ "..." ],
  "errors": [],
  "itemResults": { "temp-xxx": "real-guid-1" },
  "itemErrors": {}
}
```

### `BatchUpdate`

```
PUT {apiPrefix}/{resourcePath}/Batch
```

پاسخ: `itemResults: { "guid-1": true }`

### `BatchDelete`

```
POST {apiPrefix}/{resourcePath}/delete/Batch
Body: { "commands": [ { "id": "guid-1" } ] }
```

### `GetResourcePermissions`

```
GET {apiPrefix}/{resourcePath}/GetResourcePermissions
```

پاسخ:
```json
{ "canCreate": true, "canRead": true, "canUpdate": false, "canDelete": false }
```

### DTO field-level

```json
{
  "id": "...",
  "title": "...",
  "permissions": {
    "canEdit": true,
    "canDelete": false,
    "fields": { "title": false }
  }
}
```

### Offline queue

`axiosClient` (در `core/api/`) در صورت network error با `offlineStrategy: 'queueOffline'`، صف می‌کند و `{ _isOfflineQueued: true }` برمی‌گرداند. `createCrudApi` آن را به `{ offlineQueued: true }` تبدیل می‌کند.

**این در بک‌اند پیاده نشده** — فرانت wrapper است. برای همگام‌سازی:

- `core/api/offlineQueue.ts` — `processQueue` — `tempId` → `realId` resolve می‌کند (اگر بک‌اند `itemResults` برگرداند)

---

## تست

### Domain (pure)

```
domain/**/__tests__/*.test.ts
```

اجرا: `pnpm test:run`

**اولویت تست**:
1. `domain/tree/flatten.ts` — منطق درخت حساس
2. `domain/tree/topological.ts` — ترتیب ساخت والد/فرزند
3. `domain/permissions/checks.ts` — امنیت
4. `domain/filters/matches.ts` — نرمال‌سازی
5. `domain/sorting/sortItems.ts` — مقایسه

### Store (isolation)

`createFlatStore` و `createTreeStore` را با یک `mockApi` تست کن:

```typescript
import { createFlatStore } from '../store/createFlatStore';

const store = createFlatStore({
  api: mockApi,
  columns: [...],
  autoFetch: false,
});
```

### Component (توصیه‌شده برای آینده)

React Testing Library + `createMemoryRouter` + `CrudProvider`:
```typescript
render(
  <CrudProvider store={store}>
    <ComponentUnderTest />
  </CrudProvider>
);
```

---

## محدودیت‌های فعلی

| مورد | وضعیت |
|---|---|
| **Excel Import/Export** | پیاده نشده — باید در فاز بعدی |
| **Master-Detail** | پیاده نشده — زیرساخت آماده است (`CrudPageShell`, `FormRenderContext`) |
| **Offline tree save** | در بک‌اند پیاده نیست — فرانت wrapper (با محدودیت) |
| **Deep-linking برای page mode** | فرم page mode درون صفحه است، نه route جدا — برای route-based از سطح ۳ (hooks مستقیم) استفاده کن |
| **Server infinite scroll با sort** | کار می‌کند ولی از `hasMore` استنتاج می‌شود — اگر بک‌اند `totalCount` صفر بدهد، infinite break می‌کند |
| **Multi-line cell** | همه‌ی سلول‌ها single-line — rich text/textarea در جدول نیست |
| **Column resize** | پیاده نشده |
| **Column reorder** | پیاده نشده |
| **Export permission** | `ResourcePermissions.canExport` هست ولی اعمال نمی‌شود |

---

## واژه‌نامه

| اصطلاح | معنی |
|---|---|
| **Variant** | نوع صفحه — فلت، درخت، (آینده) مستر-دیتیل |
| **Slice** | یک قطعه‌ی state (Zustand) با actionهای خودش |
| **Store** | ترکیب همه‌ی sliceها برای یک variant |
| **Strategy** (Save) | الگوریتم ذخیره — flat یا tree |
| **Atom** | کوچک‌ترین کامپوننت — فقط props |
| **Molecule** | کامپوننت متصل به store یا ترکیب چند atom |
| **Organism** | کامپوننت بزرگ — یک ناحیه‌ی صفحه |
| **Row** | یک ردیف جدول — `FlatRow` یا `TreeRow` |
| **Template** | صفحه‌ی نهایی — orchestrator |
| **Staging** | تغییرات ذخیره‌نشده در state (قبل از Save) |
| **Row lock** | حالت قفل — سلول‌ها readonly، ✏️ → باز |
| **Auto filters** | فیلتر سرور با debounce |
| **Manual filters** | فیلتر سرور با دکمه جستجو |
| **Client pagination** | paginate در مرورگر |
| **Server pagination** | paginate در سرور |
| **Infinite scroll** | append صفحات |
| **Presentation** | modal یا page |
| **Permission mode** | off / table / row / full |
| **Client edit mode** | open (همه editable) یا locked (با ✏️) |
| **Sticky** | چسبیدن به لبه (ستون افقی یا هدر عمودی) |

---

## فایل‌های کمکی

این سند مکمل دو فایل دیگر است:

- **`FEATURES.md`** — ایندکس کامل featureها به فایل‌ها (برای پیدا کردن سریع)
- **`CUSTOM_FORMS.md`** — راهنمای سه سطح فرم سفارشی

---

## اگر این سند کافی نبود

اگر باگ یا قابلیتی پیدا کردی که این سند پوشش نمی‌دهد:

1. **قبل از تغییر کد**: مشخص کن در کدام لایه است:
   - State (`slices/`)؟
   - Logic (`domain/`)؟
   - UI (`ui/`)?
   - Template (`templates/`)?

2. **قانون ۳ لایه** را رعایت کن: اگر منطق خالصی اضافه می‌کنی، در `domain/`. اگر state، در `slices/`. اگر UI، در `ui/`.

3. **بعد از تغییر**: `pnpm tsc --noEmit` + تست‌های `pnpm test:run` + manual test.

4. **`FEATURES.md`** را آپدیت کن.

---

**آخرین بروزرسانی**: [تاریخ]
**نگه‌داری**: [نام تیم / شخص]