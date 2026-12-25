using Core.Application.Abstractions;
using Microsoft.Extensions.Logging;
using People.Application.Dtos;
using People.Application.Interfaces;
using People.Domain.Entities;
using People.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace People.Infrastructure.Services
{
    public class PartyService : IPartyInternalService
    {
        private readonly IRepository<PeopleDbContext, Party, Guid> _partyRepository;
        private readonly ILogger<PartyService> _logger;
        public PartyService(IRepository<PeopleDbContext, Party, Guid> partyRepository, ILogger<PartyService> logger)
        {
            _partyRepository = partyRepository;
            _logger = logger;
        }
        public  async Task<List<PartyDto>> GetParties(string? name)
        {
            var list = await _partyRepository.GetAllAsync(i => i.NaturalPeople, i => i.LegalPeople);
            return list.Select(a => new PartyDto
            {
                Id = a.Id,
                FullName = (a.NaturalPeople != null) ? a.NaturalPeople.FirstOrDefault().FullName.ToString() : ((a.LegalPeople != null) ? a.LegalPeople.FirstOrDefault().Title : null),
                type = (a.NaturalPeople != null) ? PartyType.NaturalPerson : ((a.LegalPeople != null) ? PartyType.LegalPerson : null)
            }).ToList();
        }
    }
}
