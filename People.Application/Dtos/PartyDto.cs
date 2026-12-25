using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace People.Application.Dtos
{
    public class PartyDto
    {
        public Guid Id { get; set; }
        public string? FullName { get; set; }
        public PartyType? type { get; set; }
    }
    public enum PartyType
    {
        NaturalPerson=1,
        LegalPerson = 2
    }
}
