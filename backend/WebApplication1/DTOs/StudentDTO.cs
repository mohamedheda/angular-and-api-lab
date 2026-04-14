using System.Text.Json.Serialization;
using WebApplication1.Models;

namespace WebApplication1.DTOs
{
    public class StudentDTO
    {
        public int StId { get; set; }

        public string? StFname { get; set; }

        public string? StLname { get; set; }

        public string? StAddress { get; set; }

        public int? StAge { get; set; }



        [JsonIgnore]
        public int? DeptId { get; set; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public string? SupervisorName { get; set; }
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]

        public string? DeptName { get; set; }

    }
}
