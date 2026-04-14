using WebApplication1.Models;

namespace WebApplication1.DTOs;

public class StudentListPageDTO
{
    public List<Student> Students { get; set; } = new();
    public List<Department> Departments { get; set; } = new();
}
