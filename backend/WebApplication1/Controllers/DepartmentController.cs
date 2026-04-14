
using AutoMapper;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebApplication1.DTOs;
using WebApplication1.Models;

namespace WebApplication1.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DepartmentController : ControllerBase
    {
        public readonly NewitiContext _context;
        public readonly IMapper _mapper;

        public DepartmentController(NewitiContext context, IMapper mapper)
        {
            _context = context;
            _mapper = mapper;
        }

        [HttpGet]
        [EndpointSummary("Get all departments")]
        [EndpointDescription("Returns all departments along with their associated students.")]
        [ProducesResponseType(typeof(List<DepartmentDTO>), StatusCodes.Status200OK)]
        public IActionResult Get()
        {
            var departments = _context.Departments
                .Include(d => d.Students)
                .ToList();

            var departmentsDTO = _mapper.Map<List<DepartmentDTO>>(departments);


            return Ok(departmentsDTO);
        }

        [HttpGet("{id:int}")]
        [EndpointSummary("Get department by ID")]
        [EndpointDescription("Returns a single department with its students by the given department ID.")]
        [ProducesResponseType(typeof(DepartmentDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public IActionResult GetById(int id)
        {
            var d = _context.Departments
                .Include(d => d.Students)
                .FirstOrDefault(d => d.DeptId == id);

            if (d == null)
                return NotFound();

            var dto = _mapper.Map<DepartmentDTO>(d);


            return Ok(dto);
        }

        [HttpGet("{id:int}/courses")]
        [EndpointSummary("Get courses for department")]
        [EndpointDescription("Returns courses linked to this department only (Department_Course).")]
        [ProducesResponseType(typeof(List<CourseDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetCoursesByDepartment(int id)
        {
            var departmentExists = await _context.Departments.AnyAsync(d => d.DeptId == id);
            if (!departmentExists)
                return NotFound();

            var courses = await _context.Courses
                .AsNoTracking()
                .Where(c => c.DepartmentCourses.Any(dc => dc.DeptId == id))
                .Include(c => c.Top)
                .ToListAsync();

            return Ok(_mapper.Map<List<CourseDTO>>(courses));
        }

        [HttpPost]
        [EndpointSummary("Create a new department")]
        [EndpointDescription("Accepts a Department object in the request body and persists it to the database.")]
        [ProducesResponseType(typeof(Department), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public IActionResult Create([FromBody] Department department)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            _context.Departments.Add(department);
            _context.SaveChanges();

            return CreatedAtAction("GetById", new { id = department.DeptId }, department);
        }
        [EndpointSummary("Update a department")]
        [EndpointDescription("Updates an existing department. The ID in the URL must match the DeptId in the body.")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [HttpPut("{id:int}")]
        public IActionResult Put(int id, [FromBody] Department department)
        {
            if (department == null || id != department.DeptId)
                return BadRequest();

            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var d = _context.Departments.Find(id);
            if (d == null)
                return NotFound();

            d.DeptName = department.DeptName;
            d.DeptDesc = department.DeptDesc;
            d.DeptLocation = department.DeptLocation;
            d.DeptManager = department.DeptManager;
            d.ManagerHiredate = department.ManagerHiredate;

            _context.SaveChanges();

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [EndpointSummary("Delete a department")]
        [EndpointDescription("Permanently removes a department record from the database by its ID.")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public IActionResult Delete(int id)
        {
            var d = _context.Departments.Find(id);
            if (d == null)
                return NotFound();

            _context.Departments.Remove(d);
            _context.SaveChanges();

            return NoContent();
        }

        [HttpPost("{id:int}/courses/add")]
        [EndpointSummary("Add courses to department")]
        [EndpointDescription("Associates one or more existing courses with the department (skips duplicates).")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public IActionResult AddCourses(int id, [FromBody] DepartmentCoursesDTO dto)
        {
            var department = _context.Departments.Find(id);
            if (department == null)
                return NotFound("Department not found.");

            if (dto == null || dto.CourseIds == null || dto.CourseIds.Count == 0)
                return BadRequest("CourseIds are required.");

            var courseIds = dto.CourseIds.Distinct().ToList();
            var existingCourseIds = _context.Courses
                .Where(c => courseIds.Contains(c.CrsId))
                .Select(c => c.CrsId)
                .ToList();

            var missingIds = courseIds.Except(existingCourseIds).ToList();
            if (missingIds.Count > 0)
                return BadRequest($"These courses do not exist: {string.Join(", ", missingIds)}");

            var assignedCourseIds = _context.DepartmentCourses
                .Where(dc => dc.DeptId == id && courseIds.Contains(dc.CrsId))
                .Select(dc => dc.CrsId)
                .ToList();

            var toAdd = courseIds.Except(assignedCourseIds)
                .Select(courseId => new DepartmentCourse { DeptId = id, CrsId = courseId })
                .ToList();

            if (toAdd.Count > 0)
            {
                _context.DepartmentCourses.AddRange(toAdd);
                _context.SaveChanges();
            }

            return NoContent();
        }

        [HttpPost("{id:int}/courses/remove")]
        [EndpointSummary("Remove courses from department")]
        [EndpointDescription("Removes associations between the department and the given course IDs.")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public IActionResult RemoveCourses(int id, [FromBody] DepartmentCoursesDTO dto)
        {
            var department = _context.Departments.Find(id);
            if (department == null)
                return NotFound("Department not found.");

            if (dto == null || dto.CourseIds == null || dto.CourseIds.Count == 0)
                return BadRequest("CourseIds are required.");

            var courseIds = dto.CourseIds.Distinct().ToList();
            var toRemove = _context.DepartmentCourses
                .Where(dc => dc.DeptId == id && courseIds.Contains(dc.CrsId))
                .ToList();

            if (toRemove.Count > 0)
            {
                _context.DepartmentCourses.RemoveRange(toRemove);
                _context.SaveChanges();
            }

            return NoContent();
        }
}
}
