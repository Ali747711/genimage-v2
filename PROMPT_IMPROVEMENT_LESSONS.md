# Image Generation: Prompt Improvement Lessons

Date: 2026-10-04  
Status: documented guidance; this file does not change the application's prompt or mark implementation tasks complete.

## 1. What we are trying to improve

Generate a complete advertisement with intentional composition, convincing materials, accurate products and approved copy. Keep v2's existing flow: product + inspiration + seller instructions → one prompt-preparation call → one image-generation call → preview/download.

Improve the art direction inside that flow before adding processing stages. These lessons come from our perfume and food-poster discussions and the supplied fried-chicken prompt series. Small, selected examples provide direction; they do not establish that all models perform equally or that a prompt change reliably wins.

## 2. Concrete art direction is more useful than adjective lists

The chicken prompts describe an actual scene: a floating thigh, thick sauce, specific ingredient accents, a coordinated background and studio lighting. That is their strongest feature.

Use this structure as a checklist, adapting it to the brief:

**Hero product → composition → material interaction → supporting elements → palette → lighting → typography.**

| Vague instruction | More concrete direction |
| --- | --- |
| Hyper-realistic, ultra-detailed | Resolve crisp coating, translucent droplets and distinct sauce edges; keep the hero sharply focused. |
| Cinematic lighting | A small hard light from upper left creates a defined cast shadow; a narrow rear light separates the product from the background. |
| Premium composition | A single large hero occupies the lower two-thirds, with clear headline space above. |
| Dynamic sauce | One thick sauce arc passes behind and beneath the product, leaving most of its surface visible. |
| Surreal | Suspend the product at a slight diagonal while keeping its materials and lighting physically convincing. |

These are examples, not mandatory styling. A soft floral advertisement and a graphic food promotion need different choices. Do not force harsh flash, floating objects, creamy bokeh or sauce splashes into every brief.

## 3. Give each input a clear role

- **Product image:** authority for product identity, shape, packaging, labels and visible contents.
- **Seller details:** authority for quantities, ingredients, prices, offers and claims.
- **Approved copy:** authority for the words to render, including spelling and punctuation.
- **Inspiration image:** direction for composition, palette, lighting, typography hierarchy and atmosphere.
- **User instructions:** explicit creative changes to the inspiration, within the supplied product facts.

Do not import another brand's logo, offer, packaging text or ingredient claims from an inspiration image. When instructions conflict with product facts, surface the conflict rather than silently inventing an answer.

## 4. Preserve what makes the reference distinctive

Identify a few defining features before writing the final prompt. For the bicycle-basket concept, rider viewpoint, visible handlebars/hands, basket placement and saturated background are significant. Replacing the viewpoint with a generic front-facing arrangement can lose the concept even when the colors match.

For a multi-panel moodboard, extract its shared visual language and create **one finished poster**, unless a collage is explicitly requested. Reference adaptation may involve bold typography or graphic shapes as much as photographic realism.

Allow useful scene details where the brief supports them. Blanket instructions such as “no decorative objects” can constrain the desired richness. Keep exclusions specific to actual risks: competing products, unauthorized text, obscured labels or irrelevant props.

## 5. Protect the hero and factual accuracy

- Specify a useful camera angle, product scale and focal hierarchy.
- Keep the product recognizable; place effects behind or around important surfaces.
- Preserve required item counts and packaging identity in combo advertisements.
- Use a few purposeful accents instead of filling the frame with particles and props.
- Use only confirmed ingredients. Flowers near perfume are decorative unless the seller confirms fragrance notes; food ingredients can imply the actual recipe.
- Never invent packaging claims such as “NATURAL FOODS.” A polished composition does not compensate for incorrect branding.

Generation instructions reduce risks but do not guarantee fidelity. Inspect the resulting product, labels and text before publication.

## 6. Typography needs both content and layout instructions

Specify the exact approved copy and a clear hierarchy: headline, offer, supporting line, and any requested call to action. Reserve enough space and avoid unnecessary competing text.

The hard-flash perfume experiment showed that a visually attractive result can still wrap a requested single-line headline. Separate two requirements:

1. **Content fidelity:** exact words, numbers, spelling and punctuation.
2. **Layout fidelity:** line breaks, placement, size and hierarchy.

Open product decision: whether line breaks are always literal or may adapt to the composition. Until that is explicitly resolved, preserve the current contract. Prompt preparation and the server's copy instructions must not contradict each other.

## 7. Lessons from the chicken variations

| Concept | Useful direction | Risk to address |
| --- | --- | --- |
| Tartar Refresh | Yellow background, white sauce and green accents create clear separation. | Too many airborne ingredients distract from the chicken. |
| White Truffle Luxury | Restrained palette and mushroom details suggest a premium scene. | Beige sauce/background and golden chicken may merge without separation. |
| Smoked Cheese Indulgence | Thick cheese gives a distinct material interaction. | Excess sauce can conceal the crust and product silhouette. |
| Miso Umami | Sesame and seaweed provide specific surface details. | “Umami cream” and “dimensional drama” need visible, concrete interpretation. |

Illustrative prompt for a fictional, seller-confirmed tartar product:

> Create one portrait food advertisement. Use the product image to preserve the fried chicken thigh's shape, portion and coating. Show it suspended at a slight diagonal in a close three-quarter view, with its entire silhouette visible. One thick tartar-sauce arc passes behind and beneath it, leaving most of the golden crust exposed. Add a few caper, dill and pickle accents near the sauce. Use a saturated lemon-yellow background, a hard key light from upper left and a narrow rear rim light. Show crisp coating texture, credible sauce viscosity and separate droplets. Reserve clear space above the product for the supplied headline. Render only the approved copy; add no other claims or branding.

This is a concept example, not a successful tested baseline or a universal prompt template.

## 8. JSON is organization, not a quality guarantee

Structured fields can make creative decisions easier to inspect. Avoid maintaining both a set of fields and an independently written full prompt that contradicts those fields. Keep one authoritative set of choices and assemble a coherent final instruction.

Do not assume prompt syntax such as `--ar 3:4` configures an API. Set supported output dimensions through the actual request settings. V2 currently targets **4:5 portrait**; the supplied chicken series' 3:4 preference does not change that requirement.

## 9. Interpret our experiments carefully

- The floral scene with roses, glass and material detail supported a richer composition than sparse styling in our reviewed examples. This does not isolate which instruction caused the difference.
- The hard-flash rewrite produced a modest style shift and a headline-layout problem. Strong reference influence is a possible explanation for the remaining softness, not a proven cause.
- The red food-reference examples illustrate how palette, product scale and typography can change campaign identity. More dramatic food presentation still needs a product-fidelity check.
- The EVOS review exposed invented packaging wording. Treat visual appeal and publication readiness as separate judgments.
- Different ChatGPT and API results do not establish model equivalence or reveal ChatGPT's internal generation settings.

Existing experiment records: [floral review](../results/codex-results-review.md), [flash experiment](../results/codex-floral-perfume-flash-test.md). These lessons do not replace the acceptance record in [TODOs_V2.md](TODOs_V2.md).

## 10. Next implementation and testing direction

Apply these ideas inside the existing prompt-preparation step when prompt improvement is authorized. Preserve original image inputs and the approved-copy contract. No additional agents, image-editing stages, automatic judges or provider framework are needed for this work.

For the next authorized comparison:

1. Keep product image, inspiration image, approved copy, image model, size and quality constant.
2. Change one meaningful direction at a time, such as reference composition handling or lighting specificity.
3. Save both final prompts, settings and all attempted outputs.
4. Review product identity, counts, packaging, exact copy, reference adaptation and overall composition separately.
5. Record owner preference and defects; treat a single pair as directional evidence. Further paid runs require an agreed call/spending bound.

The immediate priority is a better brief and coherent art direction, supported by actual output review.
