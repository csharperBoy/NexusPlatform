using Core.Domain.Common.EntityProperties;
using Core.Shared.Results;
using Template.Domain.Abstractions;

namespace Template.Application.Abstractions;

public interface IMasterDetailQueryService<TDetail, TDetailDto, TMasterKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TDetailDto : class
    where TMasterKey : IEquatable<TMasterKey>
{
    Task<PagedResult<TDetailDto>> GetDetailsAsync(
        TMasterKey masterId, int? take, int? skip, CancellationToken ct = default);

    /// <summary>
    /// fetch detail items برای چند masterId در یک request — برای ستون detail در جدول master.
    /// </summary>
    Task<Dictionary<TMasterKey, IReadOnlyList<TDetailDto>>> GetBatchAsync(
        IReadOnlyList<TMasterKey> masterIds, CancellationToken ct = default);
}