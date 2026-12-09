using Core.Domain.Common;
using EPM.Application.Commands.Indicator;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.Abstractions.Indicator
{
    public interface IIndicatorCommandService
    {

        Task<Guid> CreateAsync(CreateIndicatorCommand command);
        Task<bool> UpdateAsync(UpdateIndicatorCommand command);
        Task DeleteAsync(DeleteIndicatorCommand command);
        Task SaveAsync();

    }
}
