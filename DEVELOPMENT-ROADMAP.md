
```markdown
# EPM Development Roadmap

> داکیومنت زنده — در هر مرحله آپدیت می‌شود.

| | |
|---|---|
| **Version** | 1.0 |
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

### DI

- `AddScoped<ConcreteService>()` + `AddScoped<IInterface>(sp => sp.GetRequiredService<ConcreteService>())`
- یک instance در طول request بین همه‌ی interfaceها

---

## ۲. وضعیت فعلی (Snapshot)

### ✅ تکمیل‌شده

| ID | آیتم | تاریخ |
|---|---|---|
| — | `Template.Domain` — ۶ marker interface | — |
| — | `Template.Application` — Flat/Tree/Association/MasterDetail service baseها | — |
| — | `Template.Application` — Command/Query/Handler baseها | — |
| — | `Template.Application` — `BatchCreateTreeCommandHandler` (tempId resolution) | — |
| — | `Template.Presentation` — ۴ base controller + `AuthorizeResourceByKey` | — |
| — | `Template.Application` — `IFlatListQuery` refactor (حذف `GetListWithFilters`) | — |
| — | `EPM.Domain` — `Category`, `Indicator`, `IndicatorCategory`, `IndicatorValue` به markerها migrate شدند | — |
| — | `EPM.Application` — همه‌ی command/query به base handlerها migrate شدند | — |
| — | `EPM.Infrastructure` — ۴ سرویس concrete (`CategoryService`, `IndicatorService`, `IndicatorCategoryService`, `IndicatorValueService`) | — |
| — | `EPM.Presentation` — ۴ کنترلر thin | — |
| — | `IAssociationEntity` به ۴ پارامتر (پشتیبانی از `int↔Guid` برای `ClaimUserOnIndicator`) | — |
| — | `MediatR LoggingBehavior` (در Core موجود) | pre-existing |

### 📦 وضعیت پروژه‌ها

| پروژه | وضعیت |
|---|---|
| `Template.Infrastructure` | ✅ placeholder — عمداً خالی |
| `Template.Application.Tests` | ⬜ ندارد |
| `EPM.Infrastructure/Migrations` | ⏸ مدیریت جدا |

---

## ۳. Backlog

### 🔴 P0 — قبل از هر ماژول جدید

| ID | عنوان | توضیح | فایل‌های اثرپذیر | Effort | Status |
|---|---|---|---|---|---|
| **P0-01** | `GET /{id}` — single record endpoint | فرانت برای صفحه‌ی ویرایش نیاز به refresh تک‌رکورد دارد. `IFlatQueryService.GetSingleAsync` + `GetSingleQuery` abstract + handler + endpoint در `FlatEntityController`. | `Template.Application/Abstractions/IFlatQueryService.cs`<br>`Template.Application/Common/Queries/GetSingleQuery.cs` (new)<br>`Template.Application/Common/Handlers/GetSingleQueryHandler.cs` (new)<br>`Template.Application/Common/Services/FlatEntityServiceBase.cs`<br>`Template.Presentation/Controllers/Base/FlatEntityController.cs`<br>`EPM.Application/Queries/Categories/GetCategoryByIdQuery.cs` (new)<br>`EPM.Application/Queries/Indicators/GetIndicatorByIdQuery.cs` (new) | M | ⬜ |
| **P0-02** | Cycle detection در tree batch create | `A→B` و `B→A` الان ممکن است. باید parent chain چک شود، self-reference هم. | `Template.Application/Common/Handlers/BatchCreateTreeCommandHandler.cs` | S | ⬜ |
| **P0-03** | `ExceptionBehavior` + `ProblemDetails` | نگاشت متمرکز: `KeyNotFoundException`→404، `InvalidOperationException`→409، `ArgumentException`→400، `UnauthorizedAccessException`→403. خروجی `ProblemDetails` (RFC 7807). | `Template.Application/Common/Behaviors/ExceptionBehavior.cs` (new)<br>`Template.Application/DependencyInjection/ServiceCollectionExtensions.cs`<br>`Template.Presentation/Controllers/Base/TemplateControllerBase.cs` (new)<br>`Core` یا `Core.Presentation` — بررسی `Result.Fail` هم باید `ProblemDetails` بدهد | M | ⬜ |
| **P0-04** | `CancellationToken` propagation در auth filter | الان `CancellationToken.None` — request لغوشده هم auth را ادامه می‌دهد. | `Template.Presentation/Filters/AuthorizeResourceByKeyAttribute.cs` | XS | ⬜ |
| **P0-05** | audit `ValidateCreateAsync`/`ValidateUpdateAsync` در `IndicatorValueService` | الان هیچ‌کدام `IsRemove` را چک نمی‌کنند. رفتار DB unique index را باید تأیید کنیم. اگر index فیلترشده نباشد → رفتار فعلی درست است. ولی باید مکتوب شود. | `EPM.Infrastructure/Services/IndicatorValues/IndicatorValueService.cs`<br>`EPM.Infrastructure/Configurations/IndicatorValueConfiguration.cs` | XS | ⬜ |

### 🟡 P1 — بعد از P0، به ترتیب

| ID | عنوان | توضیح | فایل‌های اثرپذیر | Effort | Status |
|---|---|---|---|---|---|
| **P1-01** | `TransactionBehavior` (MediatR) | هر `IRequest` که `SaveAsync` دارد در یک تراکنش. لازم برای handlerهای multi-save. | `Template.Application/Common/Behaviors/TransactionBehavior.cs` (new)<br>`Template.Application/DependencyInjection/ServiceCollectionExtensions.cs` | M | ⬜ |
| **P1-02** | `AuditFieldsBehavior` | `CreatedBy`/`ModifiedBy` از `IHttpContextAccessor` پر شود. | `Template.Application/Common/Behaviors/AuditFieldsBehavior.cs` (new)<br>`Core.Domain.Common.EntityProperties.IAuditableEntity` (بدون تغییر) | S | ⬜ |
| **P1-03** | `sortBy` whitelist | الان `sortBy=foo` → SQL error → 500. باید per-entity whitelist. | `Template.Application/Specifications/Common/SortWhitelist.cs` (new)<br>`CategorySearchSpec`, `IndicatorSearchSpec`, `IndicatorValueListSpec` | S | ⬜ |
| **P1-04** | `take` upper bound | `take=10000` → query سنگین. سقف ~۵۰۰. | `Template.Application/Common/Services/FlatEntityServiceBase.cs`<br>`MasterDetailServiceBase.cs` | XS | ⬜ |
| **P1-05** | `UpsertIndicatorValueCommand` | برای import. upsert در یک `SaveAsync`. | `EPM.Application/Commands/IndicatorValues/UpsertIndicatorValueCommand.cs` (new)<br>`EPM.Infrastructure/Services/IndicatorValues/IndicatorValueService.cs` | M | ⬜ |
| **P1-06** | Restore endpoint (soft-delete) | `SetIsRemove(false)`. | `Template.Application/Common/Commands/RestoreCommand.cs` (new)<br>`Template.Application/Common/Handlers/RestoreCommandHandler.cs` (new)<br>`Template.Presentation/Controllers/Base/FlatEntityController.cs` | S | ⬜ |
| **P1-07** | Export endpoint | `ResourcePermissions.CanExport` وجود دارد ولی endpoint ندارد. | `Template.Presentation/Controllers/Base/FlatEntityController.cs` | M | ⬜ |
| **P1-08** | `ChangeIndicatorValueEvent` | `IndicatorValueService.RaiseChangeEvent` الان no-op — cache `epm:indicator:*` invalidate نمی‌شود. | `EPM.Application/Events/IndicatorValues/ChangeIndicatorValueEvent.cs` (new)<br>`EPM.Infrastructure/Services/IndicatorValues/IndicatorValueService.cs` | S | ⬜ |
| **P1-09** | `RecordPermissions` از `IAuthorizationProcessor` | `MapToDto` الان `RecordPermissions(true, true, null)` هاردکد. | همه‌ی `MapToDto` در سرویس‌های concrete + یک helper در `Template.Application/Common/Services/` | M | ⬜ |
| **P1-10** | `IndicatorValueService` — business rule در `ValidateUpdateAsync` | check `IsRemove` هم اضافه شود اگر index فیلترشده نیست | `EPM.Infrastructure/Services/IndicatorValues/IndicatorValueService.cs` | XS | ⬜ |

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

---

## ۵. Change Log

| تاریخ | نسخه | تغییر | نویسنده |
|---|---|---|---|
| — | 1.0 | نسخه‌ی اولیه | — |

---

## ۶. Appendix — نکات طراحی مهم

### چرا `IAssociationEntity` ۴ پارامتر دارد؟
`ClaimUserOnIndicator` یک طرف `int` (userId) و طرف دیگر `Guid` (indicatorId) دارد. ۲ پارامتر (`TKey`) کافی نبود.

### چرا `BatchCreateTreeCommandHandler` مستقل است؟
`ClientTempId` resolution یک مکانیزم generic است — هر tree entity (Menu, Location, OrgUnit, ...) به آن نیاز دارد.

### چرا `Template.Infrastructure` خالی است؟
`Core.Infrastructure` همه‌ی primitiveها را دارد. `Template.Infrastructure` فقط برای چیزهایی است که **مشترک بین چند ماژول** و **مربوط به framework** هستند. premature abstraction بدتر از نبودن است.

### چرا `MasterDetailServiceBase` یک `TMaster` type param دارد؟
برای navigation و joinهای آینده (`FindBySpecAsync` + `Include`). فعلاً استفاده نمی‌شود، ولی برای `IndicatorValue`→`Indicator` لازم خواهد شد.

---

## ۷. Conventions — قواعد کدنویسی

- هیچ controller/command/service جدیدی نباید مستقیم از `Template.*` استفاده کند — همیشه interface در `EPM.Application/Abstractions/` بساز و از آن ارث‌بری کن
- برای هر موجودیت جدید، ۳ فایل interface (`IEntityService`, `IEntityQueryService`, `IEntityCommandService`) — حتی اگر خالی باشند
- `[ResourceKey("...")]` روی هر controller الزامی است
- همه‌ی `SaveAsync` باید از داخل `TransactionBehavior` (بعد از P1-01) اجرا شود
- برای هر الگوی جدید، ۴ فایل: Domain interface + Application service/handler + Presentation controller + EPM concrete
```

---

## سؤال‌های تأیید

1. **مسیر فایل:** `NexusPlatform/DOCS/DEVELOPMENT-ROADMAP.md`؟ یا جای دیگری (مثلاً `NexusPlatform/DEVELOPMENT-ROADMAP.md`)?
2. **محتوای P0:** ۵ آیتم کافی است؟ چیزی جا افتاده؟
3. **P1:** ۱۰ آیتم — چیزی نیست که باید اضافه یا حذف شود؟
4. **P2:** آیتم‌های `ClaimUserOnIndicator` و `MapItem` را در P2 گذاشتم ولی می‌دانی که framework آماده است. OK؟
5. **Conventions (بخش ۷):** آیتم «interface حتی اگر خالی» را از مکالمه‌ی قبلی برداشتم. درست است؟
6. **Appendix:** نکات طراحی — چیزی هست که باید اضافه شود؟

بعد از تأیید، فایل را ذخیره می‌کنی (خودت یا من کد کامل می‌دهم اگر بخواهی در قالب `write` مستقیم). سپس از **P0-01** شروع می‌کنیم.