using MediatR;
using Core.Shared.Results;
using Template.Application.Common.Commands;

namespace Template.Presentation.Controllers.Base;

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
    where TListQuery : class, IRequest<Result<PagedResult<TListDto>>>, new()
    where TListDto : class
    where TSelectionQuery : class, IRequest<Result<IList<TSelectionDto>>>, new()
    where TSelectionDto : class
    where TCreateCmd : IRequest<Result<TKey>>
    where TUpdateCmd : UpdateCommand<TKey>
    where TDeleteCmd : DeleteCommand<TKey>
    where TBatchCreateCmd : IRequest<BatchResult<TKey>>
    where TBatchUpdateCmd : IRequest<BatchResult<bool>>
    where TBatchDeleteCmd : IRequest<BatchResult<bool>>
{
}