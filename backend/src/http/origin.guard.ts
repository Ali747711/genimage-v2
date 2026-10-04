import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import { ApiError } from '../libs/http/errors/api.error';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Pure decision, exported for tests: reads are open, mutations need an exact allowed Origin. */
export function isOriginAllowed(
  method: string,
  origin: string | undefined,
  allowedOrigins: readonly string[],
): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) {
    return true;
  }
  return origin !== undefined && allowedOrigins.includes(origin);
}

/**
 * PRD §9.1: block website-triggered paid actions. Every mutating request must carry an
 * Origin from the allowed local list; a missing or foreign Origin is 403.
 * Runs before interceptors, so a rejected upload is never parsed.
 */
export class OriginGuard implements CanActivate {
  constructor(private readonly allowedOrigins: readonly string[]) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (
      isOriginAllowed(
        request.method,
        request.headers.origin,
        this.allowedOrigins,
      )
    ) {
      return true;
    }
    throw new ApiError(
      403,
      'forbidden_origin',
      'Changes are accepted only from the local genImage app.',
    );
  }
}
