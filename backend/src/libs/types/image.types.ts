export type SupportedImageFormat = 'jpeg' | 'png' | 'webp';

export type SupportedImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

/** Facts read from decoded image bytes; never from the file name or client headers. */
export interface ImageInspection {
  readonly format: SupportedImageFormat;
  readonly mimeType: SupportedImageMimeType;
  readonly width: number;
  readonly height: number;
  readonly hasAlpha: boolean;
  /** True when every pixel is fully opaque (also true when there is no alpha channel). */
  readonly isOpaque: boolean;
  /** EXIF orientation (1–8) when present; reported, not normalized. */
  readonly orientation: number | null;
  readonly byteLength: number;
}

/** A validated image ready to send to a provider. Bytes are passed through unchanged. */
export interface InputImage {
  readonly bytes: Buffer;
  readonly filename: string;
  readonly mimeType: SupportedImageMimeType;
}

export type ImageValidationReason =
  | 'empty'
  | 'too_large'
  | 'combined_too_large'
  | 'too_many_pixels'
  | 'unsupported_format'
  | 'animated'
  | 'corrupt';
