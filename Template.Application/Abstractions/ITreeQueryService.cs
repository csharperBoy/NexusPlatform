using Core.Domain.Common.EntityProperties;

namespace Template.Application.Abstractions;

/// <summary>
/// Marker interface برای موجودیت‌های درختی.
/// دیگر متد جدا برای tree selection ندارد — از GetSelectionListAsync استفاده کن
/// که حالا parentValue را هم برمی‌گرداند.
/// </summary>
public interface ITreeQueryService<TEntity, TDto, TKey> : IFlatQueryService<TEntity, TDto, TKey>
    where TEntity : BaseEntity
    where TDto : class
    where TKey : IEquatable<TKey>
{
}