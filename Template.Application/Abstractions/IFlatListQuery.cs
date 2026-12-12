namespace Template.Application.Abstractions;

public interface IFlatListQuery
{
    string? Search { get; }
    int? Take { get; }
    int? Skip { get; }
    string? SortBy { get; }
    string? SortDirection { get; }
}