import { HttpErrorResponse } from '@angular/common/http';
import { ApiProblemDetails, IdentityErrorItem } from '../models/auth.models';

/**
 * Parses API errors into user-facing strings (Identity array, Problem Details, ModelState, plain text).
 */
export function parseHttpErrorMessages(err: unknown): string[] {
  if (!(err instanceof HttpErrorResponse)) {
    return ['An unexpected error occurred.'];
  }

  const body = err.error;

  if (Array.isArray(body) && body.length > 0 && isIdentityErrorArray(body)) {
    return body.map((item) => item.description);
  }

  if (typeof body === 'string' && body.trim()) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (Array.isArray(parsed) && parsed.length > 0 && isIdentityErrorArray(parsed)) {
        return parsed.map((item) => item.description);
      }
      if (parsed && typeof parsed === 'object') {
        return messagesFromProblemLike(parsed as ApiProblemDetails, err.message);
      }
    } catch {
      return [body];
    }
  }

  if (body && typeof body === 'object') {
    return messagesFromProblemLike(body as ApiProblemDetails, err.message);
  }

  return [err.message];
}

function isIdentityErrorArray(value: unknown[]): value is IdentityErrorItem[] {
  return value.every(
    (item) =>
      item !== null &&
      typeof item === 'object' &&
      'description' in item &&
      typeof (item as IdentityErrorItem).description === 'string',
  );
}

function messagesFromProblemLike(p: ApiProblemDetails, fallback: string): string[] {
  if (p.errors && typeof p.errors === 'object') {
    const msgs: string[] = [];
    for (const key of Object.keys(p.errors)) {
      const val = p.errors![key];
      if (Array.isArray(val)) {
        msgs.push(...val.filter((m) => typeof m === 'string'));
      }
    }
    if (msgs.length) {
      return msgs;
    }
  }
  const single = p.detail ?? p.title;
  if (single) {
    return [single];
  }
  return [fallback];
}
