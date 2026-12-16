# Generic CRUD Component

کامپوننت ستون اصلی پلتفرم برای ساخت صفحات مدیریت داده. چهار variant دارد:

- **Flat** — جدول ساده (مثل Indicator)
- **Tree** — جدول سلسله‌مراتبی (مثل Category)
- **Master-Detail** — دو پنل کنار هم (مثل Indicator → IndicatorValues)
- **Relation Manager** — مدیریت M:N (مثل Indicator ↔ Category)

---

## 📚 مستندات مرتبط

| فایل                     | محتوا                                                           |
| ------------------------ | --------------------------------------------------------------- |
| **README.md** (این فایل) | مرور کلی، وضعیت، نقشه راه                                       |
| **FEATURES.md**          | ایندکس کامل قابلیت → فایل                                       |
| **CUSTOM_FORMS.md**      | سه سطح فرم سفارشی (renderForm / renderFormModal / hooks مستقیم) |

---

## 🏗️ معماری (یک نگاه)

```
┌─ Templates ──────────────────────────────────────┐  GenericCrudPage, GenericTreeCrudPage,
│  Orchestrator — state + slot composition         │  GenericMasterDetailPage
├─ UI ─────────────────────────────────────────────┤  Atoms (CrudCell, FormField, ...)
│  Presentation — فقط props + store                │  Molecules (GenericCrudForm, ...)
│                                                   │  Organisms (CrudTableShell, CrudPageShell, ...)
│                                                   │  Rows (FlatRow, TreeRow)
├─ Hooks ──────────────────────────────────────────┤  useCrudData, useCrudEditing, ...
│  Bridge: store → React                            │  useCrudRelationData, useFilteredItems, ...
├─ Store ──────────────────────────────────────────┤  createFlatStore, createTreeStore, CrudProvider
│  Zustand — ترکیب sliceها                         │
├─ Slices ─────────────────────────────────────────┤  data, filters, editing, form, save,
│  State هر قابلیت                                  │  sorting, pagination, permissions, delete,
│                                                   │  excel, tree, selection, selectionLists
├─ Domain ─────────────────────────────────────────┤  columns, filters, tree, save,
│  Pure logic — بدون React/Zustand/I/O              │  permissions, sorting, excel, utils
└─ API ────────────────────────────────────────────┘  createCrudApi, createAssociationApi,
   I/O + normalization                                createMasterDetailCrudApi
```

**قاعده‌ی وابستگی**: هر لایه فقط به لایه‌های پایین‌تر. برعکس هرگز.
**قانون ۳ لایه**: هر قابلیت = State (slice) + Logic (domain) + UI (ui/hooks).

---

## ✅ آنچه ساخته شده

### Foundation

- Zustand slice architecture + Provider + hooks
- Vitest برای domain
- الگوی `FEATURES · layer` در ابتدای فایل‌ها

### API Layer

- `createCrudApi` — endpointهای flat/tree
- `createMasterDetailCrudApi` — endpointهای scoped به masterId
- `createAssociationApi` — endpointهای M:N (دو طرفه: rights / lefts)
- Offline queue با fallback به cache
- `permissionsFetcher` pluggable (Authorization endpoint)
- Normalize response (camelCase / PascalCase)

### Table

- `CrudTableShell` با sticky headers (عمودی) + sticky columns (افقی، چپ/راست)
- `CrudTableToolbar` (search + filters + add + refresh + bulk delete + excel)
- `CrudPageShell` (header + toolbar + table + footer + modals)
- Row rendering: `FlatRow` (فلت) + `TreeRow` (درخت)
- ۸ نوع ستون: `text`, `number`, `select`, `multi-select`, `taginput`, `date`, `boolean`, `tree-select`, `relation`
- Column filtering (client)
- Column sorting (client + server)
- Column double-click modal (برای متن طولانی)
- Row double-click (edit / view / auto / none)
- Selection: single / multi (Ctrl) / range (Shift)
- Row lock mode (open / locked — با ✏️ → ✓/✕)
- Pagination modes: `client`, `server`, `infinite`, `none`
- Bulk delete با تأیید
- Status column (جدید / تغییر یافته)
- Actions column (view / edit / delete)
- Empty / loading states

### Forms

- سه presentation: `modal`, `page` (fullscreen), `inline` (ردیف مستقیم)
- سه سطح فرم سفارشی (`CUSTOM_FORMS.md`)
- Field-level validation (فقط `required` — فاز Validation در نقشه راه)
- View mode (همه‌چیز disabled)
- Unsaved changes guard (beforeunload + navigation blocker با React Router)
- Field permissions (per-record, per-field)

### Permissions (چهار سطح)

- `permissionMode: 'off' | 'table' | 'row' | 'full'`
- `resourcePermissions` از Authorization endpoint
- Row-level: `canEdit` / `canDelete` روی هر رکورد
- Field-level: `fields: { key: boolean }` روی هر رکورد
- Column visibility از permissions

### Relations (M:N)

- `createAssociationApi` با دو طرف:
  - **rights**: `getRights`, `getRightsBatch`, `getRightsFull`, `syncRights`
  - **lefts**: `getLefts`, `getLeftsBatch`, `getLeftsFull`, `syncLefts`
- `useCrudRelationData` — batch fetch + enrich برای جدول
- `useRelationFormValues` — fetch اولیه برای فرم
- `CrudRelationManagerModal`:
  - **staged mode** (فرم) — فقط callback، sync در save اصلی
  - **immediate mode** (جدول) — sync فوری
  - **readonly** (view mode) — بدون interaction
- دو mode در `relationConfig`:
  - `mode: 'modal'` (پیش‌فرض) — tags + `⋯` → manager modal
  - `mode: 'inline'` — `SearchableMultiSelect` مستقیم
- Direction (`rights` / `lefts`) — تعیین می‌کند column = حق‌های این ردیف یا چپ‌های این ردیف

### Tree

- `flattenTree` با respect به expand/collapse + filter
- Expand/collapse (تک + همه)
- Drag & drop (با cycle/depth check)
- Root drop zone
- `maxDepth` (validation)
- Inline add child (دکمه `＋`)
- Topological sort (batch create)
- `tempId → realId` resolution
- Pre-order export

### Excel

- Import با header matching (خودکار)
- Import با parent resolution (درخت)
- Import با cycle detection
- Import با depth check
- Import با relation columns
- Import با type conversion (Persian digits, Jalali dates, select display)
- Import با no-change detection (order-independent, date-only)
- Export با همه ستون‌ها (فارسی، شمسی، display)
- Export با parent column (درخت)
- Export با relation names
- Export با pre-order (درخت)
- Template download
- Persian text normalization در search (`ی/ي`, `ک/ك`, `ا/آ/أ`, اعراب، ZWNJ)

### Search & Filter

- Global search (client، روی همه ستون‌ها)
- Column-level search (زیر هر هدر)
- Server-side filter bar (auto با debounce / manual با دکمه)
- Filter definition در `serverFilterDefs`

### UI Primitives

- `SearchableSelect` (با keyboard navigation + portal dropdown)
- `SearchableMultiSelect` (با tree mode + `disabled` + `canDelete`)
- `PersianDatePicker` (react-multi-date-picker)
- `TagInput` (با `disabled`)
- `CrudBanners` (error + success)
- Confirmation modals (delete, bulk delete, unsaved changes)

### Backend (Template + EPM)

- چهار الگو: `Flat`, `Tree`, `Master-Detail`, `Association`
- `Template.Application` + `Template.Presentation` (کد عمومی)
- `EPM` — پیاده‌سازی Indicator, Category, IndicatorValue, IndicatorCategory
- Authorization — `GET /api/authorization/admin/Permissions/getresourcepermissions`
- Migration به `createBrowserRouter` (Data Router) — `useBlocker` کار می‌کند

---

## 🗺️ نقشه راه

### 🔴 حیاتی — کاربر به‌زودی می‌خواهد

| #   | قابلیت                         | چرا                                                                                                    | تخمین |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------ | ----- |
| ۱   | **Validation کامل**            | فراتر از `required`: regex, min/max, cross-field, custom, async, live. بدون این فرم‌های جدی نمی‌سازند. | L     |
| ۲   | **Form dirty check on cancel** | کاربر فیلد را عوض می‌کند، روی «انصراف» می‌زند → تغییرات بی‌هشدار از بین می‌رود                         | S     |
| ۳   | **Number formatting**          | هزارگان، اعشار، درصد، واحد پول. `value`, `valueCumulative` الان ناخوانا                                | S     |
| ۴   | **Pagination size selector**   | `pageSize` ثابت (20). کاربر نمی‌تواند 10/50/100 انتخاب کند                                             | S     |
| ۵   | **Column visibility toggle**   | کاربر نمی‌تواند ستون‌های زیاد را hide کند (فقط `hideInTable` استاتیک)                                  | M     |
| ۶   | **Bulk edit**                  | انتخاب ۵ ردیف → تغییر فیلد مشترک. الآن فقط bulk delete                                                 | M     |
| ۷   | **Duplicate row**              | دکمه‌ی «کپی این ردیف» در actions                                                                       | S     |

### 🟡 مهم — تجربه‌ی enterprise

| #   | قابلیت                        | چرا                                                                 | تخمین |
| --- | ----------------------------- | ------------------------------------------------------------------- | ----- |
| ۸   | **Keyboard shortcuts**        | Ctrl+S (save), Escape (close), Ctrl+N (new), Delete (delete)        | S     |
| ۹   | **Import preview**            | قبل از commit، دیف را نشان بده (5 new, 3 modified, ...)             | M     |
| ۱۰  | **Row actions extensibility** | slot برای actionهای سفارشی (تاریخچه، کپی، اشتراک)                   | S     |
| ۱۱  | **Toast notifications**       | به‌جای banner (که با چند پیام شلوغ می‌شود)                          | M     |
| ۱۲  | **Audit columns**             | createdAt/By, updatedAt/By, deletedAt/By (soft delete در بک‌اند)    | S     |
| ۱۳  | **Soft delete restore**       | بک‌اند `IsRemove` دارد. UI برای «بازگرداندن» نیست                   | M     |
| ۱۴  | **File upload column type**   | ستون `file` / `image` با preview + upload                           | L     |
| ۱۵  | **Cascading selects**         | Select والد → select فرزند فیلتر (مثلاً استان → شهر)                | M     |
| ۱۶  | **Export options dialog**     | انتخاب ستون‌ها، scope (filtered/selected/all)، فرمت (xlsx/csv/json) | S     |
| ۱۷  | **Custom toolbar actions**    | slot برای دکمه‌های اضافی (تولید گزارش، همگام‌سازی)                  | S     |
| ۱۸  | **Loading skeletons**         | به‌جای متن «در حال بارگذاری...»                                     | S     |

### 🟢 آینده — مقیاس بزرگ

| #   | قابلیت                      | چرا                                                                     | تخمین |
| --- | --------------------------- | ----------------------------------------------------------------------- | ----- |
| ۱۹  | **Virtual scrolling**       | ۵,۰۰۰+ ردیف. الآن همه در DOM                                            | L     |
| ۲۰  | **Server-side tree filter** | درخت (Category) filter را client-side می‌کند — اگر هزاران category باشد | M     |
| ۲۱  | **Nested Master-Detail**    | M-D در M-D (۳ سطح)                                                      | L     |
| ۲۲  | **Tree master in M-D**      | Category (درخت) به‌عنوان master pane                                    | M     |
| ۲۳  | **Multiple detail panes**   | Master → ۲ detail کنار هم                                               | M     |
| ۲۴  | **URL state sync**          | filter, sort, page در URL — shareable link                              | M     |
| ۲۵  | **Multi-tab sync**          | ۲ تب باز → در یکی تغییر، در دیگری باید آپدیت شود                        | M     |
| ۲۶  | **i18n**                    | همه چیز فارسی hardcoded                                                 | L     |
| ۲۷  | **Paste from clipboard**    | مثل Airtable/Notion — Ctrl+V از Excel                                   | M     |
| ۲۸  | **Computed columns**        | ستونی که از بقیه مشتق می‌شود (declarative)                              | S     |
| ۲۹  | **Realtime updates**        | SignalR / WebSocket — تغییر کاربر دیگر                                  | L     |

### 🔵 کیفیت کد / معماری

| #   | قابلیت                            | چرا                                                       | تخمین |
| --- | --------------------------------- | --------------------------------------------------------- | ----- |
| ۳۰  | **Column types registry**         | نوع ستون جدید (color, rating, ...) بدون تغییر core        | M     |
| ۳۱  | **Custom empty / loading states** | slot به‌جای پیام hardcoded                                | S     |
| ۳۲  | **Form layout modes**             | vertical / horizontal / grid-2 / grid-3 / sections / tabs | L     |
| ۳۳  | **Column header groups**          | ستون‌های زیر یک heading مشترک                             | M     |
| ۳۴  | **Accessibility**                 | ARIA labels, keyboard nav کامل, focus management          | M     |
| ۳۵  | **Responsive / mobile**           | card view در موبایل، stack columns                        | L     |
| ۳۶  | **Conditional field visibility**  | `show: (values) => boolean`                               | S     |
| ۳۷  | **Conditional field disabled**    | `disabled: (values) => boolean`                           | S     |
| ۳۸  | **Async select options**          | SearchableSelect با endpoint سرور (search-as-you-type)    | M     |

---

## 🎯 ترتیب پیشنهادی کار

**اگر می‌خواهی مهم‌ترین‌ها را زودتر ببندی:**

| مرحله | موارد                                                                           | چرا                                               |
| ----- | ------------------------------------------------------------------------------- | ------------------------------------------------- |
| **A** | ۱ (Validation) + ۲ (Form dirty check)                                           | بزرگ‌ترین گپ کاربردی + جلوگیری از داده‌ازدست‌رفتن |
| **B** | ۳ (Number formatting) + ۴ (Pagination size) + ۶ (Bulk edit) + ۷ (Duplicate row) | چهار تای سریع — تجربه‌ی روزمره را بهتر می‌کند     |
| **C** | ۵ (Column visibility) + ۸ (Keyboard) + ۹ (Import preview) + ۱۰ (Row actions)    | تجربه‌ی enterprise                                |
| **D** | ۱۱–۱۸                                                                           | پراکنده                                           |
| **E** | ۱۹–۲۹                                                                           | مقیاس بزرگ — وقتی به آن رسیدی                     |

---

## 📐 Conventions

### تگ‌گذاری فایل‌ها

هر فایل در ابتدا:

```tsx
/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · feature-a, feature-b, feature-c
 * LAYER    · ui/atoms | ui/molecules | ui/organisms | ui/rows
 *            domain/* | slices/* | store/* | hooks/* | templates/*
 * ────────────────────────────────────────────────────────────
 */
```

### نام‌گذاری

| مورد               | الگو                | مثال                                    |
| ------------------ | ------------------- | --------------------------------------- |
| Component (entity) | `Crud*`             | `CrudTableShell`, `CrudPageShell`       |
| Component (atom)   | PascalCase          | `ReadonlyCell`, `StatusBadge`           |
| Hook               | `useCrud*` / `use*` | `useCrudData`, `useFilteredItems`       |
| Slice creator      | `create*Slice`      | `createDataSlice`                       |
| Store factory      | `create*Store`      | `createFlatStore`, `createTreeStore`    |
| Domain helper      | camelCase           | `buildChildrenMap`, `normalizeValue`    |
| API factory        | `create*Api`        | `createCrudApi`, `createAssociationApi` |

### Import paths

- **داخل `Generic/`**: relative (`../api`, `./types`)
- **بیرون از `Generic/`**: از `@/core/components/Generic`
- **Barrel exports** در `index.ts` هر پوشه — از `../slices` نه `../slices/dataSlice`

### اصول

- **Logic pure → `domain/`** — بدون React، بدون Zustand، قابل تست
- **State هر قابلیت → یک slice** — نه slice غول
- **کامپوننت متصل به store → از `hooks/` بخواند** — نه prop-drill
- **صفحه → `templates/`** — orchestrator نازک
- **`ColumnDef` در صفحه** — نه در Generic
- **API call از کامپوننت** ❌ — همیشه از slice/hook
- **`if (isTree)` در shared code** ❌ — strategy یا variant جدا
- **Fork کردن کد** ❌ — مشترک بساز، variant جدید اضافه کن

---

## 🔧 چطور قابلیت جدید اضافه کنیم

### الگوی کلی

۱. **Domain** (اگر منطق pure دارد) — `domain/<feature>/`
۲. **State** — `slices/<feature>Slice.ts` + interface در `slices/types.ts`
۳. **Store** — slice را در `createFlatStore.ts` + `createTreeStore.ts` اضافه کن
۴. **Hook** — `hooks/useCrud<Feature>.ts` + export در `hooks/index.ts`
۵. **UI** — slot یا کامپوننت در `ui/`
۶. **Template** — در `GenericCrudPage` + `GenericTreeCrudPage` وصل کن
۷. **`FEATURES.md`** — ردیف جدید

### مثال (Validation)

```
1. domain/validation/
   ├─ types.ts          (ValidationRule, ValidationResult)
   ├─ validators.ts     (validateValue, validateItem)
   └─ index.ts
2. slices/types.ts       (column.validation?: ValidationRule[])
3. domain/columns/types.ts (ColumnDef.validation)
4. ui/atoms/FormField.tsx  (show error)
5. ui/molecules/GenericCrudForm.tsx (live validation)
6. hooks/useCrudForm.ts   (error state)
7. FEATURES.md           (new row)
```

---

## 🐛 عیب‌یابی سریع

| علامت                                | جای جستجو                                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| جدول خالی / در حال بارگذاری گیر کرده | `api/createCrudApi.ts` (URL) → `slices/dataSlice.ts` (fetch) → Network tab                                         |
| Save کار نمی‌کند                     | `slices/saveSlice.ts` → `domain/save/strategies/*` → Network tab                                                   |
| Relation خالی نشان می‌دهد            | `hooks/useCrudRelationData.ts` → `api/createAssociationApi.ts` → Network tab                                       |
| Permission اعمال نمی‌شود             | `useXxxManagement.ts` (`permissionMode`) → `domain/permissions/checks.ts` → `ui/rows/*`                            |
| فیلتر کار نمی‌کند                    | `slices/filtersSlice.ts` → `domain/filters/matches.ts` → `ui/molecules/CrudServerFilterBar.tsx`                    |
| Sort کار نمی‌کند                     | `slices/sortingSlice.ts` → `domain/sorting/sortItems.ts` → backend spec                                            |
| Excel import کار نمی‌کند             | `domain/excel/applyFlat.ts` → `slices/excelSlice.ts` → `slices/formSlice.ts` (sync)                                |
| Unsaved guard کار نمی‌کند            | `hooks/useUnsavedChangesGuard.ts` (beforeunload) + `ui/organisms/CrudNavigationBlocker.tsx` (data router required) |

اگر پاسخ پیدا نکردی، `FEATURES.md` را چک کن — ایندکس کامل فایل‌هاست.

---

## 📦 وابستگی‌های بیرونی

| پکیج                                            | برای                                         |
| ----------------------------------------------- | -------------------------------------------- |
| `zustand`                                       | State management                             |
| `xlsx`                                          | Excel import/export                          |
| `react-date-object` + `react-multi-date-picker` | تاریخ شمسی                                   |
| `react-router-dom` (v7, data router)            | `useBlocker`                                 |
| `axios`                                         | HTTP (از `core/api/axiosClient`)             |
| `lucide-react`                                  | آیکون‌ها (اختیاری — inline SVG جایگزین دارد) |

---

## 🤝 برای توسعه‌دهنده‌ی جدید

**اگر این کامپوننت را برای اولین بار می‌بینی:**

1. این فایل را بخوان (۵ دقیقه)
2. `CUSTOM_FORMS.md` را بخوان (برای درک سطح customize)
3. یک صفحه‌ی موجود را باز کن (`IndicatorsManagementPage.tsx`) — ببین چطور از Generic استفاده می‌شود
4. `FEATURES.md` — وقتی به دنبال یک فایل خاص هستی

**اگر می‌خواهی قابلیت جدید اضافه کنی:**

1. الگوی ۷ مرحله‌ای بالا را دنبال کن
2. اگر abstraction جدید است، ابتدا `domain/` را بنویس و تست کن
3. بعد UI + wiring
4. `FEATURES.md` را آپدیت کن
5. اگر تصمیم معماری مهمی گرفتی، این README را آپدیت کن

**اگر باگی پیدا کردی:**

1. جدول «عیب‌یابی سریع» بالا را چک کن
2. اگر پیدا نشد: در `FEATURES.md` بر اساس feature مورد نظر، فایل‌ها را پیدا کن
3. قانون ۳ لایه (State → Logic → UI) را دنبال کن تا باگ را پیدا کنی

---

**آخرین بروزرسانی**: [تاریخ]
**نگه‌داری**: [تیم / شخص]

```

```
