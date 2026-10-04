import type {
  GenerationInput,
  GenerationRequestBody,
  InspirationRef,
} from "@/lib/generation/types"

import type { GenerationViewWire } from "./schemas"

type Seller = GenerationRequestBody["seller"]

/** Whitespace-only optional text means "nothing entered". */
function hasText(value: string): boolean {
  return value.trim() !== ""
}

/**
 * Builds the `POST /api/generations` body. The form's `offerDetails` is the
 * API's `productDetails`. Optional fields are sent only when filled, and
 * values are sent exactly as typed: exact poster copy must stay verbatim.
 */
export function buildGenerationRequest({
  productAssetId,
  inspiration,
  brief,
}: GenerationInput): GenerationRequestBody {
  return {
    productAssetId,
    inspiration: copyInspiration(inspiration),
    seller: {
      productName: brief.productName,
      ...(hasText(brief.offerDetails) && { productDetails: brief.offerDetails }),
      ...(hasText(brief.exactText) && { exactText: brief.exactText }),
      creativeInstructions: brief.creativeInstructions,
      posterLanguage: brief.posterLanguage,
    },
  }
}

function copyInspiration(ref: InspirationRef): InspirationRef {
  return "galleryId" in ref
    ? { galleryId: ref.galleryId }
    : { assetId: ref.assetId }
}

/** A saved generation's inputs, in the same form as the request that made it. */
export function requestFromInputs(
  inputs: GenerationViewWire["inputs"]
): GenerationRequestBody {
  const { product, inspiration, seller } = inputs
  return {
    productAssetId: product.id,
    inspiration:
      inspiration.galleryId === null
        ? { assetId: inspiration.id }
        : { galleryId: inspiration.galleryId },
    seller: {
      productName: seller.productName,
      ...(seller.productDetails !== undefined && {
        productDetails: seller.productDetails,
      }),
      ...(seller.exactText !== undefined && { exactText: seller.exactText }),
      creativeInstructions: seller.creativeInstructions,
      posterLanguage: seller.posterLanguage,
    },
  }
}

function sameInspiration(a: InspirationRef, b: InspirationRef): boolean {
  if ("galleryId" in a) return "galleryId" in b && a.galleryId === b.galleryId
  return "assetId" in b && a.assetId === b.assetId
}

const SELLER_KEYS: readonly (keyof Seller)[] = [
  "productName",
  "productDetails",
  "exactText",
  "creativeInstructions",
  "posterLanguage",
]

/** True when two bodies describe the same submission (field-for-field). */
export function isSameRequest(
  a: GenerationRequestBody,
  b: GenerationRequestBody
): boolean {
  return (
    a.productAssetId === b.productAssetId &&
    sameInspiration(a.inspiration, b.inspiration) &&
    SELLER_KEYS.every((key) => a.seller[key] === b.seller[key])
  )
}
