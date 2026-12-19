# Data Patterns — الگوهای داده‌ای

مرجع برای الگوهای داده‌ای که **هنوز** در Generic CRUD پیاده نشده‌اند.
هر الگو شامل: تعریف، چرا مهم است، طراحی، و تخمین.

---

## ✅ پیاده‌شده (پایه)

| الگو                                     | Variant                          | Status  |
| ---------------------------------------- | -------------------------------- | ------- |
| **Flat** (1:N ساده)                      | `GenericCrudPage`                | ✅ کامل |
| **Tree** (سلسله‌مراتبی، 1:N با parent)   | `GenericTreeCrudPage`            | ✅ کامل |
| **Master-Detail** (1:N با detail pane)   | `GenericMasterDetailPage`        | ✅ کامل |
| **Association** (M:N خالص، link فقط)     | `relationConfig` با modal/inline | ✅ کامل |
| **Detail Column** (1:N درون جدول master) | `type: 'detail'` با staged add   | ✅ کامل |
| **Lookup / Reference**                   | همان Flat + `type: 'select'`     | ✅ ضمنی |

این شش پایه، ~۸۰٪ دنیای CRUD را پوشش می‌دهند.

---

## 🔴 الگوهای مهم — پیاده‌سازی در نقشه راه

### ۱. M:N با Attributes (Junction به‌عنوان موجودیت درجه‌یک)

**چه چیزی**: در M:N، جدول واسط خودش داده دارد (نه فقط `(leftId, rightId)`).

**مثال در EPM**: `IndicatorCategory` الان `Description` دارد، ولی UI نمی‌تواند آن را ویرایش کند. `relationConfig` فقط `ids` را sync می‌کند.

**مثال‌های دیگر**:

- `UserRole(SinceDate, ApprovedBy)`
- `IndicatorCategory(Weight, Role)`
- `ProjectMember(Role, Allocation)`

**چرا مهم**: هر relation در دنیای واقعی، معمولاً یک data metadata دارد. link خالص کافی نیست.

**طراحی پیشنهادی**:

```typescript
relationConfig: {
  selectionKey: 'categories',
  associationApi: IndicatorCategoryApi,
  mode: 'modal-edit',   // ← NEW

  // ستون‌های metadata روی junction (در modal)
  junctionColumns: [
    { key: 'description', label: 'توضیحات', type: 'text', editable: true },
    { key: 'weight', label: 'وزن', type: 'number', editable: true },
  ],

  // sync payload (به backend)
  // body: [{ id, description, weight }, ...]  ← به‌جای SyncItem ساده
}
```

**Backend**:

- `SyncItem<TKey>` حالا field اضافی دارد: `SyncItem<TKey>(TKey Id, string? Description = null, Dictionary<string, object>? Metadata = null)`
- یا type صریح: `SyncItem<TKey, TMetadata>`

**UX**:

- کاربر یک link اضافه می‌کند → modal کوچک برای metadata
- یا در manager modal، یک ستون metadata قابل ویرایش

**هزینه**: ~۱ ساعت

---

### ۲. Nested Master-Detail (۳+ سطح)

**چه چیزی**: `Master → Detail → SubDetail` در یک UX.

**مثال در EPM**: `Category → Indicator → IndicatorValue`. الان دو صفحه‌ی جدا (`IndicatorsManagementPage` + `IndicatorValuesManagementPage`) ولی UX ایده‌آل: یک صفحه با سه pane.

**مثال‌های دیگر**: `Order → OrderLine → OrderLineOption`

**چرا مهم**: برای workflowهای پیچیده که در یک صفحه باید همه‌چیز دیده شود. کاهش navigation.

**طراحی پیشنهادی**:

```typescript
<GenericMasterDetailPage
  master={{ ... }}
  detail={(masterId) => ({
    // detail خودش می‌تواند MasterDetail باشد
    nested: {
      title: 'مقادیر شاخص',
      columns: valueColumns,
      detailApi: IndicatorValueApi,
      // sub-detail (سطح سوم)
      subDetail: (valueId) => ({
        detailApi: IndicatorValueAttachmentApi,
        columns: attachmentColumns,
      }),
    },
  })}
/>
```

یا: `detail` خودش یک `GenericMasterDetailPage` رندر کند (recursive rendering).

**UX**: ۳ pane افقی (master | detail | sub-detail) با resize handles.

**هزینه**: ~۳ ساعت (بزرگ‌ترین UX gain در roadmap)

---

### ۳. State Machine / Workflow

**چه چیزی**: موجودیت یک `State` دارد با `transitions` مجاز.

**مثال در EPM**: Indicator lifecycle (Draft → PendingReview → Active → Archived). الان `IsCurrent` (bool) بخشی از این است ولی نه همه.

**چرا مهم**: enterprise بدون workflow وجود ندارد.

**طراحی پیشنهادی**:

```typescript
// ColumnDef
{
  key: 'state',
  label: 'وضعیت',
  type: 'state',
  stateConfig: {
    // enum-like options
    states: [
      { value: 'Draft', label: 'پیش‌نویس', color: 'gray' },
      { value: 'PendingReview', label: 'در انتظار بررسی', color: 'amber' },
      { value: 'Active', label: 'فعال', color: 'emerald' },
      { value: 'Archived', label: 'بایگانی', color: 'slate' },
    ],
    // transitions مجاز per state
    transitions: {
      Draft: ['PendingReview'],
      PendingReview: ['Active', 'Draft'],
      Active: ['Archived'],
      Archived: [],   // terminal
    },
    // backend endpoint
    transitionApi: (entityId, newState) => api.post(`/Indicator/${entityId}/transition`, { state: newState }),
  },
}
```

**UX**:

- سلول: badge رنگی + (اگر editable) دکمه‌ی dropdown برای transition
- فقط `transitions[current]` قابل انتخاب

**Backend**: `POST /Indicator/{id}/transition` — endpoint جدید که state machine را validate کند

**هزینه**: ~۲ ساعت (نیاز به backend)

---

### ۴. Audit Trail (تاریخچه تغییرات)

**چه چیزی**: "چه کسی، چه زمانی، چه چیزی را از چند به چند عوض کرد؟"

**مثال در EPM**: در audit enterprise، "چه کسی ارزش هدف شاخص را در تاریخ ۱۴۰۴/۰۳/۱۵ از ۱۰۰ به ۲۰۰ تغییر داد؟"

**چرا مهم**: compliance + debugging + "من این را عوض نکردم!"

**طراحی پیشنهادی**:

**حداقل** (فقط نمایش audit fields):

```typescript
{
  key: 'createdAt', label: 'تاریخ ایجاد', type: 'date', editable: false,
}
{
  key: 'updatedBy', label: 'آخرین تغییر دهنده', type: 'select',
  selectionKey: 'users', editable: false,
}
```

**کامل** (modal تاریخچه):

```typescript
{
  key: 'audit',
  label: 'تاریخچه',
  type: 'audit',
  auditConfig: {
    auditApi: (entityId) => IndicatorAuditApi.getTimeline(entityId),
    // خروجی: AuditEntry[]
    //   { at, by, field, from, to }
  },
}
```

**UX modal**:

```
┌─ تاریخچه «شاخص تولید» ───────────────┐
│ 📅 ۱۴۰۴/۰۳/۱۵  👤 admin  ⚡ تغییر     │
│    عنوان: «تولید» → «تولید کل»       │
│ 📅 ۱۴۰۴/۰۳/۱۰  👤 user2  ➕ ایجاد    │
│    عنوان: «تولید»                     │
└──────────────────────────────────────┘
```

**Backend**: جدول `AuditLog` + interceptor در DbContext که هر تغییر را ثبت کند

**هزینه**: ~۴ ساعت (بهترین ROI اگر compliance مهم است)

---

### ۵. Ordered Details (Sub-collection با Reorder)

**چه چیزی**: detail items که کاربر می‌تواند ترتیبشان را drag کند.

**مثال**: `Order → OrderLine`, `Slide → Content`, `Category → SubCategory`

**چرا مهم**: در EPM، IndicatorValue ترتیب دارد (`DateTime desc`)، ولی user نمی‌تواند دستی reorder کند. برای Category (درخت) هم `OrderNum` exists ولی UX reorder در modal نیست.

**طراحی پیشنهادی**:

```typescript
detailConfig: {
  reorderable: true,
  orderField: 'orderNum',   // field که ترتیب را نگه می‌دارد
  // ...
}
```

**UX در modal**:

- Drag handle (☰) کنار هر ردیف
- یا Up/Down buttons

**Backend**: بعد از reorder، `batchUpdate` روی `orderField` (or `PUT /IndicatorValue/reorder` endpoint)

**هزینه**: ~۱.۵ ساعت

---

### ۶. Aggregate / Computed Fields

**چه چیزی**: ستونی که مقدارش از داده‌ی دیگر محاسبه می‌شود.

**مثال در EPM**: Indicator.value (سالانه) = SUM of IndicatorValues برای یک دوره. این داده در سرور نیست، فرانت محاسبه می‌کند.

**چرا مهم**: نشان دادن derived data بدون نیاز به endpoint جدید.

**طراحی پیشنهادی**:

```typescript
// ColumnDef در Indicator page
{
  key: 'totalValue',
  label: 'مجموع مقادیر',
  type: 'aggregate',
  aggregateConfig: {
    // از کدام detail column محاسبه شود
    sourceDetailKey: 'values',
    compute: (detailItems) => {
      return detailItems.reduce((sum, v) => sum + Number(v.value ?? 0), 0);
    },
    format: (value) => `Σ ${value.toLocaleString('fa-IR')}`,
  },
}
```

**توجه**: نیاز به `useCrudDetailData` که details را fetch کرده باشد. الان `useCrudDetailData` روی `items` اجرا می‌شود — برای `aggregate` باید cross-reference.

**هزینه**: ~۱ ساعت (سریع‌ترین برد)

---

### ۷. Soft-Delete Trash View

**چه چیزی**: دیدن آیتم‌های حذف‌شده و بازگرداندن آن‌ها.

**مثال در EPM**: backend `IsRemove` دارد — delete = soft delete. ولی UI هیچ راهی برای restore ندارد. "آقا اشتباهی حذف کردم" → باید مستقیم DB را عوض کند.

**چرا مهم**: UX بازیابی + امنیت داده.

**طراحی پیشنهادی**:

```typescript
pageFeatures: {
  enableTrash: true,
  trashApi: {
    // GET /Indicator/GetList?includeDeleted=true
    // POST /Indicator/{id}/restore
    restoreApi: (id) => IndicatorApi.post(`/${id}/restore`),
  },
}
```

**UX**:

- Toggle «حذف‌شده‌ها» در toolbar
- وقتی active: `includeDeleted=true` sent
- ردیف‌ها: opacity پایین + badge «حذف‌شده»
- Actions: فقط `↺ بازگرداندن` (بدون edit/delete)

**Backend**: `POST /Indicator/{id}/restore` + `GetList(includeDeleted: bool)`

**هزینه**: ~۲ ساعت

---

## 🟡 الگوهای وابسته به business

### ۸. Self-Referential M:N

**چه چیزی**: موجودیت با خودش M:N دارد.

**مثال**: "Indicator A depends on Indicator B and C"

**الآن**: `createAssociationApi` تکنیکاً کار می‌کند (ids-only API)، ولی `relationConfig` روی ستون نیاز به `direction: 'self'` دارد (هر دو طرف از یک API).

**اگر EPM نیاز داشت**: `direction: 'self'` اضافه کن — ~۳۰ دقیقه.

**فعلاً نادیده بگیر** مگر business بخواهد.

---

### ۹. DAG (Tree with Multiple Parents)

**چه چیزی**: Tree که یک node می‌تواند چند والد داشته باشد.

**مثال**: `SubCategory` زیر چند `Category` — "نورد" هم زیر "فلزات" هم زیر "صنعت".

**چرا پیچیده**: `flattenTree`, `isDescendant`, `canDrop`, `sortByDependency` همه assume single parent.

**الآن**: M:N (`IndicatorCategory`-like) می‌تواند این را در backend پیاده کند، ولی UX tree را می‌خواهی → **پیچیده، توصیه نمی‌شود** مگر business واقعاً نیاز داشته باشد.

---

### ۱۰. Localized / Multi-Language

**چه چیزی**: `Title` به چند زبان.

**الآن**: `Title` یک string. برای multilingual:

- Backend: `CategoryTranslation(CategoryId, Lang, Title)` (جدول فرزند ۱:N)
- Frontend: `type: 'localized'` با tabهای زبان

**الگوی داده‌ای**: عملاً 1:N (detail column) است — می‌شود با `type: 'detail'` مدل کرد، ولی UX خاص می‌خواهد (tabs).

**برای EPM**: فعلاً تک‌زبانه‌ای. **اگر روزی multilingual شد، این را اضافه کن**.

---

## 🟢 الگوهایی که نیاز نداری (نادیده بگیر)

| الگو                                                      | چرا skip                                                             |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| **Polymorphic Relations** (Comment به Task/Project/Issue) | نادر و پیچیده. EPM ندارد.                                            |
| **Composite Keys** (چند ستون PK)                          | EPM تماماً GUID دارد.                                                |
| **Dynamic Schema** (EAV / Custom Fields)                  | Low-code. برای EPM overkill.                                         |
| **Geo / Spatial**                                         | Shاید برای field workforce در آینده. Skip.                           |
| **Recurring / Scheduled** (RRULE)                         | Backend logic، نه Generic UI.                                        |
| **Time-Series** (داده‌ی سری زمانی)                        | IndicatorValue خودش شبیه time-series است. `type: 'detail'` کافی است. |

---

## خلاصه — کدام الگو به `Generic` اضافه می‌شود

| الگو                 | نیاز به تغییر Generic                                      | نیاز به صفحه‌ی جدید                            |
| -------------------- | ---------------------------------------------------------- | ---------------------------------------------- |
| M:N با Attributes    | ✅ `relationConfig.mode: 'modal-edit'` + `junctionColumns` | —                                              |
| Nested Master-Detail | ✅ `GenericMasterDetailPage` recursive                     | ✅ `CategoryIndicatorValuesPage` (اگر بخواهیم) |
| State Machine        | ✅ `type: 'state'` + `stateConfig`                         | —                                              |
| Audit Trail          | ✅ `type: 'audit'` + `auditConfig`                         | —                                              |
| Ordered Details      | ✅ `detailConfig.reorderable`                              | —                                              |
| Aggregate/Computed   | ✅ `type: 'aggregate'` + `aggregateConfig`                 | —                                              |
| Soft-Delete Trash    | ✅ `pageFeatures.enableTrash`                              | —                                              |
| Lookup Entities      | ❌ (flat است)                                              | ✅ `LookupManagementPage`                      |
| Localized            | ✅ `type: 'localized'`                                     | —                                              |

**۷ الگو** نیاز به کامپوننت جنریک دارند. **۲ الگو** فقط صفحه‌ی جدید.

---

## 🎯 ترتیب پیشنهادی کار

**قبل از Validation**: هیچ‌کدام فوری نیستند.

**بعد از Validation** (به ترتیب ROI):

| #   | الگو                   | تخمین     | چرا این اول                         |
| --- | ---------------------- | --------- | ----------------------------------- |
| ۱   | **Aggregate/Computed** | ~۱ ساعت   | سریع‌ترین برد، UX واضح              |
| ۲   | **M:N با Attributes**  | ~۱ ساعت   | `Description` Already Exists در EPM |
| ۳   | **Nested M-D**         | ~۳ ساعت   | بزرگ‌ترین UX gain                   |
| ۴   | **State Machine**      | ~۲ ساعت   | نیاز به backend endpoint            |
| ۵   | **Ordered Details**    | ~۱.۵ ساعت | UX reorder در modal                 |
| ۶   | **Soft-Delete Trash**  | ~۲ ساعت   | UX بازیابی                          |
| ۷   | **Audit Trail**        | ~۴ ساعت   | ROI بالا ولی نیاز به backend table  |

---

## مقایسه با الگوهای دیگر (که Generic ندارد)

| الگو                   | راه‌حل در EPM                                    |
| ---------------------- | ------------------------------------------------ |
| **Lookup / Reference** | Flat entity + `type: 'select'` با `selectionKey` |
| **Self-Ref M:N**       | M:N با `direction: 'self'` (اگر لازم شد)         |
| **Localized**          | 1:N (detail column) با UX خاص (tabs)             |

---

## پیوست — واژه‌نامه

| اصطلاح          | معنی                                                |
| --------------- | --------------------------------------------------- |
| **Junction**    | جدول واسط M:N                                       |
| **Metadata**    | داده‌ی اضافه روی junction (مثل Description)         |
| **Transition**  | تغییر state در state machine                        |
| **Audit Log**   | لاگ تغییرات (چه کسی، چه زمانی، چه چیزی)             |
| **Aggregate**   | محاسبه‌ی derived data (مثل SUM)                     |
| **Soft Delete** | حذف منطقی (IsRemove=true، نه حذف فیزیکی)            |
| **Restore**     | برگرداندن آیتم حذف‌شده                              |
| **DAG**         | Directed Acyclic Graph (گراف بدون چرخه با چند والد) |
| **EAV**         | Entity-Attribute-Value (مدل داده‌ی پویا)            |

---

**آخرین بروزرسانی**: [تاریخ]
**نگه‌داری**: [تیم / شخص]

```

```
