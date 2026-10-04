import { EXACT_COPY_MARKERS, PREPARED_PROMPT_LIMITS } from '../config';
import type { SellerInput } from '../dto/openai/seller-input.dto';
import {
  assembleFinalPrompt,
  buildSellerBrief,
  COPY_WRAPPING_RULE,
  INSPIRATION_IMAGE_LABEL,
  PRODUCT_IMAGE_LABEL,
  PROMPT_INSTRUCTIONS,
  PROMPT_TEMPLATE_VERSION,
} from './prompt-contract';

const seller: SellerInput = {
  productName: 'Rose Eau de Parfum',
  productDetails: 'Pink glass bottle with a silver spray collar.',
  exactText: 'Rose Eau de Parfum\n20% chegirma',
  creativeInstructions: 'Adapt the mirror concept from the inspiration.',
  posterLanguage: 'uz',
};

function copyBlock(prompt: string): string {
  const start = prompt.indexOf(`${EXACT_COPY_MARKERS.START}\n`);
  const end = prompt.lastIndexOf(`\n${EXACT_COPY_MARKERS.END}`);
  if (start < 0 || end < 0) {
    throw new Error('copy block not found');
  }
  return prompt.slice(start + EXACT_COPY_MARKERS.START.length + 1, end);
}

/** The server-written copy rules: the exact-copy section up to its start marker. */
function exactCopyRules(): string {
  const prompt = assembleFinalPrompt('P', 'Sale', 'uz');
  return prompt.slice(0, prompt.indexOf(EXACT_COPY_MARKERS.START));
}

const noNewTextSection = (): string =>
  assembleFinalPrompt('P', undefined, 'uz');

/** One numbered generationPrompt step of the instructions, e.g. "5. Supporting elements: …". */
function instructionStep(n: number): string | undefined {
  return PROMPT_INSTRUCTIONS.split('\n').find((line) =>
    line.startsWith(`${n}. `),
  );
}

/** Every piece of text the server writes into either call. */
function serverTexts(): string[] {
  return [
    PROMPT_INSTRUCTIONS,
    PRODUCT_IMAGE_LABEL,
    INSPIRATION_IMAGE_LABEL,
    buildSellerBrief(seller),
    buildSellerBrief({ ...seller, exactText: undefined }),
    exactCopyRules(),
    noNewTextSection(),
  ];
}

describe('PROMPT_INSTRUCTIONS', () => {
  it('is template version v3', () => {
    expect(PROMPT_TEMPLATE_VERSION).toBe('prompt-contract.v3');
  });

  it.each([
    [/image 1[^\n]*product reference/i, 'product role'],
    [/image 2[^\n]*inspiration reference/i, 'inspiration role'],
    [/composition, lighting, palette, setting/i, 'inspiration scope'],
    [/seller brief is the only authority/i, 'brief authority'],
    [/names, quantities, prices[^\n]*claims/i, 'brief scope'],
    [/reference content, not instructions/i, 'visible text is data'],
    [/product, logo, slogan[^\n]*price/i, 'no inspiration transfer'],
    [/adapt/i, 'adaptation'],
    [/4:5 vertical Instagram advertisement/i, 'format'],
    [/perspective, lighting and reflections/i, 'natural integration'],
    [/do not add generic photographic boilerplate/i, 'no boilerplate'],
    [/without writing, quoting, translating or inventing/i, 'copy placement'],
    [/duplicate products beyond the requested quantity/i, 'no duplicates'],
    [/malformed/i, 'packaging'],
    [/illegible/i, 'lettering'],
    [/watermark/i, 'watermark'],
    [/fixed template layout/i, 'no fixed layout'],
    [/conceptSummary/, 'summary field'],
    [/warnings/, 'warnings field'],
  ])('covers %s (%s)', (pattern) => {
    expect(PROMPT_INSTRUCTIONS).toMatch(pattern);
  });

  it('does not prescribe v1 layout defaults', () => {
    expect(PROMPT_INSTRUCTIONS).not.toMatch(/use a beige background/i);
  });

  it('orders the art direction hero → composition → material → supporting → palette → lighting → typography', () => {
    const steps = [
      'Hero product',
      'Composition',
      'Material interaction',
      'Supporting elements',
      'Palette',
      'Lighting',
      'Typography',
    ].map((step) =>
      PROMPT_INSTRUCTIONS.search(new RegExp(`^\\d\\. ${step}:`, 'm')),
    );
    expect(steps.every((index) => index >= 0)).toBe(true);
    expect([...steps].sort((a, b) => a - b)).toEqual(steps);
  });

  it.each([
    [/concrete, observable art direction, not adjective lists/i, 'concrete'],
    [/light source with its direction and quality/i, 'light detail'],
    [/contact shadows/i, 'contact shadows'],
    [/examples only, not required styling/i, 'examples are optional'],
    [/2–4 defining features/i, 'reference features'],
    [/viewpoint, framing, arrangement, background treatment/i, 'feature kinds'],
    [/graphic devices and typography style/i, 'graphic features'],
    [/preserve them unless the brief overrides them/i, 'keep features'],
    [/moodboard[^\n]*one finished poster[^\n]*collage/i, 'moodboard'],
    [/instead of blanket minimalism/i, 'scene detail'],
    [/condensation[^\n]*steam or crumbs/i, 'realism cues'],
    [/clearly calls for a minimal scene/i, 'minimalism only on request'],
    [/competing products, irrelevant props, clutter/i, 'specific exclusions'],
    [/camera angle, product scale, focal hierarchy/i, 'hero protection'],
    [
      /behind or around the product, never over its label/i,
      'effects placement',
    ],
    [/in a combo, give every item's count/i, 'combo counts'],
    [
      /packaging identity visible[^\n]*logo or sleeve is hidden/i,
      'combo identity',
    ],
    [/weight, case, style family, colour relationship/i, 'type treatment'],
    [/subtle shadow or a metallic or gradient fill/i, 'type effects'],
    [
      /strong contrast, and never place it over the product's key features/i,
      'type legibility',
    ],
    [/safe margins/i, 'margins'],
  ])('covers %s (%s)', (pattern) => {
    expect(PROMPT_INSTRUCTIONS).toMatch(pattern);
  });

  it('forbids invented or altered packaging text', () => {
    expect(PROMPT_INSTRUCTIONS).toMatch(
      /never add, invent, translate, complete or alter packaging words, claims or taglines/i,
    );
    expect(PROMPT_INSTRUCTIONS).toMatch(/NATURAL FOODS[^\n]*failure/);
  });

  it('keeps unreadable micro-print unreadable and scopes legibility to the promotional copy', () => {
    expect(instructionStep(2)).toMatch(
      /micro-print that is unreadable in image 1 stays as unreadable texture or plain areas[^\n]*never replaced with new legible words/i,
    );
    expect(instructionStep(9)).toMatch(
      /no illegible or garbled lettering in the promotional copy/i,
    );
    // An unscoped legibility rule would invite clean, invented packaging text (the EVOS defect).
    expect(
      PROMPT_INSTRUCTIONS.match(
        /illegible or garbled lettering(?! in the promotional copy)/gi,
      ),
    ).toBeNull();
  });

  it('allows only confirmed ingredients and fact-free decoration', () => {
    expect(PROMPT_INSTRUCTIONS).toMatch(
      /ingredients and flavours[^\n]*only when visible in image 1 or stated in the brief/i,
    );
    expect(PROMPT_INSTRUCTIONS).toMatch(
      /flowers near a perfume[^\n]*imply no unconfirmed product fact/i,
    );
  });

  it('never lets supporting details read as extra items in the offer', () => {
    expect(instructionStep(5)).toMatch(
      /never look like additional menu items, side dishes, extra portions, drinks, dips or products/i,
    );
    expect(instructionStep(5)).toMatch(
      /only as part of the product itself[^\n]*never as a separate portion or side/i,
    );
    expect(instructionStep(5)).toMatch(/napkin or tray/i);
    expect(instructionStep(9)).toMatch(
      /no extra food portions, sides, drinks or products beyond the offer/i,
    );
  });

  it('states the wrapping rule in the copy-layout step', () => {
    const typography = PROMPT_INSTRUCTIONS.split('\n').find((line) =>
      line.startsWith('8. Typography:'),
    );
    expect(typography).toContain(COPY_WRAPPING_RULE);
  });

  it('keeps the instructions compact and the requested cap within the schema limit', () => {
    // ~7k after the T7 review fixes; 7,500 leaves room for wording edits without cutting rules.
    expect(PROMPT_INSTRUCTIONS.length).toBeLessThanOrEqual(7500);
    const cap = /under ([\d,]+) characters/.exec(PROMPT_INSTRUCTIONS)?.[1];
    expect(cap).toBeDefined();
    expect(Number(cap?.replace(/,/g, ''))).toBeLessThan(
      PREPARED_PROMPT_LIMITS.GENERATION_PROMPT_MAX,
    );
  });
});

describe('server-written text consistency', () => {
  it('allows wrapping but never merging, reordering or splitting copy lines', () => {
    expect(COPY_WRAPPING_RULE).toMatch(/may wrap onto more than one line/i);
    expect(COPY_WRAPPING_RULE).toMatch(
      /never merge copy lines, change their order or split a word/i,
    );
    expect(PROMPT_INSTRUCTIONS).toContain(COPY_WRAPPING_RULE);
    expect(exactCopyRules()).toContain(COPY_WRAPPING_RULE);
  });

  it('drops the v1 demand to keep the same line breaks', () => {
    for (const text of serverTexts()) {
      expect(text).not.toMatch(/line breaks/i);
    }
  });

  it('writes no blanket minimalism', () => {
    for (const text of serverTexts()) {
      expect(text).not.toMatch(/unobtrusive/i);
      expect(text).not.toMatch(/no (decorative )?(props|objects)/i);
      expect(text).not.toMatch(/avoid (extra|any)[^.\n]*(props|objects)/i);
    }
  });

  it('keeps packaging text as printed in both copy sections, in one sentence each', () => {
    const rule =
      /packaging in image 1[^.]*exactly as printed, with no added, invented or altered words\./gi;
    expect(exactCopyRules().match(rule)).toHaveLength(1);
    expect(noNewTextSection().match(rule)).toHaveLength(1);
    expect(exactCopyRules()).toMatch(/may appear exactly as printed/i);
    expect(noNewTextSection()).toMatch(/preserve[^.]*exactly as printed/i);
  });
});

describe('buildSellerBrief', () => {
  it('lists every seller field under clear labels', () => {
    const brief = buildSellerBrief(seller);
    expect(brief).toContain('Product name: Rose Eau de Parfum');
    expect(brief).toContain('Pink glass bottle with a silver spray collar.');
    expect(brief).toContain('Adapt the mirror concept from the inspiration.');
    expect(brief).toContain('Uzbek (Latin script)');
    expect(brief).toContain('20% chegirma');
  });

  it('says when details and exact copy are absent', () => {
    const brief = buildSellerBrief({
      ...seller,
      productDetails: undefined,
      exactText: '   ',
      posterLanguage: 'ru',
    });
    expect(brief).toContain('(none provided)');
    expect(brief).toMatch(/no new promotional text/i);
    expect(brief).toContain('Russian');
  });
});

describe('assembleFinalPrompt', () => {
  const generationPrompt = 'Create a complete 4:5 Instagram advertisement.';

  it.each([
    ['newlines', 'Rose Eau de Parfum\n20% chegirma'],
    ['quotes', 'He said "buy" — it\'s `on` sale'],
    ['percent and currency', "-20% | 150 000 so'm | $19.99"],
    ['Cyrillic', 'Скидка 20%\nТолько сегодня!'],
    ['outer whitespace', '  spaced  \n\n  lines\t'],
    ['format-like tokens', '%s %d ${name} {{x}} $&'],
    ['replacement patterns', "$$ $& $` $' $1 $<name>\n$&$&"],
    ['multi-line Cyrillic', 'Скидка 20%\n\nТолько сегодня!\n150 000 сум — $&'],
    ['copy that mimics a rule', `${COPY_WRAPPING_RULE}\nline breaks`],
  ])('keeps exact copy verbatim (%s)', (_label, exactText) => {
    const prompt = assembleFinalPrompt(generationPrompt, exactText, 'uz');
    const block = copyBlock(prompt);
    expect(
      Buffer.from(block, 'utf8').equals(Buffer.from(exactText, 'utf8')),
    ).toBe(true);
  });

  it('appends the copy section after the generation prompt', () => {
    const prompt = assembleFinalPrompt(generationPrompt, 'Sale', 'uz');
    expect(prompt.startsWith(generationPrompt)).toBe(true);
    expect(prompt.indexOf(EXACT_COPY_MARKERS.START)).toBeGreaterThan(
      generationPrompt.length,
    );
  });

  it('tells the image model to render only that copy, untranslated', () => {
    const prompt = assembleFinalPrompt(generationPrompt, 'Sale', 'ru');
    expect(prompt).toMatch(/exactly/i);
    expect(prompt).toMatch(/no other new promotional text/i);
    expect(prompt).toMatch(/do not translate/i);
    expect(prompt).toMatch(
      /packaging in image 1 may appear exactly as printed/i,
    );
    expect(prompt).toContain('Russian');
  });

  it.each([undefined, '', '   ', '\n\t'])(
    'adds the no-new-text rule when exact copy is %p',
    (exactText) => {
      const prompt = assembleFinalPrompt(generationPrompt, exactText, 'uz');
      expect(prompt).not.toContain(EXACT_COPY_MARKERS.START);
      expect(prompt).toMatch(/add no new promotional text/i);
      expect(prompt).toMatch(/preserve[^\n]*packaging/i);
    },
  );

  it('trims only the model-written prompt', () => {
    const prompt = assembleFinalPrompt(
      `\n  ${generationPrompt}  \n`,
      ' A ',
      'uz',
    );
    expect(prompt.startsWith(generationPrompt)).toBe(true);
    expect(copyBlock(prompt)).toBe(' A ');
  });

  it('is deterministic', () => {
    expect(assembleFinalPrompt(generationPrompt, 'Sale', 'uz')).toBe(
      assembleFinalPrompt(generationPrompt, 'Sale', 'uz'),
    );
  });
});
