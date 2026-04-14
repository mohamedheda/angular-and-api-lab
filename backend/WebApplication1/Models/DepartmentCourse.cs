namespace WebApplication1.Models;

public class DepartmentCourse
{
    public int DeptId { get; set; }
    public int CrsId { get; set; }

    public virtual Department Department { get; set; } = null!;
    public virtual Course Course { get; set; } = null!;
}
