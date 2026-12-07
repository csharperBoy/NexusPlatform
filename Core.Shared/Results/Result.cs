using System.Text.Json.Serialization;

namespace Core.Shared.Results
{
    /*
     📌 Result & Result<T>
     ---------------------
     این دو record وظیفه‌ی ارائه‌ی یک مدل استاندارد برای بازگرداندن نتیجه‌ی عملیات را بر عهده دارند.
     هدف آن ساده‌سازی مدیریت موفقیت/شکست عملیات و جلوگیری از استفاده‌ی پراکنده از Exceptionها یا مقادیر خاص است.

     ✅ نکات کلیدی:
     - Result:
       • نوع پایه برای نتایج بدون داده.
       • ویژگی‌ها:
         - Succeeded → نشان‌دهنده‌ی موفقیت یا شکست عملیات.
         - Error → پیام خطا در صورت شکست.
       • متدهای کمکی:
         - Ok() → ایجاد نتیجه‌ی موفق.
         - Fail(error) → ایجاد نتیجه‌ی ناموفق با پیام خطا.

     - Result<T>:
       • نوع Generic برای نتایج همراه با داده.
       • ارث‌بری از Result.
       • ویژگی‌ها:
         - Data → داده‌ی بازگردانده‌شده در صورت موفقیت.
         - Error → پیام خطا در صورت شکست.
       • متدهای کمکی:
         - Ok(data) → ایجاد نتیجه‌ی موفق همراه با داده.
         - Fail(error) → ایجاد نتیجه‌ی ناموفق همراه با پیام خطا.

     🛠 جریان کار:
     1. سرویس‌ها یا متدها به جای پرتاب Exception یا بازگرداندن null، از Result استفاده می‌کنند.
     2. مصرف‌کننده می‌تواند بررسی کند:
        if (result.Succeeded) { ... } else { ... }
     3. در صورت موفقیت، داده در Result<T>.Data موجود است.
     4. در صورت شکست، پیام خطا در Result.Error یا Result<T>.Error موجود است.

     📌 نتیجه:
     این کلاس پایه‌ی مکانیزم **Operation Result Pattern** در معماری ماژولار است
     و تضمین می‌کند که مدیریت موفقیت/شکست عملیات به صورت استاندارد، خوانا و قابل تست انجام شود.
    */
    #region query result

    /// <summary>
    /// نتیجه‌ی صفحه‌بندی‌شده برای queries.
    /// Frontend این را در normalizeListResponse به { items, totalCount } تبدیل می‌کند.
    /// </summary>
    public record PagedResult<T>(IReadOnlyList<T> Items, int TotalCount)
    {
        public static PagedResult<T> Empty => new(Array.Empty<T>(), 0);

        public static PagedResult<T> Create(IReadOnlyList<T> items, int totalCount)
            => new(items, totalCount);
    }

    #endregion
    #region Single Commands

    public record Result(bool Succeeded, string? Error = null)
    {
        public static Result Ok() => new(true);
        public static Result Fail(string error) => new(false, error);
    }

    public record Result<T>(bool Succeeded, T? Data = default, string? Error = null) : Result(Succeeded, Error)
    {
        public static Result<T> Ok(T data) => new(true, data);
        public static Result<T> Fail(string error) => new(false, default, error);
    }

    #endregion

    #region Batch Status
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public enum BatchStatus
    {
        AllSucceeded,
        PartialSuccess,
        AllFailed
    }
    public record ResourcePermissions(
       bool CanCreate,
       bool CanRead,
       bool CanUpdate,
       bool CanDelete,
       bool CanExport = false
   );

    public record RecordPermissions(
        bool CanEdit = true,
        bool CanDelete = true,
        Dictionary<string, bool>? Fields = null
    );
    public class DtoPermissions
    {
        public RecordPermissions? Permissions { get; set; }
    }
    #endregion

    #region Batch Commands

    public record BatchResult<T>(
        bool Succeeded,
        List<string>? SuccessMessages = null,
        List<string>? Errors = null,
        T? Data = default,
        BatchStatus? Status = null,
        Dictionary<string, T>? ItemResults = null,
        Dictionary<string, string>? ItemErrors = null)
    {
        /// <summary>
        /// اگر Status ست نشده باشد، از Succeeded + وجود خطاها استنباط می‌شود.
        /// </summary>
        public BatchStatus EffectiveStatus
        {
            get
            {
                if (Status.HasValue) return Status.Value;
                if (!Succeeded) return BatchStatus.AllFailed;
                var hasErrors = (Errors?.Count > 0) || (ItemErrors?.Count > 0);
                return hasErrors ? BatchStatus.PartialSuccess : BatchStatus.AllSucceeded;
            }
        }

        public static BatchResult<T> Ok(T? data = default, List<string>? successMessages = null)
            => new(true, successMessages ?? new(), null, data, BatchStatus.AllSucceeded);

        public static BatchResult<T> Partial(
            List<string>? successMessages,
            List<string>? errors,
            Dictionary<string, T>? itemResults = null,
            Dictionary<string, string>? itemErrors = null)
            => new(true, successMessages, errors, default, BatchStatus.PartialSuccess, itemResults, itemErrors);

        public static BatchResult<T> Fail(List<string> errors, T? data = default, List<string>? successMessages = null)
            => new(false, successMessages, errors, data, BatchStatus.AllFailed);

        public static BatchResult<T> Fail(string error, T? data = default)
            => new(false, null, new List<string> { error }, data, BatchStatus.AllFailed);
    }

    public record BatchResult : BatchResult<object?>
    {
        public BatchResult(
            bool succeeded,
            List<string>? successMessages = null,
            List<string>? errors = null,
            BatchStatus? status = null,
            Dictionary<string, object?>? itemResults = null,
            Dictionary<string, string>? itemErrors = null)
            : base(succeeded, successMessages, errors, null, status, itemResults, itemErrors) { }

        public static BatchResult Ok(List<string>? successMessages = null)
            => new(true, successMessages, null, BatchStatus.AllSucceeded);

        public static BatchResult Partial(
            List<string>? successMessages,
            List<string>? errors,
            Dictionary<string, object?>? itemResults = null,
            Dictionary<string, string>? itemErrors = null)
            => new(true, successMessages, errors, BatchStatus.PartialSuccess, itemResults, itemErrors);

        public static BatchResult Fail(List<string> errors, List<string>? successMessages = null)
            => new(false, successMessages, errors, BatchStatus.AllFailed);

        public static BatchResult Fail(string error)
            => new(false, null, new List<string> { error }, BatchStatus.AllFailed);
    }

    #endregion
}