
# Authorization Module — راهنمای کنترل دسترسی

این سند کامل نحوه‌ی مدل دسترسی، اولویت‌ها، و اعمال فیلترها در ماژول Authorization را تشریح می‌کند. هدف این است که هر توسعه‌دهنده یا admin بداند یک permission «چطور» کار می‌کند و چرا یک کاربر به یک resource دسترسی دارد یا ندارد.

---

## فهرست

1. [نمای کلی](#1-نمای-کلی)
2. [موجودیت‌ها](#2-موجودیتها)
3. [مدل Permission](#3-مدل-permission)
4. [مدل اولویت (Priority)](#4-مدل-اولویت)
5. [Implicit Read — خواندن ضمنی](#5-implicit-read--خواندن-ضمنی)
6. [Read Deny Rule](#6-read-deny-rule)
7. [Rules — فیلترهای دینامیک](#7-rules--فیلترهای-دینامیک)
8. [Scope — محدوده‌ی داده](#8-scope--محدودهی-داده)
9. [بازه‌ی اعتبار](#9-بازهی-اعتبار)
10. [نقاط اعمال (Enforcement Points)](#10-نقاط-اعمال)
11. [Cache](#11-cache)
12. [قراردادهای داده](#12-قراردادهای-داده)
13. [مثال‌ها](#13-مثالها)
14. [خلاصه‌ی قوانین](#14-خلاصهی-قوانین)

---

## 1. نمای کلی

مدل دسترسی مبتنی بر **Permission-based** با این ایده:

> «چه کسی (assignee) روی چه چیزی (resource) چه کاری (action) را می‌تواند انجام دهد؟»

هر Permission شامل این پنج بخش است:

- **Assignee** — چه کسی (User / Party / Post / Role)
- **Resource** — روی چه چیزی (مثلاً `epm.indicatorvalue`)
- **Action** — چه کاری (Read / Create / Update / Delete / Export / Full)
- **Effect** — مجاز (Allow) یا غیرمجاز (Deny)
- **الگوهای محدودکننده** — Rules (فیلتر) و Scope (محدوده) و EffectiveFrom/ExpiresAt (زمان)

**نکته‌ی مهم**: برخلاف سیستم‌های ساده که «یک permission برای یک resource» دارند، اینجا **هر permission می‌تواند با Rules و Scope محدودتر شود** — یعنی همان permission روی بعضی رکوردها اعمال می‌شود و روی بعضی نه.

---

## 2. موجودیت‌ها

### `Permission`

| فیلد | معنا |
|---|---|
| `Id` | شناسه‌ی یکتا (Guid) |
| `Code` | کد خوانا (مثل `P-00001`) — برای پیدا کردن راحت |
| `FkResourceId` | به `Resource` |
| `FkPermissionAssigneeId` | به `PermissionAssignee` (نه به User.Id مستقیم) |
| `Action` | `Read` / `Create` / `Update` / `Delete` / `Export` / `Full` |
| `Effect` | `Allow` یا `Deny` |
| `IsActive` | فعال/غیرفعال |
| `EffectiveFrom` / `ExpiresAt` | بازه‌ی اعتبار (اختیاری) |
| `Rules[]` | فیلتر دینامیک (محدود کردن به بعضی رکوردها) |
| `Scopes[]` | محدوده‌ی داده (Self/Unit/…) |

### `PermissionRule`

| فیلد | معنا |
|---|---|
| `FieldName` | نام فیلد روی entity (مثل `FkIndicatorId` یا `Type`) |
| `Operator` | `Equal` / `NotEqual` / `GreateThan` / `LessThan` |
| `Value` | مقدار (رشته) |
| `LogicalOperator` | `OR` / `AND` — نحوه‌ی ترکیب با ruleهای دیگر در همان گروه |
| `GroupOrder` | گروه؛ بین گروه‌ها همیشه **AND** |
| `JoinEntity` | اگر پر باشد، فیلد روی entity دیگر است (از طریق navigation) |
| `JoinLocalKey` / `JoinForeignKey` | کلیدهای join (مثلاً `FkIndicatorId` ↔ `Id`) |

### `Scope`

| فیلد | معنا |
|---|---|
| `scope` | `All` / `None` / `Self` / `Unit` / `UnitAndBelow` / `Account` |
| `JoinEntity` | اختیاری — اگر پر باشد، Scope روی entity مربوطه اعمال می‌شود (نه خود entity) |
| `JoinLocalKey` / `JoinForeignKey` | کلیدهای join |

### `PermissionAssignee`

جدول واسط برای «هر entity دارای مجوز». هر assignee یک رکورد اینجا دارد:

- `Id` = `User.FkPermissionAssigneeId` (نه `User.Id`)
- `Type` = `User` / `Party` / `Post` / `Role`

**قرارداد**: هر جا `FkPermissionAssigneeId` می‌بینی، این به `PermissionAssignee.Id` اشاره دارد.

### `Resource`

هر resource یک `Key` (مثل `epm.indicatorvalue`) دارد و پرچم‌های:

- `useScope` — آیا Scope روی این resource اعمال می‌شود؟
- `useDynamicFilter` — آیا Rules اعمال می‌شوند؟

### `UserDataContext`

Snapshot کامل یک کاربر در طول یک request. شامل:

- `UserId`, `PartyId`, `PostIds[]`, `RoleIds[]` — هویت
- `OrganizationUnitIds[]`, `OrganizationUnitIdsWithDescendants[]` — واحدها
- `Permissions[]` — همه‌ی permissionهای مؤثر کاربر (از user + party + posts + roles)

در `SetUserDataBehavior` (MediatR pipeline) برای هر request ساخته می‌شود.

---

## 3. مدل Permission

### Action

| Action | کاربرد |
|---|---|
| `Read` | مشاهده (query، GetList، GetById) |
| `Create` | ایجاد |
| `Update` | ویرایش |
| `Delete` | حذف |
| `Export` | خروجی (Excel) |
| `Full` | همه‌ی actionها (پیش‌فرض برای admin) |

### Effect

| Effect | رفتار |
|---|---|
| `Allow` | اجازه |
| `Deny` | رد |

### AssigneeType (چهار سطح)

| Type | معنا | مثال |
|---|---|---|
| `User` | حساب کاربری خاص | `ali.admin` |
| `Party` | شخص (natural person) | «علی رضایی» |
| `Post` | پست سازمانی | «مدیر تولید» |
| `Role` | نقش کاربری | «Admin» |

**توجه**: یک `Party` می‌تواند چند `User` داشته باشد (1:N). یک کاربر می‌تواند چند `Post` و چند `Role` داشته باشد.

---

## 4. مدل اولویت

### ترتیب اولویت (از قوی به ضعیف)

```
User  >  Party  >  Post  >  Role
```

`User` قوی‌ترین، `Role` ضعیف‌ترین.

### الگوریتم محاسبه (weakest-to-strongest)

مدل «most specific wins»:

```
1. Role ها اعمال می‌شوند (اگر applicable)
2. Post ها اعمال می‌شوند — اگر Post تصمیمی داشته باشد، Role را override می‌کند
3. Party ها اعمال می‌شوند — اگر Party تصمیمی داشته باشد، Post را override می‌کند
4. User ها اعمال می‌شوند — اگر User تصمیمی داشته باشد، Party را override می‌کند
```

**دقت**: «تصمیم داشتن» یعنی حداقل یک permission در آن سطح **قابل اعمال** باشد (Rules match + Scope match + Effective). اگر یک سطح **هیچ permission قابل اعمالی ندارد**، به سطح بعدی می‌رویم (بدون Deny).

### درون یک سطح: Deny wins

اگر در یک سطح هم `Allow` و هم `Deny` قابل اعمال باشد → **Deny** برنده است (مستقل از ترتیب).

### بین سطوح: بالاتر override می‌کند

| سطح بالاتر | سطح پایین‌تر | نتیجه |
|---|---|---|
| User Allow | Party Deny | **Allow** (User روی Party) |
| User Deny | Party Allow | **Deny** (User روی Party) |
| Party Allow | Post Deny | **Allow** |
| Post Deny | Role Allow | **Deny** |
| Role Allow (تنها) | — | **Allow** |

**نکته‌ی مهم**: «Deny از سطح پایین‌تر» روی Allow از سطح بالاتر غلبه نمی‌کند. مدل **most specific wins**، نه «deny wins always».

---

## 5. Implicit Read — خواندن ضمنی

### قانون

هر permission از این actionها → **خواندن (Read) را هم می‌دهد**:

```
Read | Create | Update | Delete | Export | Full
```

مثال: کاربر با `Delete Allow` (بدون `Read` صریح) می‌تواند رکورد را **بخواند** و **حذف** کند.

### دلیل

کاربر نمی‌تواند چیزی را حذف/ویرایش کند که نمی‌بیند. APIهای مدیریتی باید در UI رکوردها را نشان دهند.

### نتیجه‌ی عملی

- `Create Allow` → `Read Allow` + `Create Allow`
- `Delete Allow` → `Read Allow` + `Delete Allow`
- `Full Allow` → همه‌ی actionها Allow

### خواندن پس از `Read Deny`

اگر `Read Deny` صریح باشد → `Read Deny`. اما `Create Allow` همچنان Create را می‌دهد (به سند بعدی نگاه کن).

---

## 6. Read Deny Rule

### قانون

اگر تصمیم نهایی `Read` برای یک رکورد **Deny** باشد، این actionها هم خودکار **Deny** می‌شوند:

| Action | Deny می‌شود؟ |
|---|---|
| `Read` | ✅ Deny |
| `Create` | ❌ **بدون تأثیر** |
| `Update` | ✅ Deny |
| `Delete` | ✅ Deny |
| `Export` | ✅ Deny |

### دلیل

- «کاربر نمی‌تواند چیزی را که نمی‌بیند ویرایش/حذف کند»
- اما **`Create` مستثنی است**: کاربر می‌تواند چیزی ایجاد کند که بعد نمی‌بیند — مثلاً ثبت‌نام، ارسال فرم، write-only API

### نکته‌ی فنی

این قانون **بعد از** priority resolution اعمال می‌شود:

```
1. finalRead = resolvePriority(Read)
2. اگر action != Read && action != Create && finalRead == Deny → Deny
```

پس اگر `User Read Allow` (بالاتر) روی `Party Read Deny` (پایین‌تر) → final Read = Allow → بلوکه نمی‌شود.

---

## 7. Rules — فیلترهای دینامیک

### ساختار (CNF)

Rules در ساختار **CNF (Conjunctive Normal Form)**:

```
(rule1 OR rule2 OR rule3)  AND  (rule4 OR rule5)  AND  (rule6)
   └── GroupOrder = 1 ──┘        └── GroupOrder = 2 ──┘       └── GroupOrder = 3
```

- **درون یک گروه**: از `LogicalOperator` هر rule (پیش‌فرض OR) استفاده می‌شود
- **بین گروه‌ها**: همیشه **AND**

### مثال: Direct multi-indicator

می‌خواهیم کاربر روی ۳ شاخص A، B، C مجوز Create داشته باشد:

| FieldName | Operator | Value | GroupOrder | LogicalOperator |
|---|---|---|---|---|
| `FkIndicatorId` | Equal | A | 1 | OR |
| `FkIndicatorId` | Equal | B | 1 | OR |
| `FkIndicatorId` | Equal | C | 1 | OR |

→ `(FkIndicatorId=A) OR (FkIndicatorId=B) OR (FkIndicatorId=C)`

### مثال: Direct multi-indicator + multi-type

می‌خواهیم کاربر روی شاخص‌های A، B و فقط مقادیر نوع Foresight (155) یا Target (156) مجوز بدهد:

| FieldName | Operator | Value | GroupOrder | LogicalOperator |
|---|---|---|---|---|
| `FkIndicatorId` | Equal | A | 1 | OR |
| `FkIndicatorId` | Equal | B | 1 | OR |
| `Type` | Equal | 155 | 2 | OR |
| `Type` | Equal | 156 | 2 | OR |

→ `(FkIndicatorId=A OR FkIndicatorId=B) AND (Type=155 OR Type=156)`

### Join Rules (فیلد روی entity دیگر)

اگر `JoinEntity` پر باشد، فیلد روی entity مرتبط است:

| FieldName | Value | JoinEntity | JoinLocalKey | JoinForeignKey |
|---|---|---|---|---|
| `Type` | 30 (Action) | `Indicator` | `FkIndicatorId` | `Id` |

→ «قاعده روی `IndicatorValue`، اما `Type` روی `Indicator` است»

### Context Rules vs Value-level Rules

| نوع | تشخیص | رفتار |
|---|---|---|
| **Context rule** | فیلد در `contextValues` هست | ارزیابی می‌شود (match / no-match) |
| **Value-level rule** | فیلد در `contextValues` نیست | همیشه match، ولی به‌عنوان **Condition** نمایش داده می‌شود |

**مثال**: برای AccessInquiry روی IndicatorValue، `contextValues` شامل این‌هاست:
- `FkIndicatorId`, `Type` (نوع مقدار), `Indicator.Type`, `Indicator.Manuality`, …

پس:
- `FkIndicatorId=A` → Context rule (match/no-match)
- `Type=155` → Context rule (match/no-match)
- `LkpShift='M'` → **Value-level rule** → Condition «LkpShift = M»

**نکته**: Value-level rules یعنی «مجوز برای رکوردهایی که LkpShift='M' دارند» — در AccessInquiry این‌ها به‌عنوان Conditions نمایش داده می‌شوند و کاربر می‌بیند که دسترسی «مشروط» است.

---

## 8. Scope — محدوده‌ی داده

### ScopeType

| Type | معنا | شرط |
|---|---|---|
| `All` | همه‌ی رکوردها | — |
| `None` | هیچ | همیشه رد |
| `Self` | رکوردهای خود کاربر | `OwnerPersonId == context.PartyId` |
| `Unit` | رکوردهای واحد کاربر | `OwnerOrganizationUnitId in context.OrganizationUnitIds` |
| `UnitAndBelow` | واحد + زیرمجموعه‌ها | `OwnerOrganizationUnitId in context.OrganizationUnitIdsWithDescendants` |
| `Account` | رکوردهای حساب کاربر | `OwnerUserId == context.UserId` |

### JoinEntity برای Scope

اگر Scope روی entity دیگری اعمال شود (مثلاً IndicatorValue.Scope باید از Indicator بررسی کند):

```
scope = Unit
JoinEntity = "Indicator"
JoinLocalKey = "FkIndicatorId"
JoinForeignKey = "Id"
```

→ شرط: `IndicatorValue.Indicator.OwnerOrganizationUnitId in context.OrganizationUnitIds`

### قرارداد فیلدها

Scope از این فیلدها روی entity استفاده می‌کند (باید `IOwnerableEntity` باشد):

- `OwnerPersonId` — به شخص
- `OwnerOrganizationUnitId` — به واحد سازمانی
- `OwnerPositionId` — به پست
- `OwnerUserId` — به کاربر

این فیلدها در `SetOwnerDefaults` هنگام Create خودکار populate می‌شوند (از `UserDataContext` جاری).

### بدون Scope

اگر `Scopes` خالی باشد → بدون محدودیت (مثل `All`).

---

## 9. بازه‌ی اعتبار

Permission فقط وقتی **قابل اعمال** است که:

| شرط | قاعده |
|---|---|
| `IsActive` | باید `true` باشد |
| `EffectiveFrom` | اگر ست باشد، باید `<= now` |
| `ExpiresAt` | اگر ست باشد، باید `> now` |

اگر یکی از این‌ها برقرار نباشد → permission نادیده گرفته می‌شود (مثل این‌که وجود ندارد).

---

## 10. نقاط اعمال

سه نقطه وجود دارد که در هر کدام permissionها چک می‌شوند:

### الف) Endpoint — `AuthorizationProcessor.CheckAccessAsync`

روی controller action با `[AuthorizeResourceByKey("View|Create|Edit|Delete")]`:

```
Browser → Controller → AuthorizationProcessor → PermissionEvaluator
```

- **چه چیزی چک می‌شود**: آیا کاربر **حداقل یک Permission قابل اعمال** برای این `(resource, action)` دارد؟
- **بدون contextValues** — پس rules که به فیلد نیاز دارند match نمی‌شوند (فقط از نظر «آیا کاربر این action را روی این resource دارد؟»)
- **کاربرد**: گیت ورود به endpoint

### ب) Query Filter — `RowLevelSecurityProcessor.ApplyFilter`

روی `IQueryable` قبل از اجرای query (در `EfRepository` و `EfSpecificationRepository`):

```
GetList() → ApplyFilter → WHERE expression → SQL
```

- **چه چیزی چک می‌شود**: کدام رکوردها را کاربر می‌تواند **بخواند**
- **با contextValues** از خود رکوردها (از طریق Expression)
- **کاربرد**: فیلتر رکوردهای قابل مشاهده در GetList

### ج) Write Check — `RowLevelSecurityProcessor.CheckPermissionAsync`

روی entity قبل از `AddAsync` / `UpdateAsync` / `DeleteAsync`:

```
UpdateAsync(entity) → CheckPermissionAsync(entity, Update) → Save
```

- **چه چیزی چک می‌شود**: آیا کاربر می‌تواند **این رکورد خاص** را Update/Delete کند؟
- **با contextValues** از entity (rules + scope eval می‌شوند)
- **کاربرد**: جلوگیری از update/delete رکوردهای غیرمجاز

**نکته‌ی مهم**: `ApplyFilter` روی Read، `CheckPermissionAsync` روی Write. در `ApplyFilter`، If user نمی‌تواند ببیند، در GetList نمی‌آید.

---

## 11. Cache

### `UserDataContext` per user

- **کلید**: `auth:usercontext:{userId}`
- **TTL**: 5 دقیقه
- **محتوا**: snapshot کامل (identity + permissions)
- **ساخت**: `UserDataContextProvider.BuildAsync` (با parallel queries)
- **Invalidate**: بعد از هر Create/Update/Delete در `AuthorizationPublicService` (`RemoveByPatternAsync("auth:usercontext:*")`)

### آنچه cache **نمی‌شود**

- `auth:scope:*` (حذف شد — در مدل priority معنی نداشت)
- `auth:access:*` (حذف شد)
- `auth:permissions:*` (حذف شد)

**دلیل**: `PermissionEvaluator` pure است — per-request ارزیابی می‌کند روی `_scope.Permissions` که از cache می‌آید. نیازی به cache جداگانه نیست.

### TODO: Invalidation از تغییرات دیگر

- `UserRoleChangedEvent` (Identity) → clear cache
- `UserPostChangedEvent` (HR) → clear cache
- `UserPartyChangedEvent` (Identity) → clear cache

تا این‌ها نباشند، تغییر role/post/party تا ۵ دقیقه effect نمی‌دهد.

---

## 12. قراردادهای داده

### `FkPermissionAssigneeId`

هر جا این نام می‌بینی → **FK به `PermissionAssignee.Id`**، نه به `User.Id` / `Post.Id` / ...

**چرا**: `Permission` از `PermissionAssignee` استفاده می‌کند (نه از entity مستقیم). هر entity (User/Party/Post/Role) یک `FkPermissionAssigneeId` دارد که به `PermissionAssignee.Id` اشاره می‌کند.

### `Party` ↔ `User` (1:N)

- یک `Party` (شخص) می‌تواند چند حساب `User` داشته باشد
- `User.PartyId` → `Party.Id`
- `User.FkPermissionAssigneeId` → `PermissionAssignee.Id` (Type=User)
- `Party.FkPermissionAssigneeId` → `PermissionAssignee.Id` (Type=Party)

**نتیجه**: فیلتر بر اساس شخص (Party) در صفحه‌ی مدیریت مجوزها → شامل **هم خود شخص** و **هم حساب‌های کاربری‌اش** می‌شود.

### Resource Key

- همیشه lowercase، dotted notation
- مثال: `epm.indicator`, `epm.indicatorvalue`, `navigation.menu`
- در `ResourceKeyAttribute` روی controller

### Action Mapping (Controller)

| Controller Attribute | PermissionAction |
|---|---|
| `"View"` | `Read` |
| `"Create"` | `Create` |
| `"Edit"` | `Update` |
| `"Delete"` | `Delete` |

---

## 13. مثال‌ها

### مثال ۱ — مجوز Direct به یک شاخص خاص

می‌خواهیم «علی» (Party) فقط روی شاخص «تولید» (indicatorId = A) بتواند مقدار ثبت کند (Create).

**Permission:**
```
AssigneeType = Party
AssigneeId = <علی>
Action = Create
Effect = Allow
```

**Rule (GroupOrder=1):**
```
FkIndicatorId = A
Operator = Equal
LogicalOperator = OR
```

**نتیجه:**
- علی روی شاخص A → Create Allow ✅
- علی روی شاخص B → Create NoPermission ❌
- علی می‌تواند شاخص A را بخواند → Read Allow (implicit)

### مثال ۲ — مجوز مشروط بر نوع مقدار

می‌خواهیم نقش «مدیر» فقط مقادیر «پیش‌بینی» (Foresight=155) را ویرایش کند.

**Permission:**
```
AssigneeType = Role
AssigneeId = <مدیر>
Action = Update
Effect = Allow
```

**Rule (GroupOrder=1):**
```
FieldName = Type
Operator = Equal
Value = 155
LogicalOperator = OR
```

**نتیجه در AccessInquiry**:
- برای مقدار نوع Foresight (155): Update = Allow ✅
- برای مقدار نوع Target (156): Update = NoPermission ❌

**نتیجه در GetList**:
- query WHERE: `(Type = 155) OR (...)`
- رکوردهای غیر-Foresight دیده نمی‌شوند (مگر با permission دیگر)

### مثال ۳ — مجوز مشروط بر شناسنامه (Join)

می‌خواهیم پست «مدیر تولید» فقط روی مقادیر شاخص‌های «اقدام» (Indicator.Type=30) بخواند.

**Permission:**
```
AssigneeType = Post
AssigneeId = <مدیر تولید>
Action = Read
Effect = Allow
```

**Rule (GroupOrder=1):**
```
FieldName = Type
Value = 30
JoinEntity = Indicator
JoinLocalKey = FkIndicatorId
JoinForeignKey = Id
Operator = Equal
```

→ در SQL: `IndicatorValue.Indicator.Type = 30`

### مثال ۴ — Override (User > Role)

نقش «Operator» به یک کاربر `Read Deny` روی شاخص A داده. admin می‌خواهد این کاربر بتواند شاخص A را بخواند.

**Permission 1 (Role):**
```
AssigneeType = Role (Operator)
Action = Read
Effect = Deny
Rule: FkIndicatorId = A
```

**Permission 2 (User):**
```
AssigneeType = User (کاربر)
Action = Read
Effect = Allow
Rule: FkIndicatorId = A
```

**نتیجه**: User > Role → Allow. کاربر می‌تواند A را بخواند.

### مثال ۵ — Read Deny مانع Update می‌شود

کاربر علی:
- `Read Deny` روی شاخص A
- `Update Allow` روی شاخص A

**نتیجه**:
- Read → Deny (از Read Deny)
- Update → Deny (چون final Read = Deny، Update بلوکه می‌شود)
- Create → Allow (اگر `Create Allow` داشته باشد)

### مثال ۶ — Scope بر اساس واحد (with Join)

نقش «مدیر واحد» می‌خواهد همه‌ی مقادیر شاخص‌هایی که **متعلق به واحد او** هستند را بخواند.

**Permission:**
```
AssigneeType = Role (مدیر واحد)
Action = Read
Effect = Allow
```

**Scope:**
```
scope = Unit
JoinEntity = Indicator
JoinLocalKey = FkIndicatorId
JoinForeignKey = Id
```

**نتیجه**: کاربر مقادیر شاخص‌هایی را می‌بیند که `Indicator.OwnerOrganizationUnitId` در `context.OrganizationUnitIds` باشد.

### مثال ۷ — ترکیب چند شاخص + چند نوع

کاربر می‌تواند روی شاخص‌های A، B، C و فقط مقادیر نوع Foresight یا Target ثبت کند.

**Rules:**
| FieldName | Value | GroupOrder | LogicalOperator |
|---|---|---|---|
| `FkIndicatorId` | A | 1 | OR |
| `FkIndicatorId` | B | 1 | OR |
| `FkIndicatorId` | C | 1 | OR |
| `Type` | 155 | 2 | OR |
| `Type` | 156 | 2 | OR |

→ `(FkIndicatorId IN (A,B,C)) AND (Type IN (155,156))`

---

## 14. خلاصه‌ی قوانین

خلاصه‌ی قوانین به‌صورت شماره‌گذاری:

1. **ترتیب اولویت**: `User > Party > Post > Role` (از قوی به ضعیف).

2. **الگوریتم محاسبه**: از ضعیف‌ترین سطح (Role) به قوی‌ترین (User) — هر سطحی که **حداقل یک permission قابل اعمال** دارد، تصمیم می‌گیرد و سطوح پایین‌تر override می‌شوند.

3. **اگر سطحی هیچ permission قابل اعمالی ندارد** → به سطح بعدی می‌رود (Deny نمی‌کند).

4. **درون یک سطح**: اگر هم Allow و هم Deny قابل اعمال باشد → **Deny wins**.

5. **بین سطوح**: سطح بالاتر (که قابل اعمال است) روی سطح پایین‌تر override می‌کند (چه Allow باشد چه Deny).

6. **Implicit Read**: هر permission از `Read | Create | Update | Delete | Export | Full` → `Read` را هم می‌دهد.

7. **Read Deny**: اگر تصمیم نهایی `Read = Deny` باشد → `Update`, `Delete`, `Export` هم `Deny` می‌شوند. **`Create` مستثنی است** (کاربر می‌تواند write-only ایجاد کند).

8. **شرط اعمال یک permission** (هر چهار باید برقرار باشد):
   - `IsActive == true`
   - `EffectiveFrom` (اگر ست) `<= now`
   - `ExpiresAt` (اگر ست) `> now`
   - همه‌ی Rules match کنند (context rules)
   - Scope match کند

9. **Rules CNF**: درون گروه (همان `GroupOrder`) از `LogicalOperator` استفاده می‌شود (پیش‌فرض OR)؛ بین گروه‌ها همیشه **AND**.

10. **Context Rule vs Value-level Rule**: اگر فیلد rule در `contextValues` باشد → ارزیابی می‌شود. اگر نباشد → به‌عنوان Condition نمایش داده می‌شود (ولی همچنان permission applies).

11. **Scope بدون JoinEntity**: روی entity خودمان اعمال می‌شود (نیاز به `IOwnerableEntity`).

12. **Scope با JoinEntity**: روی entity مرتبط اعمال می‌شود (مثلاً `Indicator` از طریق `FkIndicatorId`).

13. **Scope خالی** = بدون محدودیت (مثل `All`).

14. **سه نقطه‌ی اعمال**:
    - **Endpoint** (`AuthorizationProcessor.CheckAccessAsync`): گیت ورود
    - **Query Filter** (`ApplyFilter`): فیلتر Read در GetList
    - **Write Check** (`CheckPermissionAsync`): قبل از Create/Update/Delete

15. **`FkPermissionAssigneeId` همیشه به `PermissionAssignee.Id`** اشاره می‌کند، نه به `User.Id` / `Post.Id` / ...

16. **Party ↔ User (1:N)**: یک Party می‌تواند چند User داشته باشد. فیلتر بر اساس Party → شامل همه‌ی Userهای آن Party.

17. **`Full` Action**: معادل همه‌ی actionها (Read/Create/Update/Delete/Export).

18. **Cache `UserDataContext`**: per user، TTL 5min، invalidate بعد از تغییر Permission.

19. **Invariant**: `PermissionEvaluator` باید deterministic باشد — input یکسان → output یکسان. هیچ state یا I/O در evaluator نباشد.

20. **قرارداد تست**: هر تغییر در `PermissionEvaluator` یا `RowLevelSecurityProcessor` باید با تست‌های `PermissionEvaluatorTests` سنجیده شود — هیچ regression مجاز نیست.

---

## پیوست — فایل‌های مرتبط

| فایل | نقش |
|---|---|
| `Authorization.Domain/Entities/Permission.cs` | Entity |
| `Authorization.Domain/Entities/PermissionRule.cs` | Entity |
| `Authorization.Domain/Entities/Scope.cs` | Entity |
| `Authorization.Domain/Entities/PermissionAssignee.cs` | Entity |
| `Authorization.Application/Services/PermissionEvaluator.cs` | Evaluator pure |
| `Authorization.Application/Services/AccessInquiryService.cs` | AccessInquiry (نمایشی) |
| `Authorization.Infrastructure/Processor/AuthorizationProcessor.cs` | Endpoint gate |
| `Authorization.Infrastructure/Processor/RowLevelSecurityProcessor.cs` | Query filter + Write check |
| `Authorization.Application/Provider/UserDataContextProvider.cs` | Context builder + cache |
| `Authorization.Infrastructure/Services/AuthorizationPublicService.cs` | Public API |
```
