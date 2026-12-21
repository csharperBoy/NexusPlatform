# Data Patterns — الگوهای داده‌ای

مرجع برای الگوهای داده‌ای که **هنوز** در Generic CRUD پیاده نشده‌اند.
هر الگو شامل: تعریف، چرا مهم است، طراحی، و تخمین.

---

## ✅ پیاده‌شده (پایه)

| الگو                                     | Variant / Backend                                    | Frontend                        | Status          |
| ---------------------------------------- | ---------------------------------------------------- | ------------------------------- | --------------- |
| **Flat** (1:N ساده)                      | `FlatEntityController` + `FlatEntityServiceBase`     | `GenericCrudPage`               | ✅ کامل         |
| **Tree** (سلسله‌مراتبی، 1:N با parent)   | `TreeEntityController` + `TreeEntityServiceBase`     | `GenericTreeCrudPage`           | ✅ کامل         |
| **Master-Detail** (1:N با detail pane)   | `MasterDetailController` + `MasterDetailServiceBase` | `GenericMasterDetailPage`       | ✅ کامل         |
| **Association** (M:N خالص، link فقط)     | `AssociationController` + `AssociationServiceBase`   | `relationConfig` (modal/inline) | ✅ کامل         |
| **Detail Column** (1:N درون جدول master) | (از Master-Detail)                                   | `type: 'detail'` با staged add  | ✅ کامل         |
| **Lookup / Reference**                   | همان Flat                                            | `type: 'select'`                | ✅ ضمنی         |
| **Facade** (projection / composition)    | `BaseController` مستقیم (بدون Template)              | `GenericCrudPage` ✅ کامل       | ✅ کامل (فاز ۱) |

این هفت پایه، ~۸۵٪ دنیای CRUD را پوشش می‌دهند.

**نکته**: Facade تنها الگویی است که **Backend از Template استفاده نمی‌کند** — ولی **Frontend صد در صد از Generic استفاده می‌کند**. توضیح در بخش بعد.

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

---

## 🟠 Facade — Projection / Composition (پیاده‌شده در فرانت، غیر-Template در بک)

**چه چیزی**: موجودیتی که **جدول مستقیم در DB ندارد**. داده‌اش از یک یا چند سرویس دیگر composed/projected می‌شود.

**مثال در EPM**: `IndicatorValuePermission`

- جدول `IndicatorValuePermission` وجود ندارد
- داده‌ها از: `Permission` + `PermissionRule` + `PermissionAssignee` + `Indicator` (در ماژول Authorization) composed می‌شود
- Writer: `IAuthorizationPublicService` (public interface در Authorization)

**مثال‌های دیگر** (بالقوه): `Report`, `Dashboard Summary`, `UserActivityLog` (projection از جدول‌های چندگانه)

### تفاوت با Flat

| جنبه              | Flat                           | Facade                                    |
| ----------------- | ------------------------------ | ----------------------------------------- |
| **جدول DB**       | ✅ `DbSet<TEntity>`            | ❌ ندارد                                  |
| **Controller**    | `FlatEntityController`         | `BaseController` مستقیم                   |
| **Service**       | `FlatEntityServiceBase`        | `IIndicatorValuePermissionService` مستقیم |
| **Specs**         | `ISpecification<TEntity>`      | ندارد — query از سرویس دیگر               |
| **Batch**         | ✅ (BatchCreate/Update/Delete) | ❌ (معمولاً غیرضروری)                     |
| **SelectionList** | ✅                             | ❌ (بی‌معنی برای projection)              |
| **Frontend**      | `GenericCrudPage`              | `GenericCrudPage` ✅ یکسان                |

### چرا Backend از Template استفاده نمی‌کند

سه blocker بنیادین:

**۱. `FlatEntityServiceBase` نیاز به `IRepository<TDbContext, TEntity, TKey>` دارد** — یعنی `DbSet<TEntity>` در `DbContext`. `IndicatorValuePermission` جدول ندارد. اگر `TEntity = Permission` (موجود در Authorization) بدهیم، `EpmDbContext.Set<Permission>()` → crash (چون `Permission` در `AuthorizationDbContext` است).

**۲. `ISpecification<TEntity>` نیاز به `IQueryable<TEntity>` دارد.** Specification روی `DbSet` کار می‌کند. منبع داده facade سرویس دیگری است، نه `DbSet`.

**۳. `CreateEntity` و `ApplyChanges` روی entity کار می‌کنند** — ولی در Facade، ما `IAuthorizationPublicService.CreatePermissionAsync` صدا می‌زنیم، نه `Repository.AddAsync`. متدهای abstract `FlatEntityServiceBase` قابل پیاده‌سازی نیستند بدون دروغ.

**فشار دادن facade در قالب Flat = abstraction دروغین.** کنترلری که ۴۰٪ contractش (SelectionList، Batch) همیشه خالی/Fail برمی‌گرداند — کاربر کد گیج می‌شود.

### چرا Fake کردن Flat Controller را توصیه نمی‌کنیم

اگر `IndicatorValuePermissionController` از `FlatEntityController` ارث می‌برد:

- `GetSelectionList` همیشه `[]` برمی‌گرداند (بی‌معنی)
- `BatchCreate/Update/Delete` همیشه `BatchResult.Fail("not supported")`
- ۴ dummy type + ۲ rewite command (Update → `UpdateCommand<Guid>`، Delete → `DeleteCommand<Guid>`)

**نتیجه**: کنترلر شبیه Flat است ولی ۴۰٪ دروغ است. فردا کسی `GetSelectionList` صدا می‌زند فکر می‌کند empty است.

### چرا Real DB Entity + Sync را توصیه نمی‌کنیم

اگر جدول واقعی `IndicatorValuePermission` در EPM بسازیم و sync کنیم:

- **Duplicate source of truth** — اگر کسی در Authorization UI عوض کرد، اینجا out of sync
- **Sync complexity** — هر عملیات باید ۲ جا انجام دهد (local + Auth) — تراکنش distribute
- **Consistency** — اگر local موفق شد و Auth نه (یا برعکس)، چه؟

### Facade و Batch

**توصیه: Facade باید batch هم داشته باشد** (حتی اگر فعلاً استفاده نشود). دلایل:

1. **فرانت `CrudApi` interface همه‌ی سه batch را مجبور می‌کند** (`batchCreate`, `batchUpdate`, `batchDelete`) — TypeScript اجازه نمی‌دهد facade از آن‌ها فرار کند
2. **`GenericCrudPage` زیرساخت (bulk delete, save strategy) batch صدا می‌زند**:
   - bulk delete → `batchDelete` (همیشه، اگر `enableBulkDelete: true`)
   - دکمه «ذخیره تغییرات» → `batchCreate`/`batchUpdate`/`batchDelete` (اگر `hasChanges`)
   - inline add/edit → `batchCreate`/`batchUpdate`
3. **ارزان است** — batch برای Facade فقط یک loop روی عملیات تکی است (بدون topological sort، بدون `tempToReal` چون parent-child ندارد)

**پیاده‌سازی**: loop دستی در handler (نه `BatchCreateCommandHandler` Template).

چرا از Template استفاده نمی‌کنیم:

- `BatchCreateCommandHandler` نیاز به `IFlatCommandService<TEntity, ...>` دارد — `TEntity : BaseEntity`
- برای Facade، entity واقعی نداریم (`Permission` در `Authorization.Domain` است، EPM به آن reference ندارد)
- `PrepareCommandsAsync` (topological sort) برای tree است، برای Facade بی‌معنی

**الگوی loop**:

`````csharp
foreach (var cmd in request.Commands)
{
    try
    {
        var id = await _service.CreateAsync(cmd, ct);
        if (!string.IsNullOrEmpty(cmd.ClientTempId))
            itemResults[cmd.ClientTempId] = id.ToString();
    }
    catch (Exception ex)
    {
        errors.Add(ex.Message);
        if (!string.IsNullOrEmpty(cmd.ClientTempId))
            itemErrors[cmd.ClientTempId] = ex.Message;
    }
}
return new BatchResult<string>(...);
ClientTempId در command: CreateIndicatorValuePermissionCommand باید string? ClientTempId = null داشته باشد (فرانت خودکار در batch اضافه می‌کند، در single نمی‌فرستد).

---

## چک‌لیست

### Backend:
1. `CreateIndicatorValuePermissionCommand` — یک فیلد `ClientTempId`
2. `BatchIndicatorValuePermissionCommands.cs` — ۳ batch command + handler
3. `IndicatorValuePermissionController.cs` — ۳ endpoint + import

### مستندات:
4. `DATA_PATTERNS.md` — بخش «Facade و Batch»

### تست:
1. `pnpm tsc --noEmit` (فرانت تغییری نکرده ولی مطمئن شو)
2. Build backend
3. **تست bulk delete**:
   - صفحه IndicatorValuePermission → چند ردیف را انتخاب کن (Ctrl+Click)
   - دکمه «حذف (N)» در toolbar → تأیید
   - Network: `POST /api/epm/IndicatorValuePermission/delete/Batch` با `{ commands: [{ id }, ...] }`
   - Response: `{ succeeded: true, itemResults: { "guid1": true, ... } }`
   - لیست refresh → ردیف‌ها حذف شوند
   - در Authorization: Permissionها هم حذف شوند (چون `_service.DeleteAsync` → `_auth.DeletePermissionAsync`)

4. **تست batchCreate** (اگر inline add یا Excel را روزی فعال کردی):
   - فعلاً غیرممکن چون `enableAddInline: false` و `enableExcelImport: false`
   - ولی endpoint آماده است

---

## نکته‌ی مهم: `DeleteIndicatorValuePermissionCommand` چه شکلی است؟

فرانت `batchDelete` این را می‌فرستد:
```json
{ "commands": [{ "id": "guid1" }, { "id": "guid2" }] }
پس DeleteIndicatorValuePermissionCommand باید حداقل Id را داشته باشد (دارد — public record DeleteIndicatorValuePermissionCommand(Guid Id)).

اگر فیلد Title یا Description برای لاگ هم دارد، از فرانت نمی‌آید — optional است.


### الگوی Facade (کد صادقانه)

**Backend**:

````csharp
// Controller — BaseController مستقیم
[ApiController]
[Route("api/Epm/[controller]")]
[ResourceKey("epm.indicatorvaluepermission")]
public class IndicatorValuePermissionController : BaseController
{
    [HttpGet("GetList")]     // ← ۵ endpoint دستی
    [HttpGet("{id:guid}")]
    [HttpPost("Create")]
    [HttpPut("{id:guid}")]
    [HttpPost("delete/{id:guid}")]
}

// Service — بدون FlatEntityServiceBase
public interface IIndicatorValuePermissionService
{
    Task<PagedResult<IndicatorValuePermissionDto>> GetListAsync(...);
    Task<IndicatorValuePermissionDto?> GetByIdAsync(Guid id);
    Task<Guid> CreateAsync(CreateIndicatorValuePermissionCommand cmd);
    Task<bool> UpdateAsync(UpdateIndicatorValuePermissionCommand cmd);
    Task<bool> DeleteAsync(Guid id);
}

// Implementation — wraps IAuthorizationPublicService
public class IndicatorValuePermissionService : IIndicatorValuePermissionService
{
    private readonly IAuthorizationPublicService _auth;
    private readonly IRepository<EpmDbContext, Indicator, Guid> _indicators;  // برای resolve title

    // ─── Create ───
    // 1. GetResourceIdByKeyAsync("epm.indicatorvalue")
    // 2. GetOrCreateAssigneeAsync(type, assigneeId)
    // 3. BuildRules (Direct = 1 rule, Conditional = 1 rule)
    // 4. CreatePermissionAsync(Permission + Rules)

    // ─── List ───
    // 1. GetPermissionsAsync(resourceKey = "epm.indicatorvalue")
    // 2. Parse Mode از rules (Direct/Conditional/Custom)
    // 3. Resolve indicator titles برای Direct mode
    // 4. Map به DTO
}
Frontend — صد در صد Template:

IndicatorValuePermissionsManagementPage → GenericCrudPage

ColumnDef[] با render, minWidth, cellDoubleClickModal

pageFeatures با renderForm, enableView, paginationMode: 'server', stickyAction

createCrudApi factory (generic)

IndicatorValuePermissionForm → renderForm سطح ۱ (فرم سفارشی)

چه چیزی Frontend ساده‌تر می‌کند
Facade در backend، هیچ اثری روی UX فرانت ندارد:

لیست: همان GenericCrudPage با pagination/sort/search

Add/Edit: همان renderForm (فرم سفارشی)

View: همان enableView: true

Permission: همان permissionMode: 'full' + resourceKey

Relation/Detail: اگر لازم شد، همان قابلیت‌های Generic

قواعد Facade
Controller: BaseController مستقیم (نه FlatEntityController)

Service: interface مخصوص خودش، بدون وراثت از FlatEntityServiceBase

Endpoints: حداقل ۵ (GetList, GetById, Create, Update, Delete). Batch/SelectionList اختیاری — فقط اگر معنی دارند

UpdateCommand و DeleteCommand: می‌تواند از UpdateCommand<TKey> / DeleteCommand<TKey> ارث ببرد — این دو interface فقط Id می‌خواهند (بدون DB constraint). ساده‌تر

GetListQuery: می‌تواند IFlatListQuery را پیاده کند (Search, Take, Skip, SortBy, SortDirection) — چون این فقط interface است

در فرانت: صد در صد GenericCrudPage (یا GenericTreeCrudPage اگر facade درختی باشد)

Resource: در Authorization باید تعریف شود (epm.indicatorvaluepermission) + [ResourceKey] روی controller

آینده: FacadeController در Template
اگر facades دیگری آمد (Report, Summary, Dashboard):

یک FacadeController سبک در Template بساز (~۵۰ خط)

۵ endpoint استاندارد: GetList, GetById, Create, Update, Delete

بدون Batch، بدون SelectionList

IndicatorValuePermissionController از آن ارث می‌برد

صرفه‌جویی: ~۳۰ خط boilerplate در هر facade

شرط: ۲+ facade موجود. تا ۱ facade، YAGNI.

آینده: EntityPermissionFacade (اگر permission facadeها بیشتر شد)
اگر برای epm.categorypermission, epm.reportpermission, ... هم facade بسازیم:

یک EntityPermissionFacade<TDto, TCreateCmd, TUpdateCmd> در EPM.Application

پارامترها: resourceKey, idField, lookup, conditionCatalog, mapper

صرفه‌جویی: ~۸۰٪ کد service برای هر permission facade

شرط: ۲+ permission facade. تا ۱، YAGNI.

---

## تغییر ۳ — بخش «خلاصه» (جایگزین)

بخش `## خلاصه — کدام الگو به Generic اضافه می‌شود` را با این جایگزین کن:

```markdown
## خلاصه — کدام الگو به Generic اضافه می‌شود

| الگو | نیاز به تغییر Generic | نیاز به Template (Backend) | نیاز به صفحه‌ی جدید |
|---|---|---|---|
| **Flat** | ✅ (موجود) | ✅ `FlatEntityController` (موجود) | — |
| **Tree** | ✅ (موجود) | ✅ `TreeEntityController` (موجود) | — |
| **Master-Detail** | ✅ (موجود) | ✅ `MasterDetailController` (موجود) | — |
| **Association** | ✅ (موجود) | ✅ `AssociationController` (موجود) | — |
| **Detail Column** | ✅ (موجود) | — | — |
| **Facade** | ✅ `GenericCrudPage` (موجود) | ❌ `BaseController` مستقیم | — |
| **M:N با Attributes** | ✅ `relationConfig.mode: 'modal-edit'` (آینده) | ✅ (آینده) | — |
| **Nested Master-Detail** | ✅ recursive `GenericMasterDetailPage` (آینده) | ✅ (آینده) | ✅ (آینده) |
| **State Machine** | ✅ `type: 'state'` (آینده) | ✅ backend endpoint (آینده) | — |
| **Audit Trail** | ✅ `type: 'audit'` (آینده) | ✅ AuditLog table (آینده) | — |
| **Ordered Details** | ✅ `detailConfig.reorderable` (آینده) | ✅ (آینده) | — |
| **Aggregate/Computed** | ✅ `type: 'aggregate'` (آینده) | — | — |
| **Soft-Delete Trash** | ✅ `pageFeatures.enableTrash` (آینده) | ✅ (آینده) | — |
| **Lookup Entities** | ❌ (flat است) | ❌ (Flat) | ✅ `LookupManagementPage` |
| **Localized** | ✅ `type: 'localized'` (آینده) | ✅ (آینده) | — |

**۷ الگو** نیاز به کامپوننت جنریک دارند. **Facade** Generic مشترک را استفاده می‌کند (فقط backend متفاوت است).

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
| **Facade** | Entity که جدول مستقیم ندارد — projection از چند سرویس دیگر |
| **Projection** | نمای محاسبه‌شده از داده‌های دیگر (بدون persist) |
| **Composition** | ترکیب چند منبع داده در یک DTO |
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

`````

```

```
