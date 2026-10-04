import { ParseUUIDPipe } from '@nestjs/common';

import { ApiError } from '../libs/http/errors/api.error';

/** Route ids must be UUIDs before any lookup; anything else (including paths) is 400. */
export function uuidParamPipe(): ParseUUIDPipe {
  return new ParseUUIDPipe({
    exceptionFactory: () =>
      new ApiError(400, 'invalid_id', 'The id is not a valid identifier.'),
  });
}
