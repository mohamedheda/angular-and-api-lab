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
    public class CourseController : ControllerBase
    {
        private readonly NewitiContext _context;
        private readonly IMapper _mapper;

        public CourseController(NewitiContext context, IMapper mapper)
        {
            _context = context;
            _mapper = mapper;
        }

        [HttpGet]
        [EndpointSummary("Get all courses")]
        [EndpointDescription("Returns all courses with topic name.")]
        [ProducesResponseType(typeof(List<CourseDTO>), StatusCodes.Status200OK)]
        public IActionResult Get()
        {
            var courses = _context.Courses
                .Include(c => c.Top)
                .ToList();

            return Ok(_mapper.Map<List<CourseDTO>>(courses));
        }

        [HttpGet("{id:int}")]
        [EndpointSummary("Get course by ID")]
        [EndpointDescription("Returns a single course by course ID, including topic name.")]
        [ProducesResponseType(typeof(CourseDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public IActionResult GetById(int id)
        {
            var course = _context.Courses
                .Include(c => c.Top)
                .FirstOrDefault(c => c.CrsId == id);

            if (course == null)
                return NotFound();

            return Ok(_mapper.Map<CourseDTO>(course));
        }

        [HttpPost]
        [EndpointSummary("Create a new course")]
        [EndpointDescription("Creates a course. CrsId must be supplied (not database-generated). Topic is not set here.")]
        [ProducesResponseType(typeof(Course), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public IActionResult Create([FromBody] CourseWriteDTO dto)
        {
            if (dto == null)
                return BadRequest();

            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var course = new Course
            {
                CrsId = dto.CrsId,
                CrsName = dto.CrsName,
                CrsDuration = dto.CrsDuration
            };

            _context.Courses.Add(course);
            _context.SaveChanges();

            return CreatedAtAction(nameof(GetById), new { id = course.CrsId }, course);
        }

        [HttpPut("{id:int}")]
        [EndpointSummary("Update a course")]
        [EndpointDescription("Updates course name and duration. URL id must match CrsId in the body. Topic is not changed here.")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public IActionResult Put(int id, [FromBody] CourseWriteDTO dto)
        {
            if (dto == null || id != dto.CrsId)
                return BadRequest();

            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var existingCourse = _context.Courses.Find(id);
            if (existingCourse == null)
                return NotFound();

            existingCourse.CrsName = dto.CrsName;
            existingCourse.CrsDuration = dto.CrsDuration;

            _context.SaveChanges();
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [EndpointSummary("Delete a course")]
        [EndpointDescription("Deletes a course by ID.")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public IActionResult Delete(int id)
        {
            var course = _context.Courses.Find(id);
            if (course == null)
                return NotFound();

            _context.Courses.Remove(course);
            _context.SaveChanges();
            return NoContent();
        }

        [HttpPost("{courseId:int}/enroll")]
        [EndpointSummary("Enroll student to course")]
        [EndpointDescription("Creates a Stud_Course row linking the student (by StId) to the course.")]
        [ProducesResponseType(typeof(StudCourse), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public IActionResult EnrollStudent(int courseId, [FromBody] EnrollStudentDTO dto)
        {
            if (dto == null)
                return BadRequest();

            var courseExists = _context.Courses.Any(c => c.CrsId == courseId);
            if (!courseExists)
                return NotFound("Course not found.");

            var studentExists = _context.Users.Any(s => s.StId == dto.StudentId);
            if (!studentExists)
                return NotFound("Student not found.");

            var alreadyEnrolled = _context.StudCourses.Any(sc => sc.CrsId == courseId && sc.StId == dto.StudentId);
            if (alreadyEnrolled)
                return BadRequest("Student is already enrolled in this course.");

            var enrollment = new StudCourse
            {
                CrsId = courseId,
                StId = dto.StudentId,
                Grade = dto.Grade
            };

            _context.StudCourses.Add(enrollment);
            _context.SaveChanges();

            return StatusCode(StatusCodes.Status201Created, enrollment);
        }
    }
}
