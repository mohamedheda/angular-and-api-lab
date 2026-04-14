using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using WebApplication1.DTOs;
using WebApplication1.Models;

namespace WebApplication1.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        IConfiguration configuration;
        private readonly Microsoft.AspNetCore.Identity.UserManager<Student> userManager;

        public AuthController(IConfiguration configuration, UserManager<Student> userManager)
        {
            this.configuration = configuration;
            this.userManager = userManager;
        }

        [HttpPost("register")]
        [EndpointSummary("Register a new student")]
        [EndpointDescription("Creates a student account with email and password using ASP.NET Identity.")]
        [ProducesResponseType(typeof(string), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Register(RegisterStudentDTO registerStudentDTO) { 
            var existing = await userManager.FindByEmailAsync(registerStudentDTO.Email ?? string.Empty);
            if (existing != null)
            {
                return BadRequest("Email already registered");
            }
            var maxStId = await userManager.Users
                .OrderByDescending(s => s.StId)
                .Select(s => s.StId)
                .FirstOrDefaultAsync();
            var nextStId = maxStId + 1;
            var student = new Student
            {
                StId = nextStId,
                UserName = registerStudentDTO.Email,
                Email = registerStudentDTO.Email,
                StFname = registerStudentDTO.StFname,
                StLname = registerStudentDTO.StLname
            };
            var result = await userManager.CreateAsync(student, registerStudentDTO.Password);
            if(result.Succeeded) {
                return Ok("Registration successful");
            } else {
                return BadRequest(result.Errors);
            }
        }

        [HttpPost("login")]
        [EndpointSummary("Login")]
        [EndpointDescription("Validates email and password, then returns a JWT access token.")]
        [ProducesResponseType(typeof(LoginResponseDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> Login([FromBody] LoginStudentDTO loginStudentDTO)
        {
            if (loginStudentDTO == null || string.IsNullOrWhiteSpace(loginStudentDTO.Email) || string.IsNullOrWhiteSpace(loginStudentDTO.Password))
            {
                return BadRequest("Email and password are required.");
            }

            var student = await userManager.FindByEmailAsync(loginStudentDTO.Email);
            if (student == null)
            {
                return Unauthorized("Invalid email or password.");
            }

            var isValidPassword = await userManager.CheckPasswordAsync(student, loginStudentDTO.Password);
            if (!isValidPassword)
            {
                return Unauthorized("Invalid email or password.");
            }

            var token = GenerateToken(student);
            return Ok(new LoginResponseDTO { Token = token });
        }

        [HttpPost("logout")]
        [EndpointSummary("Logout")]
        [EndpointDescription("Acknowledges logout. JWT access tokens are not stored on the server; remove the token on the client (e.g. clear storage) so it is no longer sent.")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        public IActionResult Logout()
        {
            return NoContent();
        }

        [HttpGet("validate")]
        [EndpointSummary("Validate JWT")]
        [EndpointDescription("Checks whether the Bearer token in the Authorization header is valid.")]
        [ProducesResponseType(typeof(ValidateTokenResponseDTO), StatusCodes.Status200OK)]
        public IActionResult validate()
        {
            var isValid = validateToken(Request.Headers["Authorization"].FirstOrDefault()?.Split(" ")[1] ?? string.Empty);
            return Ok(new ValidateTokenResponseDTO { IsValid = isValid });
        }

        private bool validateToken(string token)
        {

            var JWTSettings = configuration.GetSection("JWTSettings");
            var key = new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(JWTSettings["SecretKey"]));
            var validationParameters = new TokenValidationParameters()
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,

                ValidIssuer = JWTSettings["Issuer"],
                ValidAudience = JWTSettings["Audience"],
                IssuerSigningKey = new SymmetricSecurityKey(
                                   Encoding.UTF8.GetBytes(JWTSettings["SecretKey"]!))
            };

            try
            {
                new JwtSecurityTokenHandler().ValidateToken(
                    token, validationParameters, out _);

                return true;
            }
            catch
            {
                return false;
            }

        }
        private string GenerateToken(Student student)
        {
            List<Claim> claims = new List<Claim>();
            claims.Add(new Claim(ClaimTypes.Name, $"{student.StFname} {student.StLname}".Trim()));
            claims.Add(new Claim(ClaimTypes.Email, student.Email ?? string.Empty));
            claims.Add(new Claim(ClaimTypes.Role, "Student"));
            claims.Add(new Claim(ClaimTypes.NameIdentifier, student.StId.ToString()));

            var JWTSettings = configuration.GetSection("JWTSettings");
            var key= new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(JWTSettings["SecretKey"]));


            var token = new JwtSecurityToken(
                    issuer: JWTSettings["Issuer"],
                    audience: JWTSettings["Audience"],
                    claims: claims,
                    expires: DateTime.Now.AddMinutes(int.Parse(JWTSettings["ExpiryMinutes"])),
                    signingCredentials : new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
                );
            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
