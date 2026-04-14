using WebApplication1.DTOs;
using WebApplication1.Models;
using AutoMapper;

namespace WebApplication1.Helpers
{
    public class MappingProfile : Profile
    {
        public MappingProfile()
        {
            CreateMap<Student, StudentDTO>()
                    .ForMember(dest => dest.DeptName, opt =>
                        opt.MapFrom(src => src.Dept != null
                            ? src.Dept.DeptName
                            : null))
                    .ForMember(dest => dest.SupervisorName, opt =>
                        opt.MapFrom(src => src.StSuperNavigation != null
                            ? src.StSuperNavigation.StFname + " " + src.StSuperNavigation.StLname
                            : null));

            CreateMap<Department, DepartmentDTO>()
                    .ForMember(dest => dest.StudentCount, opt =>
                        opt.MapFrom(src => src.Students.Count));

            CreateMap<Course, CourseDTO>()
                    .ForMember(dest => dest.TopicName, opt =>
                        opt.MapFrom(src => src.Top != null
                            ? src.Top.TopName
                            : null));
        }
    }
}
