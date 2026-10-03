import { z } from 'zod';

import { EXACT_COPY_MARKERS, SELLER_INPUT_LIMITS } from '../../config';

/**
 * Seller brief (PRD §5.1). Values are validated, never transformed:
 * exactText in particular must reach the final prompt byte-for-byte.
 */

export const POSTER_LANGUAGES = ['uz', 'ru'] as const;

export type PosterLanguage = (typeof POSTER_LANGUAGES)[number];

export const POSTER_LANGUAGE_LABELS: Readonly<Record<PosterLanguage, string>> =
  {
    uz: 'Uzbek (Latin script)',
    ru: 'Russian (Cyrillic script)',
  };

const notBlank = (value: string): boolean => value.trim().length > 0;

const withoutCopyMarkers = (value: string): boolean =>
  !value.includes(EXACT_COPY_MARKERS.START) &&
  !value.includes(EXACT_COPY_MARKERS.END);

export const SellerInputSchema = z.strictObject({
  productName: z
    .string()
    .max(SELLER_INPUT_LIMITS.PRODUCT_NAME_MAX)
    .refine(notBlank, 'Product name is required'),
  productDetails: z
    .string()
    .max(SELLER_INPUT_LIMITS.PRODUCT_DETAILS_MAX)
    .optional(),
  exactText: z
    .string()
    .max(SELLER_INPUT_LIMITS.EXACT_TEXT_MAX)
    .refine(withoutCopyMarkers, 'Exact text contains a reserved delimiter')
    .optional(),
  creativeInstructions: z
    .string()
    .max(SELLER_INPUT_LIMITS.CREATIVE_INSTRUCTIONS_MAX)
    .refine(notBlank, 'Creative instructions are required'),
  posterLanguage: z.enum(POSTER_LANGUAGES),
});

export type SellerInput = z.infer<typeof SellerInputSchema>;
