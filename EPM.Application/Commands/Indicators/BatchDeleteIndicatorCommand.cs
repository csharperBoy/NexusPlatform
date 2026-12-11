 
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Indicators;

public record BatchDeleteIndicatorCommand(List<DeleteIndicatorCommand> Commands)
    : BatchDeleteCommand<Guid, DeleteIndicatorCommand>(Commands);

public class BatchDeleteIndicatorCommandHandler
    : BatchDeleteCommandHandler<BatchDeleteIndicatorCommand, DeleteIndicatorCommand, Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand>
{
    public BatchDeleteIndicatorCommandHandler(
        IFlatCommandService<Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand> service,
        ILogger<BatchDeleteIndicatorCommandHandler> logger) : base(service, logger) { }
}