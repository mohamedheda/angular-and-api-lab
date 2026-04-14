
using WebApplication1.Models;
using WebApplication1.Repositories;

namespace WebApplication1.UnitOfWorks
{
    public class UnitOfWork
    {
        private readonly NewitiContext _context;
        private GRepository<Student> studentRepo;
        private GRepository<Department> departmentRepo;

        public UnitOfWork(NewitiContext context)
        {
            _context = context;
        }

        public GRepository<Student> _studentRepo
        {
            get
            {
                if (studentRepo == null)
                    studentRepo = new GRepository<Student>(_context);
                return studentRepo;
            }
        }
        public GRepository<Department> _departmentRepo
        {
            get
            {
                if (departmentRepo == null)
                    departmentRepo = new GRepository<Department>(_context);
                return departmentRepo;
            }
        }
    }
}
