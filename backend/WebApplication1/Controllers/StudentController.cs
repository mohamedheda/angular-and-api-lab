using AutoMapper;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebApplication1.DTOs;
using WebApplication1.Models;
using WebApplication1.Repositories;
using WebApplication1.UnitOfWorks;

namespace WebApplication1.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class StudentController : ControllerBase
    {
        private readonly IMapper _mapper;
        private readonly UnitOfWork _unitOfWork;
            

        public StudentController(UnitOfWork _unitOfWork, IMapper mapper)
        {
            _mapper = mapper;
            this._unitOfWork = _unitOfWork;
        }


        [HttpGet]
        [EndpointSummary("Get students and departments")]
        [EndpointDescription("Returns all students and all departments in one response (for forms and lists).")]
        [ProducesResponseType(typeof(StudentListPageDTO), StatusCodes.Status200OK)]
        public IActionResult Get()
        {

            var students = _unitOfWork._studentRepo.getAll();
            var departments = _unitOfWork._departmentRepo.getAll();
            return Ok(new StudentListPageDTO
            {
                Students = students,
                Departments = departments
            });
        }

        [HttpGet("all")]
        [EndpointSummary("Get all students")]
        [EndpointDescription("Returns all students with department name and supervisor name (no password or identity secrets).")]
        [ProducesResponseType(typeof(List<StudentDTO>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetAll()
        {
            var students = await _unitOfWork._studentRepo.db.Set<Student>()
                .AsNoTracking()
                .Include(s => s.Dept)
                .Include(s => s.StSuperNavigation)
                .ToListAsync();

            return Ok(_mapper.Map<List<StudentDTO>>(students));
        }

        [HttpGet("{id}")]
        [EndpointSummary("Get student by ID")]
        [EndpointDescription("Returns a single student by StId.")]
        [ProducesResponseType(typeof(Student), StatusCodes.Status200OK)]
        public IActionResult GetByID(int id) {
           var student = _unitOfWork._studentRepo.get(id);
            return Ok(student);
        }


        [HttpPost]
        [EndpointSummary("Create student")]
        [EndpointDescription("Adds a new student record. If StId is omitted or 0, the next available StId is assigned (same rule as auth register).")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        public async Task<IActionResult> Create(Student student)
        {
            if (student == null)
                return BadRequest();

            var students = _unitOfWork._studentRepo.db.Set<Student>();

            if (student.StId <= 0)
            {
                var maxStId = await students
                    .OrderByDescending(s => s.StId)
                    .Select(s => s.StId)
                    .FirstOrDefaultAsync();
                student.StId = maxStId + 1;
            }
            else if (await students.AnyAsync(s => s.StId == student.StId))
            {
                return Conflict("A student with this StId already exists.");
            }

            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            _unitOfWork._studentRepo.add(student);
            return Ok();
        }


        [HttpPut("{id}")]
        [EndpointSummary("Update student")]
        [EndpointDescription("Updates an existing student. URL id must match StId in the body.")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public IActionResult Put(int id, Student student) {
            if (id == null || student == null || id != student.StId)
                return BadRequest();

            if (ModelState.IsValid) {
                _unitOfWork._studentRepo.edit(student);
                return Ok();
            }
            return BadRequest();
        }

    [HttpDelete("{id}")]
        [EndpointSummary("Delete student")]
        [EndpointDescription("Deletes a student by StId.")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public IActionResult Delete(int id) {

            if (id == null)
                return BadRequest();
            if (ModelState.IsValid) {
                _unitOfWork._studentRepo.delete(id);
                return Ok();
            }

            return BadRequest();
        } 
    
    }
}
