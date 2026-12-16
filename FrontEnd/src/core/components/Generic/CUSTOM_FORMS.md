# فرم‌های سفارشی (Custom Form Layouts)

سه سطح برای سفارشی‌سازی فرم افزودن/ویرایش وجود دارد. از کمترین سطحی که نیازت را برآورده می‌کند استفاده کن.

---

## مقایسه

| سطح                      | کِی استفاده کنیم؟                                                | ما مسئول                           | تو مسئول         |
| ------------------------ | ---------------------------------------------------------------- | ---------------------------------- | ---------------- |
| **۱. `renderForm`**      | چیدمان/گروه‌بندی/widget سفارشی، ولی مودال/صفحه استاندارد خوب است | backdrop, دکمه‌ها, isSaving, error | بدنه‌ی فرم       |
| **۲. `renderFormModal`** | مودال یا صفحه‌ی کاملاً اختصاصی (wizard، full-screen، animate)    | فقط state                          | کل chrome + بدنه |
| **۳. hooks مستقیم**      | صفحه‌ی route-based پیچیده، چند فرم همزمان                        | هیچ چیز                            | همه‌چیز          |

---

## سطح ۱ — `renderForm` (بدنه فقط)

مودال/صفحه استاندارد می‌ماند (backdrop، دکمه انصراف/ذخیره، handle isSaving/error). فقط بدنه‌ی فرم را خودت می‌سازی. برای ۹۰٪ نیازها این کافی است.

````tsx
import {
  GenericCrudPage,
  type FormRenderContext,
  type GenericCrudPageFeatures,
} from '@/core/components/Generic';

const pageFeatures: GenericCrudPageFeatures<IndicatorDto> = {
  renderForm: ({
    mode,
    formTarget,
    initialValues,
    fieldPermissions,
    isSaving,
    error,
    onSubmit,
    onCancel,
  }) => {
    const [title, setTitle] = useState(initialValues?.title as string ?? '');
    const [type, setType] = useState(initialValues?.type ?? null);

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>عنوان</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label>نوع</label>
            <SearchableSelect
              options={typeOptions}
              value={type}
              onChange={(sel) => setType(sel?.value ?? null)}
            />
          </div>
        </div>

        {mode === 'edit' && (
          <div className="p-2 bg-gray-50 rounded">
            <span className="text-xs">شناسه: {formTarget?.id}</span>
          </div>
        )}

        {error && <p className="text-red-500">{error}</p>}

        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onCancel} disabled={isSaving}>انصراف</button>
          <button
            type="button"
            onClick={() => onSubmit({ title, type })}
            disabled={isSaving || fieldPermissions?.title === false}
          >
            {isSaving ? '...' : 'ذخیره'}
          </button>
        </div>
      </div>
    );
  },
};

<GenericCrudPage<IndicatorDto, ...> ... pageFeatures={pageFeatures} />


مزایا:

onSubmit همان logic استاندارد است: api.create / api.update، permissions، offline queue

fieldPermissions از backend می‌آید — می‌توانی فیلدها را disable کنی

دکمه‌ها، backdrop، isSaving به‌صورت خودکار مدیریت می‌شوند

## سطح ۱.۵ — Presentation: 'page' (فرم تمام‌صفحه)

در هر سطحی از customize، می‌توانی تصمیم بگیری فرم به‌جای مودال، **کل صفحه را جایگزین کند**:

```tsx
pageFeatures: {
  addPresentation: 'page',   // ← فرم افزودن به‌جای مودال، تمام صفحه می‌شود
  editPresentation: 'page',  // ← فرم ویرایش هم
}

رفتار:

کلیک روی «افزودن» یا ✏️ → کل view لیست (جدول + سرچ + فیلترها) ناپدید می‌شود

یک صفحه‌ی تمام‌عرض با back button، عنوان، و فرم نمایش داده می‌شود

Save → ذخیره → برگشت خودکار به لیست

Cancel / back → برگشت بدون ذخیره

نکته: این «page mode» درون صفحه است — URL عوض نمی‌شود، history مرورگر کار نمی‌کند. اگر deep-linking یا back button مرورگر می‌خواهی، به سطح ۳ برو.

ترکیب با فرم سفارشی:


pageFeatures: {
  addPresentation: 'page',
  renderFormPage: (ctx) => <MyCustomFullPageForm {...ctx} />,
}


سطح ۲ — renderFormModal / renderFormPage (کل chrome)
اگر chrome استاندارد کافی نیست (wizard چند مرحله‌ای، full-screen editor، انیمیشن سفارشی)، این سطح را استفاده کن. تو هم مودال/صفحه می‌سازی، ولی state و logic همان است.

tsx
const pageFeatures: GenericCrudPageFeatures<IndicatorDto> = {
  renderFormModal: (ctx) => (
    <MyCustomWizardModal
      mode={ctx.mode}
      initialValues={ctx.initialValues}
      isSaving={ctx.isSaving}
      error={ctx.error}
      onSubmit={ctx.onSubmit}
      onCancel={ctx.onCancel}
    />
  ),
};
MyCustomWizardModal یک کامپوننت کامل است که backdrop و wizard مراحل را خودش می‌سازد:

tsx
function MyCustomWizardModal({ mode, initialValues, isSaving, error, onSubmit, onCancel }) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState({ ...initialValues });

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 p-4 flex items-center justify-center">
      <div className="bg-white rounded-xl max-w-2xl w-full">
        <header>مرحله {step} از ۳</header>
        {step === 1 && <Step1 data={data} onChange={setData} />}
        {step === 2 && <Step2 data={data} onChange={setData} />}
        {step === 3 && <Step3 data={data} onChange={setData} />}
        <footer>
          <button onClick={onCancel}>انصراف</button>
          {step > 1 && <button onClick={() => setStep(step - 1)}>قبلی</button>}
          {step < 3 ? (
            <button onClick={() => setStep(step + 1)}>بعدی</button>
          ) : (
            <button onClick={() => onSubmit(data)} disabled={isSaving}>
              ذخیره
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
توجه: خودت باید isSaving را چک کنی و دکمه‌ها را disable کنی. همچنین باید error را نمایش دهی.

سطح ۳ — خارج از GenericCrudPage (کاملاً مستقل)
اگر می‌خواهی صفحه‌ی ویرایش یک route جدا باشد (/indicators/123/edit) و کنترول کامل داشته باشی، از GenericCrudPage استفاده نکن. فقط CrudProvider و hooks را استفاده کن.

tsx
import {
  CrudProvider,
  createFlatStore,
  useCrudData,
  useCrudForm,
  useCrudSave,
} from '@/core/components/Generic';

export function IndicatorEditPage({ id }: { id: string }) {
  const storeRef = useRef(null);
  if (!storeRef.current) {
    storeRef.current = createFlatStore({
      api: IndicatorApi,
      columns: indicatorColumns,
      mapToUpdate: (e) => ({ ...e }),
      autoFetch: true,
    });
  }

  return (
    <CrudProvider store={storeRef.current}>
      <MyFullyCustomEditor id={id} />
    </CrudProvider>
  );
}

function MyFullyCustomEditor({ id }) {
  const { items, isLoading } = useCrudData();
  const { setField } = useCrudEditing();
  const { runSave, saving } = useCrudSave();

  const item = items.find((it) => it.id === id);
  if (isLoading) return <div>...</div>;
  if (!item) return <div>پیدا نشد</div>;

  return (
    <div>
      {/* فرم کاملاً مستقل */}
      <input
        value={item.title}
        onChange={(e) => setField(id, 'title', e.target.value)}
      />
      <button onClick={runSave} disabled={saving}>ذخیره</button>
    </div>
  );
}
مزیت: کاملاً مستقل، مسیریابی معمولی، deep-linking، back button استاندارد.
عیب: کد بیشتر، بدون offline auto-queue در برخی موارد، ممکن است مجبور شوی خطاها را دستی نمایش دهی.

نکات مهم
۱. onSubmit همان contract استاندارد است
در mode='add' → api.create صدا زده می‌شود

در mode='edit' → api.update صدا زده می‌شود

permission checks از fieldPermissions اعمال می‌شود

offline queue کار می‌کند

بعد از موفقیت، ردیف در جدول update می‌شود

پس فرم سفارشی فقط UI را override می‌کند، نه logic.

۲. initialValues و fieldPermissions را حتماً honor کن
initialValues = داده‌ی فعلی رکورد (برای edit) یا default (برای add)

fieldPermissions = Record<string, boolean> — false یعنی read-only

۳. formTarget و formParentId
formTarget: TDto | null — رکورد در حال ویرایش

formParentId: string | null — والد در درخت

۴. مستر-دیتیل (آینده)
وقتی GenericMasterDetailPage اضافه شود، FormRenderContext یک فیلد scope: 'master' | 'detail' می‌گیرد. renderForm می‌تواند بین master و detail تفکیک کند.

۵. Generic type را مشخص کن
اگر از renderForm استفاده می‌کنی، pageFeatures را با generic تایپ کن:

tsx
// ✅ درست
const pageFeatures: GenericCrudPageFeatures<IndicatorDto> = {
  renderForm: (ctx) => { /* ctx.formTarget: IndicatorDto | null */ },
};

// ❌ غلط — ctx.formTarget: BaseEntity | null
const pageFeatures: GenericCrudPageFeatures = {
  renderForm: (ctx) => { /* ctx.formTarget: BaseEntity | null */ },
};
خلاصه‌ی توصیه
نیاز	سطح
چیدمان دو ستونی، fieldset، widget	۱ (renderForm)
wizard، full-screen، animate	۲ (renderFormModal)
route-based، deep-linking	۳ (hooks مستقیم)
فرم استاندارد کافی است	اصلاً هیچ‌کدام (بدون slot)
text

## فایل ۱۱: `FEATURES.md` — یک ردیف اضافه

زیر بخش `## Form`:

```markdown
| `custom-form-renderers` | `types/formRender.ts`, `ui/organisms/CrudPageShell.tsx`, `templates/*`, `CUSTOM_FORMS.md` |

---
---

## View Mode

فرم **فقط خواندنی** با همان chrome (modal / page). کاربر داده را می‌بیند بدون امکان تغییر.

فعال‌سازی:

```typescript
pageFeatures: {
  enableView: true,
  viewPresentation: 'modal',   // یا 'page'
}
دکمه‌ی 👁 در actions column ظاهر می‌شود

rowDoubleClickAction: 'view' (یا 'auto') → دوبار کلیک → view

mode === 'view' → همه‌ی فیلدها disabled

فقط دکمه‌ی «بستن» (بدون «ذخیره»)

fieldPermissions هنوز اعمال می‌شود (اگر فیلدی readonly است، حتی در view هم همان رفتار)

Form Presentation: Modal vs Page vs Inline
Presentation	کاربرد	chrome
'modal'	فرم کوچک تا ۸ فیلد	backdrop + modal + header + footer
'page'	فرم بزرگ / چندبخشی	کل view را جایگزین می‌کند (با back button)
'inline'	فقط برای add (ردیف مستقیم)	بدون chrome — ردیف در جدول
typescript
pageFeatures: {
  addPresentation: 'page',      // 'modal' | 'page' | 'inline'
  editPresentation: 'page',     // 'modal' | 'inline' (view را ببینید)
  viewPresentation: 'modal',    // 'modal' | 'page'
}
نکته در درخت:

addMode: 'inline' → addChild(parentId) (ردیف temp در جدول)

addMode: 'modal' → openAddForm({ parentId, presentation:
'modal' })

addMode: 'page'
 → openAddForm({ parentId, presentation: 'page'
})

افزودن فرزند روی والد temp → همیشه inline (fallback اجباری — چون backend نمی‌تواند tempId را resolve کند)

Relation Form (Modal Mode در فرم)
در فرم Add/Edit/View، ستون relation با mode: 'modal':

در Edit/View: tags + ⋯ (نه multi-select مستقیم)

در Add: خالی (چون رکورد جدید است)

کلیک ⋯ → staged manager modal

SearchableMultiSelect برای انتخاب

جدول موارد فعلی با managerColumns

«تأیید» → فقط onApply(ids) صدا زده می‌شود (sync نشده)

«انصراف» → تغییرات دور ریخته می‌شوند

Save اصلی فرم → update + sync relations

relations با direction مناسب (syncRights یا syncLefts)

نکته در View mode: manager modal در read-only باز می‌شود (بدون multi-select، بدون 🗑، فقط «بستن»)

typescript
// Modal manager در edit
1. user clicks ⋯ on relation column
2. modal opens with current linked items (fetch via getRightsFull / getLeftsFull)
3. user adds/removes → "تأیید" → returns to form (values updated in state)
4. user clicks "ذخیره تغییرات" → api.update + api.syncRights(id, ids[])
Relation Column: Modal vs Inline
Mode	Table	Form	Save
'modal' (default)	tags + ⋯ → modal	tags + ⋯ → modal	از طریق Save اصلی (staged) یا sync فوری (table)
'inline'	SearchableMultiSelect مستقیم	SearchableMultiSelect مستقیم	staged با Save اصلی
typescript
relationConfig: {
  selectionKey: 'categories',
  associationApi: IndicatorCategoryApi,
  mode: 'modal',           // 'modal' | 'inline'
  direction: 'rights',     // 'rights' (default) | 'lefts'
  displayLimit: 3,
  managerColumns: [
    { key: 'title', label: 'عنوان' },
    { key: 'code', label: 'کد' },
  ],
}
Direction:

'rights': column = حق‌های این ردیف (این ردیف به‌عنوان left)

مثال: Indicator page → Categories column

getRightsBatch(indicators) → categories

syncRights(indicatorId, categoryIds)

'lefts': column = چپ‌های این ردیف (این ردیف به‌عنوان right)

مثال: Category page → Indicators column

getLeftsBatch(categories) → indicators

syncLefts(categoryId, indicatorIds)
````
