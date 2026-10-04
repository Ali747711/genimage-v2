import { describe, expect, it } from "vitest"

import { EMPTY_BRIEF, type PostBrief } from "@/lib/post-brief"
import { generationView, INSPIRATION_ID, PRODUCT_ID } from "@/test/fixtures"

import {
  buildGenerationRequest,
  isSameRequest,
  requestFromInputs,
} from "./generation-request"

const brief = (overrides: Partial<PostBrief> = {}): PostBrief => ({
  ...EMPTY_BRIEF,
  productName: "Rose Eau",
  creativeInstructions: "Pink floral editorial",
  ...overrides,
})

describe("buildGenerationRequest", () => {
  it("maps the form's offerDetails to the API's productDetails", () => {
    const body = buildGenerationRequest({
      productAssetId: PRODUCT_ID,
      inspiration: { galleryId: "oval-mirror" },
      brief: brief({ offerDetails: "50 ml, 250 000 so'm" }),
    })

    expect(body.seller.productDetails).toBe("50 ml, 250 000 so'm")
    expect(body.seller).not.toHaveProperty("offerDetails")
  })

  it("omits optional fields that are empty or whitespace only", () => {
    const body = buildGenerationRequest({
      productAssetId: PRODUCT_ID,
      inspiration: { assetId: INSPIRATION_ID },
      brief: brief({ offerDetails: "", exactText: "  \n " }),
    })

    expect(body).toEqual({
      productAssetId: PRODUCT_ID,
      inspiration: { assetId: INSPIRATION_ID },
      seller: {
        productName: "Rose Eau",
        creativeInstructions: "Pink floral editorial",
        posterLanguage: "uz",
      },
    })
    expect(Object.keys(body.seller)).not.toContain("exactText")
  })

  it("sends exact text verbatim, including surrounding spaces", () => {
    const exactText = "  Double Seti — 79 000 so‘m!  "
    const body = buildGenerationRequest({
      productAssetId: PRODUCT_ID,
      inspiration: { galleryId: "plinth-lineup" },
      brief: brief({ exactText, posterLanguage: "ru" }),
    })

    expect(body.seller.exactText).toBe(exactText)
    expect(body.seller.posterLanguage).toBe("ru")
  })

  it("serializes to the JSON the backend expects", () => {
    const body = buildGenerationRequest({
      productAssetId: PRODUCT_ID,
      inspiration: { galleryId: "oval-mirror" },
      brief: brief(),
    })

    expect(JSON.parse(JSON.stringify(body))).toEqual({
      productAssetId: PRODUCT_ID,
      inspiration: { galleryId: "oval-mirror" },
      seller: {
        productName: "Rose Eau",
        creativeInstructions: "Pink floral editorial",
        posterLanguage: "uz",
      },
    })
  })
})

describe("requestFromInputs / isSameRequest", () => {
  it("rebuilds an uploaded-inspiration request from saved inputs", () => {
    const view = generationView()
    const fromServer = requestFromInputs(view.inputs)
    const sent = buildGenerationRequest({
      productAssetId: PRODUCT_ID,
      inspiration: { assetId: INSPIRATION_ID },
      brief: brief(),
    })

    expect(fromServer).toEqual(sent)
    expect(isSameRequest(fromServer, sent)).toBe(true)
  })

  it("uses the gallery id when the inspiration came from the gallery", () => {
    const view = generationView()
    const inputs = {
      ...view.inputs,
      inspiration: { ...view.inputs.inspiration, galleryId: "oval-mirror" },
      seller: { ...view.inputs.seller, productDetails: "50 ml", exactText: "Yangi" },
    }

    expect(requestFromInputs(inputs)).toEqual({
      productAssetId: PRODUCT_ID,
      inspiration: { galleryId: "oval-mirror" },
      seller: { ...inputs.seller },
    })
  })

  it("detects any changed field", () => {
    const base = buildGenerationRequest({
      productAssetId: PRODUCT_ID,
      inspiration: { galleryId: "oval-mirror" },
      brief: brief({ exactText: "Sale" }),
    })

    expect(isSameRequest(base, { ...base, productAssetId: "other" })).toBe(false)
    expect(
      isSameRequest(base, { ...base, inspiration: { galleryId: "stacked-cups" } })
    ).toBe(false)
    expect(
      isSameRequest(base, { ...base, inspiration: { assetId: "oval-mirror" } })
    ).toBe(false)
    expect(
      isSameRequest(
        { ...base, inspiration: { assetId: INSPIRATION_ID } },
        base
      )
    ).toBe(false)
    expect(
      isSameRequest(base, {
        ...base,
        seller: { ...base.seller, exactText: undefined },
      })
    ).toBe(false)
  })
})
