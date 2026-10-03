import { EXACT_COPY_MARKERS } from '../config';
import type { SellerInput } from '../dto/openai/seller-input.dto';
import {
  assembleFinalPrompt,
  buildSellerBrief,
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

describe('PROMPT_INSTRUCTIONS', () => {
  it('has a template version', () => {
    expect(PROMPT_TEMPLATE_VERSION).toMatch(/^prompt-contract\.v\d+$/);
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
    expect(prompt).toMatch(/packaging[^\n]*may remain/i);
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
