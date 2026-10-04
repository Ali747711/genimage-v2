import type { BriefTextField } from "@/lib/post-brief"

/** Element IDs the create-post UI focuses programmatically. */
export const FOCUS_IDS = {
  productDrop: "product-image-drop",
  productReplace: "product-image-replace",
  inspirationDrop: "inspiration-image-drop",
  inspirationReplace: "inspiration-image-replace",
  inspirationChange: "inspiration-gallery-change",
  resultHeading: "result-heading",
  field: (field: BriefTextField) => `brief-${field}`,
} as const
