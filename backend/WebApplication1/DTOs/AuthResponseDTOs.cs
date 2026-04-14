namespace WebApplication1.DTOs;

public class LoginResponseDTO
{
    public string Token { get; set; } = string.Empty;
}

public class ValidateTokenResponseDTO
{
    public bool IsValid { get; set; }
}
