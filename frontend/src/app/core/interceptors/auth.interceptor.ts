import { HttpInterceptorFn } from '@angular/common/http';

const TOKEN_KEY = 'access_token';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isAuthRoute =
    req.url.includes('/api/Auth/login') || req.url.includes('/api/Auth/register');
  if (isAuthRoute) {
    return next(req);
  }
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
