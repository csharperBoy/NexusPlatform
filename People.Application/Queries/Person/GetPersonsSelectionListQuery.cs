using Core.Shared.DTOs;
using Core.Shared.Results;
using MediatR;
using People.Application.Dtos;
using People.Application.Interfaces;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace People.Application.Queries.Person
{
    public record GetPersonsSelectionListQuery(string? Name = null) : IRequest<Result<IList<SelectionListDto>>>;
    public class GetPersonsSelectionListQueryHandler : IRequestHandler<GetPersonsSelectionListQuery, Result<IList<SelectionListDto>>>
    {
        private readonly IPartyInternalService _service;
        public GetPersonsSelectionListQueryHandler(IPartyInternalService service)
            => _service = service;

        public async Task<Result<IList<SelectionListDto>>> Handle(GetPersonsSelectionListQuery request, CancellationToken ct)
        {
            List<PartyDto> users = await _service.GetParties(request.Name);
            var result = users.Select(x => new SelectionListDto(x.Id.ToString(), $"{x.FullName}"));
            return Result<IList<SelectionListDto>>.Ok(result.ToList());
        }
    }
}
