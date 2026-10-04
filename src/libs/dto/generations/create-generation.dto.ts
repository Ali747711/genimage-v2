import { z } from 'zod';

import { GENERATION } from '../../config';
import { SellerInputSchema } from '../openai/seller-input.dto';

/**
 * POST /api/generations body. Inspiration is exactly one uploaded asset or one gallery id.
 * The seller brief is the shared SellerInput (the frontend maps `offerDetails` → `productDetails`).
 */
export const CreateGenerationSchema = z.strictObject({
  productAssetId: z.uuid(),
  inspiration: z.union([
    z.strictObject({ assetId: z.uuid() }),
    z.strictObject({
      galleryId: z.string().min(1).max(GENERATION.GALLERY_ID_MAX),
    }),
  ]),
  seller: SellerInputSchema,
});

export type CreateGenerationInput = z.infer<typeof CreateGenerationSchema>;
