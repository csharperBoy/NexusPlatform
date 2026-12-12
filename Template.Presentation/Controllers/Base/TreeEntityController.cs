namespace Template.Presentation.Controllers.Base;

/// <summary>
/// برای موجودیت‌های درختی. فعلاً فقط برای وضوح معنایی؛ در آینده می‌تواند
/// endpointهای اضافه (مثل GetTree) اضافه کند.
/// </summary>
public abstract class TreeEntityController<
    TKey,
    TListQuery, TListDto,
    TSelectionQuery, TSelectionDto,
    TCreateCmd, TUpdateCmd, TDeleteCmd,
    TBatchCreateCmd, TBatchUpdateCmd, TBatchDeleteCmd>
    : FlatEntityController<
        TKey,
        TListQuery, TListDto,
        TSelectionQuery, TSelectionDto,
        TCreateCmd, TUpdateCmd, TDeleteCmd,
        TBatchCreateCmd, TBatchUpdateCmd, TBatchDeleteCmd>
    where TKey : IEquatable<TKey>
    where TListQuery : class, MediatR.IRequest<Core.Shared.Results.Result<Core.Shared.Results.PagedResult<TListDto>>>, new()
    where TListDto : class
    where TSelectionQuery : class, MediatR.IRequest<Core.Shared.Results.Result<IList<TSelectionDto>>>, new()
    where TSelectionDto : class
    where TCreateCmd : MediatR.IRequest<Core.Shared.Results.Result<TKey>>
    where TUpdateCmd : MediatR.IRequest<Core.Shared.Results.Result<bool>>
    where TDeleteCmd : MediatR.IRequest<Core.Shared.Results.Result<bool>>
    where TBatchCreateCmd : MediatR.IRequest<Core.Shared.Results.BatchResult<TKey>>
    where TBatchUpdateCmd : MediatR.IRequest<Core.Shared.Results.BatchResult<bool>>
    where TBatchDeleteCmd : MediatR.IRequest<Core.Shared.Results.BatchResult<bool>>
{
}