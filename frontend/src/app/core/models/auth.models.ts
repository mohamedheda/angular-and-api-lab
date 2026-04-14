export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface RegisterRequest {
  stFName: string;
  stLName: string;
  email: string;
  password: string;
}

export interface ApiProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

/** ASP.NET Identity password / user validation errors returned as JSON array */
export interface IdentityErrorItem {
  code: string;
  description: string;
}
