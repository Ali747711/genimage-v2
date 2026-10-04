import { z } from 'zod';

import { EXACT_COPY_MARKERS, SELLER_INPUT_LIMITS } from '../../config';

/**
 * Seller brief (PRD §5.1). Values are validated, never transformed:
 * exactText in particular must reach the final prompt byte-for-byte.
 * Lengths count Unicode code points, matching the frontend's `[...s].length`.
 */

export const POSTER_LANGUAGES = ['uz', 'ru'] as const;

export type PosterLanguage = (typeof POSTER_LANGUAGES)[number];

export const POSTER_LANGUAGE_LABELS: Readonly<Record<PosterLanguage, string>> =
  {
    uz: 'Uzbek (Latin script)',
    ru: 'Russian (Cyrillic script)',
  };

/** Code points, not UTF-16 units: Cyrillic letters and most emoji count as one. */
export function countCodePoints(value: string): number {
  return [...value].length;
}

const notBlank = (value: string): boolean => value.trim().length > 0;

const withoutCopyMarkers = (value: string): boolean =>
  !value.includes(EXACT_COPY_MARKERS.START) &&
  !value.includes(EXACT_COPY_MARKERS.END);

function limitedText(max: number) {
  return z.string().refine((value) => countCodePoints(value) <= max, {
    message: `Must be at most ${max} characters`,
  });
}

export const SellerInputSchema = z.strictObject({
  productName: limitedText(SELLER_INPUT_LIMITS.PRODUCT_NAME_MAX).refine(
    notBlank,
    'Product name is required',
  ),
  productDetails: limitedText(
    SELLER_INPUT_LIMITS.PRODUCT_DETAILS_MAX,
  ).optional(),
  exactText: limitedText(SELLER_INPUT_LIMITS.EXACT_TEXT_MAX)
    .refine(withoutCopyMarkers, 'Exact text contains a reserved delimiter')
    .optional(),
  creativeInstructions: limitedText(
    SELLER_INPUT_LIMITS.CREATIVE_INSTRUCTIONS_MAX,
  ).refine(notBlank, 'Creative instructions are required'),
  posterLanguage: z.enum(POSTER_LANGUAGES),
});

export type SellerInput = z.infer<typeof SellerInputSchema>;
