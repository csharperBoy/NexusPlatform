using People.Application.Dtos;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace People.Application.Interfaces
{
    public interface IPartyInternalService
    {
        Task<List<PartyDto>> GetParties(string? name);
       
    }
}
