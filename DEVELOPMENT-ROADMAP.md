## محتوای کامل (v1.1)

```markdown
# EPM Development Roadmap

> داکیومنت زنده — در هر مرحله آپدیت می‌شود.

| | |
|---|---|
| **Version** | 1.1 |
| **Last Updated** | 2025-06-XX |
| **Owner** | EPM Team |
| **Scope** | Template.* framework + EPM.* module |

---

## ۰. نحوه‌ی استفاده

- هر آیتم یک ID دارد: `P0-01`, `P1-03`, ...
- وضعیت‌ها: `⬜ TODO` · `🚧 In Progress` · `✅ Done` · `❌ Rejected` · `⏸ Deferred`
- قبل از شروع کار: وضعیت را `🚧` کن و تاریخ بزن
- بعد از اتمام: به `✅` تغییر بده و در `Change Log` ثبت کن
- اگر آیتم جدیدی حین کار پیدا شد: به لیست اضافه کن، **حذف نکن**

---

## ۱. نمای کلی معماری

```
┌──────────────────────────────────────────────┐
│ EPM.*      (کد دامنه: Category, Indicator, ...)  │
└──────────────────────────────────────────────┘
              ↓ references
┌──────────────────────────────────────────────┐
│ Template.* (فریم‌ورک: ۴ الگو)                 │
└──────────────────────────────────────────────┘
              ↓ references
┌──────────────────────────────────────────────┐
│ Core.*     (primitives: Repository, UoW, ...)  │
└──────────────────────────────────────────────┘
```

### چهار الگوی Template

| الگو | Marker (Domain) | Service Base | Controller Base |
|---|---|---|---|
| **Flat** | `IHasCode` `IHasTitle` `IHasDescription` `IHasOrderNum` | `FlatEntityServiceBase` | `FlatEntityController` |
| **Tree** | `IHierarchicalStructureEntity` + Flat markers | `TreeEntityServiceBase` | `TreeEntityController` |
| **Association M:N** | `IAssociationEntity<TLeft,TRight,TLeftKey,TRightKey>` | `AssociationServiceBase` | `AssociationController` |
| **Master-Detail 1:N** | `IDetailEntity<TMasterKey>` | `MasterDetailServiceBase` | `MasterDetailController` |

### Authorization

- `[ResourceKey("epm.xxx")]` روی کنترلر
- `[AuthorizeResourceByKey("View|Create|Edit|Delete")]` روی هر endpoint
- فیلتر در `Template.Presentation/Filters/AuthorizeResourceByKeyAttribute.cs`
- **`CancellationToken` از `HttpContext.RequestAborted` propagate می‌شود**

### Error Handling

- **`GlobalExceptionHandler`** (P0-03) — نگاشت متمرکز استثناها به `ProblemDetails` (RFC 7807)
- نگاشت: `KeyNotFoundException` → 404 · `InvalidOperationException` → 409 · `ArgumentException` → 400 · `UnauthorizedAccessException` → 403 · سایر → 500
- **handlerهای MediatR نباید `try/catch` بزنند** — `GlobalExceptionHandler` مسئول است
- **batch handlerها استثنا:** `try/catch` per-item برای `BatchResult` نگه داشته می‌شود

### DI

- `AddScoped<ConcreteService>()` + `AddScoped<IInterface>(sp => sp.GetRequiredService<ConcreteService>())`
- یک instance در طول request بین همه‌ی interfaceها

### Endpointهای استاندارد Flat/Tree

| Method | Route | توضیح |
|---|---|---|
| `GET` | `GetList` | صفحه‌بندی‌شده + فیلتر + sort |
| `GET` | `GetSelectionList` | برای dropdown |
| `GET` | `{id}` | **تک‌رکورد (P0-01)** |
| `POST` | `Create` | ایجاد |
| `POST` | `Batch` | ایجاد دسته‌ای |
| `PUT` | `{id}` | بروزرسانی |
| `PUT` | `Batch` | بروزرسانی دسته‌ای |
| `POST` | `delete/{id}` | حذف (soft) |
| `POST` | `delete/Batch` | حذف دسته‌ای |

---

## ۲. وضعیت فعلی (Snapshot)

### ✅ تکمیل‌شده — Template Framework

| ID | آیتم | تاریخ |
|---|---|---|
| — | `Template.Domain` — ۶ marker interface | — |
| — | `Template.Application` — Flat/Tree/Association/MasterDetail service baseها | — |
| — | `Template.Application` — Command/Query/Handler baseها | — |
| — | `Template.Application` — `BatchCreateTreeCommandHandler` (tempId resolution + **topological sort + cycle detection**) | P0-02 |
| — | `Template.Presentation` — ۴ base controller + `AuthorizeResourceByKey` | — |
| — | `Template.Presentation` — **`GlobalExceptionHandler` + `ProblemDetails`** | P0-03 |
| — | `Template.Application` — **`GetSingleQuery` + handler + `GetSingleAsync`** | P0-01 |
| — | `Template.Application` — `IFlatListQuery` refactor | — |
| — | `MediatR LoggingBehavior` (در Core موجود) | pre-existing |

### ✅ تکمیل‌شده — EPM Module

| ID | آیتم | تاریخ |
|---|---|---|
| — | `EPM.Domain` — ۴ موجودیت migrate به markerها | — |
| — | `EPM.Application` — همه‌ی command/query به base handlerها migrate شدند | — |
| — | `EPM.Infrastructure` — ۴ سرویس concrete | — |
| — | `EPM.Presentation` — ۴ کنترلر thin + **`GET /{id}`** | P0-01 |
| — | **`P0-05`** — audit `ValidateCreateAsync`/`ValidateUpdateAsync` (توضیح رفتار soft-delete vs unique index) | P0-05 |

### 📦 وضعیت پروژه‌ها

| پروژه | وضعیت |
|---|---|
| `Template.Infrastructure` | ✅ placeholder — عمداً خالی |
| `Template.Application.Tests` | ⬜ ندارد |
| `EPM.Infrastructure/Migrations` | ⏸ مدیریت جدا |

---

## ۳. Backlog

### 🔴 P0 — قبل از هر ماژول جدید ✅ همه تمام شد

| ID | عنوان | توضیح | Effort | Status |
|---|---|---|---|---|
| **P0-01** | `GET /{id}` — single record endpoint | `GetSingleQuery<TDto,TKey>` abstract + `GetSingleQueryHandler` + `IFlatQueryService.GetSingleAsync` + `FlatEntityController.GetById` + `MakeGetByIdQuery` abstract + concrete queryها برای Category/Indicator | M | ✅ Done |
| **P0-02** | Cycle detection در tree batch create | `BatchCreateTreeCommandHandler` — DFS cycle detection + topological sort (parents before children). `BatchCreateCommandHandler` یک `PrepareCommandsAsync` hook گرفت. | S | ✅ Done |
| **P0-03** | `GlobalExceptionHandler` + `ProblemDetails` | `GlobalExceptionHandler : IExceptionHandler` با نگاشت متمرکز. `try/catch` از همه‌ی base handlerها حذف شد (به‌جز batch که per-item `BatchResult` می‌دهد). `AddTemplatePresentation()` extension. `Program.cs`: `app.UseExceptionHandler();` | M | ✅ Done |
| **P0-04** | `CancellationToken` propagation در auth filter | `_provider.SetUserData(context.HttpContext.RequestAborted)` | XS | ✅ Done |
| **P0-05** | Audit `ValidateCreateAsync`/`ValidateUpdateAsync` | توضیح رفتار DB unique index (بدون `HasFilter`) در XML doc + در `DEVELOPMENT-ROADMAP` Appendix. اگر index در آینده filtered شد، این متد هم باید `IsRemove == false` بگیرد. | XS | ✅ Done |

### 🟡 P1 — به ترتیب

| ID | عنوان | توضیح | فایل‌های اثرپذیر | Effort | Status |
|---|---|---|---|---|---|
| **P1-01** | `TransactionBehavior` (MediatR) | هر `IRequest` که `SaveAsync` دارد در یک تراکنش. لازم برای handlerهای multi-save. | `Template.Application/Common/Behaviors/TransactionBehavior.cs` (new)<br>`Template.Application/DependencyInjection/ServiceCollectionExtensions.cs` | M | ⬜ |
| **P1-02** | `AuditFieldsBehavior` | `CreatedBy`/`ModifiedBy` از `IHttpContextAccessor` پر شود. | `Template.Application/Common/Behaviors/AuditFieldsBehavior.cs` (new) | S | ⬜ |
| **P1-03** | `sortBy` whitelist | الان `sortBy=foo` → SQL error → 500. باید per-entity whitelist. | `Template.Application/Specifications/Common/SortWhitelist.cs` (new)<br>`CategorySearchSpec`, `IndicatorSearchSpec`, `IndicatorValueListSpec` | S | ⬜ |
| **P1-04** | `take` upper bound | `take=10000` → query سنگین. سقف ~۵۰۰. | `FlatEntityServiceBase.cs`<br>`MasterDetailServiceBase.cs` | XS | ⬜ |
| **P1-05** | `UpsertIndicatorValueCommand` | برای import. upsert در یک `SaveAsync`. | `EPM.Application/Commands/IndicatorValues/UpsertIndicatorValueCommand.cs` (new)<br>`IndicatorValueService.cs` | M | ⬜ |
| **P1-06** | Restore endpoint (soft-delete) | `SetIsRemove(false)`. | `RestoreCommand.cs` (new)<br>`RestoreCommandHandler.cs` (new)<br>`FlatEntityController.cs` | S | ⬜ |
| **P1-07** | Export endpoint | `ResourcePermissions.CanExport` وجود دارد ولی endpoint ندارد. | `FlatEntityController.cs` | M | ⬜ |
| **P1-08** | `ChangeIndicatorValueEvent` | `IndicatorValueService.RaiseChangeEvent` الان no-op — cache `epm:indicator:*` invalidate نمی‌شود. | `EPM.Application/Events/IndicatorValues/ChangeIndicatorValueEvent.cs` (new)<br>`IndicatorValueService.cs` | S | ⬜ |
| **P1-09** | `RecordPermissions` از `IAuthorizationProcessor` | `MapToDto` الان `RecordPermissions(true, true, null)` هاردکد. | همه‌ی `MapToDto` در سرویس‌های concrete + یک helper در `Template.Application/Common/Services/` | M | ⬜ |
| **P1-10** | `IndicatorValueService` — business rule در `ValidateUpdateAsync` | check `IsRemove` هم اضافه شود اگر index فیلترشده نیست (وابسته به P0-05) | `IndicatorValueService.cs` | XS | ⬜ |

### 🟢 P2 — بعداً / بر اساس نیاز

| ID | عنوان | توضیح | Status |
|---|---|---|---|
| **P2-01** | `Template.Application.Tests` scaffold | تست پایه برای base handlerها + specها | ⬜ |
| **P2-02** | `Template.Infrastructure` populate | `BaseEntityTypeConfiguration<T>`, `TemplateCacheKeys` — فقط وقتی نیاز واقعی پیدا شد | ⏸ |
| **P2-03** | Multi-tenancy hooks (`ITenantProvider`) | لازم برای SaaS | ⏸ |
| **P2-04** | API versioning | `api/v1/Epm/...` — مهاجرت routeها | ⏸ |
| **P2-05** | Rate limiting attributes | per-resource | ⏸ |
| **P2-06** | Ownership-based filtering | `AuthorizeResourceByKeyFilter` فعلاً check level-level. برای row-level نیاز به spec | ⏸ |
| **P2-07** | Concurrency control (RowVersion/ETag) | optimistic concurrency برای edit | ⏸ |
| **P2-08** | Telemetry/metrics | OpenTelemetry برای handlerها | ⏸ |
| **P2-09** | `ClaimUserOnIndicator` پیاده‌سازی | الان framework آماده است (`IAssociationEntity<..., int, Guid>`). پیاده‌سازی entity + ۵ فایل concrete | ⏸ |
| **P2-10** | `MapItem` (۳-طرفه association) | خارج از `IAssociationEntity` — نیاز به interface جدید | ⏸ |
| **P2-11** | bulk import از Excel | `IExcelImporter` + endpoint | ⏸ |

---

## ۴. Out of Scope / Rejected

| عنوان | دلیل |
|---|---|
| استفاده از `OData` | تصمیم گرفته شد با specهای سفارشی برویم |
| `AutoMapper` | map دستی — کنترل بیشتر، performance بهتر |
| Dapper برای read-model | فعلاً EF کافی است — بازنگری در فاز reporting |
| GraphQL | REST + template framework کافی است |
| `try/catch` در base handlerهای غیر-batch | `GlobalExceptionHandler` مسئول است — DRY |

---

## ۵. Change Log

| تاریخ | نسخه | تغییر | نویسنده |
|---|---|---|---|
| — | 1.0 | نسخه‌ی اولیه | — |
| 2025-06-XX | 1.1 | P0-01 تا P0-05 تکمیل شد:<br>• `GET /{id}` در `FlatEntityController`<br>• Cycle detection + topological sort در `BatchCreateTreeCommandHandler`<br>• `GlobalExceptionHandler` + `ProblemDetails` (RFC 7807)<br>• حذف `try/catch` از base handlerها<br>• `CancellationToken` propagation در auth filter<br>• audit و مستندسازی رفتار `ValidateCreateAsync`/`ValidateUpdateAsync` | — |

---

## ۶. Appendix — نکات طراحی مهم

### چرا `IAssociationEntity` ۴ پارامتر دارد؟
`ClaimUserOnIndicator` یک طرف `int` (userId) و طرف دیگر `Guid` (indicatorId) دارد. ۲ پارامتر (`TKey`) کافی نبود.

### چرا `BatchCreateTreeCommandHandler` مستقل است؟
`ClientTempId` resolution یک مکانیزم generic است — هر tree entity (Menu, Location, OrgUnit, ...) به آن نیاز دارد. علاوه بر این، **cycle detection و topological sort** هم در همین base انجام می‌شود (P0-02):
- DFS cycle detection → اگر `A→B` و `B→A` در batch، خطا
- Topological sort → والدین قبل از فرزندان ساخته می‌شوند
- `PrepareCommandsAsync` hook در `BatchCreateCommandHandler` — برای overrideهای دیگر

### چرا `Template.Infrastructure` خالی است؟
`Core.Infrastructure` همه‌ی primitiveها را دارد. `Template.Infrastructure` فقط برای چیزهایی است که **مشترک بین چند ماژول** و **مربوط به framework** هستند. premature abstraction بدتر از نبودن است.

### چرا `MasterDetailServiceBase` یک `TMaster` type param دارد؟
برای navigation و joinهای آینده (`FindBySpecAsync` + `Include`). فعلاً استفاده نمی‌شود، ولی برای `IndicatorValue`→`Indicator` لازم خواهد شد.

### چرا `GlobalExceptionHandler` و حذف `try/catch`؟
- **DRY:** هر handler ۵-۱۰ خط `try/catch` داشت که یکسان بود
- **Semantics واحد:** نگاشت exception→HTTP در یک نقطه
- **`ProblemDetails`:** استاندارد RFC 7807
- **batch استثناست:** batch handlerها `try/catch` per-item نگه می‌دارند چون `BatchResult` می‌خواهند (نه exception). این طراحی conscious است.
- **concrete handlerها می‌توانند `try/catch` محلی داشته باشند** اگر semantics خاصی بخواهند (مثلاً `CreateCategoryCommandHandler` که `ParentId` نامعتبر را به `Result.Fail` تبدیل می‌کند).

### چرا `ValidateCreateAsync`/`ValidateUpdateAsync` در `IndicatorValueService` شامل `IsRemove` نیستند؟
DB unique index `UNQ_IndicatorValue` **بدون `HasFilter`** است، پس رکوردهای soft-deleted (IsRemove=true) هم کلید یکتا را اشغال می‌کنند. برای هم‌راستایی با رفتار DB، validation هم شامل soft-deleted است. **اگر روزی index به filtered تغییر کرد** (`HasFilter("[IsRemove] = 0")`)، این متد هم باید `x.IsRemove == false` بگیرد.

### چرا `ILogger` در handlerهای base (بعد از P0-03) نگه داشته شد؟
- **سازگاری:** concrete handlerها `ILogger<T>` می‌گیرند و `base(logger)` صدا می‌زنند
- **آمادگی:** log سطح info/warn در business logic هنوز توسط handlerها انجام می‌شود
- **بدون هزینه:** `ILogger` abstraction سبک است
- **تفکیک مسئولیت:** `GlobalExceptionHandler` مسئول error logging است، نه همه‌ی logging

---

## ۷. Conventions — قواعد کدنویسی

- هیچ controller/command/service جدیدی نباید مستقیم از `Template.*` استفاده کند — همیشه interface در `EPM.Application/Abstractions/` بساز و از آن ارث‌بری کن
- برای هر موجودیت جدید، interface در `EPM.Application/Abstractions/` — حتی اگر خالی باشد
- `[ResourceKey("...")]` روی هر controller الزامی است
- همه‌ی `SaveAsync` باید از داخل `TransactionBehavior` (بعد از P1-01) اجرا شود
- برای هر الگوی جدید، ۴ فایل: Domain interface + Application service/handler + Presentation controller + EPM concrete
- **`try/catch` در base handlerها ممنوع** — `GlobalExceptionHandler` مسئول است. فقط batch handlerها و concrete handlerهای خاص (که semantics متفاوت می‌خواهند) مجازند.
- **همه‌ی `Task`ها `CancellationToken` بگیرند** — از `HttpContext.RequestAborted` (در auth filter) propagate شود.
```

---

## خلاصه‌ی آپدیت

| بخش | تغییر |
|---|---|
| `Version` | 1.0 → **1.1** |
| `Last Updated` | تاریخ امروز |
| `۱. Authorization` | + یک خط `CancellationToken` propagation |
| `۱. Error Handling` | بخش جدید — `GlobalExceptionHandler` |
| `۱. Endpointها` | + یک ردیف `GET {id}` |
| `۲. Snapshot — Template` | + ۲ ردیف (P0-02, P0-03) |
| `۲. Snapshot — EPM` | + ۲ ردیف (P0-01, P0-05) |
| `۳. P0` | عنوان «✅ همه تمام شد» + Status همه ✅ + جزئیات تکمیل |
| `۴. Rejected` | + یک ردیف `try/catch` ممنوع |
| `۵. Change Log` | + نسخه 1.1 با جزئیات P0 |
| `۶. Appendix` | + ۳ بخش جدید (P0-02, P0-03, P0-05) + بازنویسی بخش P0-05 |
| `۷. Conventions` | + ۲ قاعده (`try/catch` ممنوع، `CancellationToken`) |

---
