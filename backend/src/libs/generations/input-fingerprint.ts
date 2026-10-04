import { createHash } from 'node:crypto';

import { GENERATION } from '../config';
import type { CreateGenerationInput } from '../dto/generations/create-generation.dto';

/**
 * Fingerprint of a submission for idempotency (PRD §9.2). Normalization is limited to
 * what cannot change meaning: key order, UUID case, and an absent optional field equals ''.
 * Text is otherwise compared verbatim, exactly as it is stored and sent to the model.
 */
export function fingerprintGenerationInput(
  input: CreateGenerationInput,
): string {
  const inspiration =
    'assetId' in input.inspiration
      ? ['asset', input.inspiration.assetId.toLowerCase()]
      : ['gallery', input.inspiration.galleryId];
  const { seller } = input;
  const canonical = [
    GENERATION.FINGERPRINT_VERSION,
    input.productAssetId.toLowerCase(),
    ...inspiration,
    seller.productName,
    seller.productDetails ?? '',
    seller.exactText ?? '',
    seller.creativeInstructions,
    seller.posterLanguage,
  ];
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}
