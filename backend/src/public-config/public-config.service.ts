import { Inject, Injectable } from '@nestjs/common';

import { APP_RUNTIME } from '../app.tokens';
import { AssetsService } from '../assets/assets.service';
import {
  INPUT_IMAGE_LIMITS,
  OPENAI,
  SELLER_INPUT_LIMITS,
} from '../libs/config';
import { POSTER_LANGUAGES } from '../libs/dto/openai/seller-input.dto';
import { parseImageSize } from '../libs/openai/openai-config';
import type { AppRuntime } from '../libs/types/app.types';
import type { PublicConfigView } from '../libs/types/public-config.types';
import { OpenAIService } from '../openai/openai.service';

const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Greatest common divisor, for a readable ratio such as 4:5. */
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** GET /api/config: readiness, limits and gallery metadata; never secrets or env values. */
@Injectable()
export class PublicConfigService {
  constructor(
    @Inject(APP_RUNTIME) private readonly runtime: AppRuntime,
    private readonly openai: OpenAIService,
    private readonly assets: AssetsService,
  ) {}

  getConfig(): PublicConfigView {
    return {
      readiness: this.openai.getReadiness().ready ? 'ready' : 'not_configured',
      mode: this.runtime.mode,
      limits: {
        maxFileBytes: INPUT_IMAGE_LIMITS.MAX_FILE_BYTES,
        maxCombinedBytes: INPUT_IMAGE_LIMITS.MAX_COMBINED_BYTES,
        maxPixels: INPUT_IMAGE_LIMITS.MAX_PIXELS,
        acceptedMimeTypes: ACCEPTED_MIME_TYPES,
        textUnit: 'code_points',
        text: {
          productName: SELLER_INPUT_LIMITS.PRODUCT_NAME_MAX,
          productDetails: SELLER_INPUT_LIMITS.PRODUCT_DETAILS_MAX,
          exactText: SELLER_INPUT_LIMITS.EXACT_TEXT_MAX,
          creativeInstructions: SELLER_INPUT_LIMITS.CREATIVE_INSTRUCTIONS_MAX,
        },
      },
      output: this.outputFormat(),
      languages: POSTER_LANGUAGES,
      gallery: this.assets.galleryEntries().map((entry) => ({
        id: entry.id,
        width: entry.width,
        height: entry.height,
      })),
    };
  }

  /** The configured size when ready, otherwise the documented 1024×1280 default. */
  private outputFormat(): PublicConfigView['output'] {
    const configured = this.runtime.openai.config.settings?.imageSize;
    const fallback = parseImageSize(OPENAI.DEFAULT_IMAGE_SIZE);
    const size =
      configured ??
      (fallback.ok ? fallback.size : { width: 1024, height: 1280 });
    const divisor = gcd(size.width, size.height);
    return {
      width: size.width,
      height: size.height,
      aspectRatio: `${size.width / divisor}:${size.height / divisor}`,
      format: OPENAI.IMAGE_OUTPUT_FORMAT,
    };
  }
}
