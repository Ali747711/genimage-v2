import type { ExecutionContext } from '@nestjs/common';

import { ApiError } from '../libs/http/errors/api.error';
import { isOriginAllowed, OriginGuard } from './origin.guard';

const ALLOWED = ['http://127.0.0.1:5173'];

function context(method: string, origin?: string): ExecutionContext {
  const request = { method, headers: origin ? { origin } : {} };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('OriginGuard', () => {
  it.each([
    ['GET', undefined, true],
    ['HEAD', 'https://evil.example', true],
    ['POST', 'http://127.0.0.1:5173', true],
    ['POST', undefined, false],
    ['POST', 'https://evil.example', false],
    ['DELETE', 'http://127.0.0.1:5173.evil.example', false],
    ['put', 'null', false],
  ])('%s with Origin %p → %s', (method, origin, allowed) => {
    expect(isOriginAllowed(method, origin, ALLOWED)).toBe(allowed);
  });

  it('throws a 403 ApiError for a rejected mutation', () => {
    const guard = new OriginGuard(ALLOWED);
    expect(guard.canActivate(context('GET'))).toBe(true);
    expect(() =>
      guard.canActivate(context('POST', 'https://evil.example')),
    ).toThrow(ApiError);
  });
});
