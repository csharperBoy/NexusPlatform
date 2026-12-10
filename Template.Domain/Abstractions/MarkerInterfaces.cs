namespace Template.Domain.Abstractions;

public interface IHasCode { string? Code { get; } }
public interface IHasTitle { string? Title { get; } }
public interface IHasDescription { string? Description { get; } }
public interface IHasOrderNum { int? OrderNum { get; } }