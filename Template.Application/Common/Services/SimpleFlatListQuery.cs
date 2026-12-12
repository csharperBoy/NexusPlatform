using Template.Application.Abstractions;

namespace Template.Application.Common.Services;

public sealed class SimpleFlatListQuery : IFlatListQuery
{
    public string? Search { get; init; }
    public int? Take { get; init; }
    public int? Skip { get; init; }
    public string? SortBy { get; init; }
    public string? SortDirection { get; init; }
}