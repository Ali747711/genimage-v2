import type { AppMode } from '../enums/generation.enum';
import type { PosterLanguage } from '../dto/openai/seller-input.dto';
import type { SupportedImageMimeType } from './image.types';

/** GET /api/config: non-secret readiness, limits and metadata. Never key presence details. */
export interface PublicConfigView {
  readonly readiness: 'ready' | 'not_configured';
  readonly mode: AppMode;
  readonly limits: {
    readonly maxFileBytes: number;
    readonly maxCombinedBytes: number;
    readonly maxPixels: number;
    readonly acceptedMimeTypes: readonly SupportedImageMimeType[];
    readonly textUnit: 'code_points';
    readonly text: {
      readonly productName: number;
      readonly productDetails: number;
      readonly exactText: number;
      readonly creativeInstructions: number;
    };
  };
  readonly output: {
    readonly width: number;
    readonly height: number;
    readonly aspectRatio: string;
    readonly format: string;
  };
  readonly languages: readonly PosterLanguage[];
  readonly gallery: readonly {
    readonly id: string;
    readonly width: number;
    readonly height: number;
  }[];
}
