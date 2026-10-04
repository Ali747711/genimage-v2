import type { ImageValidationReason } from '../../types/image.types';

/** An image failed byte-level validation. The message is safe to show to the user. */
export class ImageValidationError extends Error {
  readonly reason: ImageValidationReason;

  constructor(reason: ImageValidationReason, message: string) {
    super(message);
    this.name = 'ImageValidationError';
    this.reason = reason;
  }
}
