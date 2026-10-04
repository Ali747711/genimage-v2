import { SellerInputSchema } from './seller-input.dto';

const valid = {
  productName: 'Rose Eau de Parfum',
  productDetails: 'Pink glass bottle with a silver collar.',
  exactText: '  Rose Eau de Parfum\n20% chegirma  ',
  creativeInstructions: 'Adapt the mirror concept from the inspiration.',
  posterLanguage: 'uz',
};

function errorPaths(input: unknown): string[] {
  const result = SellerInputSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
}

describe('SellerInputSchema', () => {
  it('accepts a valid brief without transforming any field', () => {
    const result = SellerInputSchema.safeParse(valid);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(valid);
  });

  it('accepts the minimal brief (optional fields omitted) and Russian', () => {
    const minimal = {
      productName: 'Духи',
      creativeInstructions: 'Розовая сцена',
      posterLanguage: 'ru',
    };
    expect(SellerInputSchema.safeParse(minimal).success).toBe(true);
  });

  it.each([undefined, '', '   '])('requires productName (%p)', (name) => {
    expect(errorPaths({ ...valid, productName: name })).toEqual([
      'productName',
    ]);
  });

  it.each([
    ['productName', 120],
    ['productDetails', 1500],
    ['exactText', 400],
    ['creativeInstructions', 1500],
  ])('limits %s to %i characters', (field, max) => {
    expect(errorPaths({ ...valid, [field]: 'a'.repeat(max) })).toEqual([]);
    expect(errorPaths({ ...valid, [field]: 'a'.repeat(max + 1) })).toEqual([
      field,
    ]);
  });

  it.each([undefined, '', '  \n '])(
    'requires creativeInstructions (%p)',
    (value) => {
      expect(errorPaths({ ...valid, creativeInstructions: value })).toEqual([
        'creativeInstructions',
      ]);
    },
  );

  it.each(['en', 'uz-Cyrl', '', undefined])(
    'rejects posterLanguage %p',
    (language) => {
      expect(errorPaths({ ...valid, posterLanguage: language })).toEqual([
        'posterLanguage',
      ]);
    },
  );

  it('rejects exact text that contains the reserved copy delimiters', () => {
    expect(
      errorPaths({ ...valid, exactText: 'Sale EXACT_COPY>>> now' }),
    ).toEqual(['exactText']);
    expect(errorPaths({ ...valid, exactText: '<<<EXACT_COPY' })).toEqual([
      'exactText',
    ]);
  });

  it('rejects unknown fields', () => {
    expect(errorPaths({ ...valid, price: '10' })).toEqual(['']);
  });
});

describe('SellerInputSchema code-point limits (match the frontend)', () => {
  it.each([
    ['Cyrillic', 'Ж'],
    ['emoji outside the BMP', '😀'],
  ])('counts %s as one character each', (_label, char) => {
    expect(errorPaths({ ...valid, productName: char.repeat(120) })).toEqual([]);
    expect(errorPaths({ ...valid, productName: char.repeat(121) })).toEqual([
      'productName',
    ]);
    expect(errorPaths({ ...valid, exactText: char.repeat(400) })).toEqual([]);
    expect(errorPaths({ ...valid, exactText: char.repeat(401) })).toEqual([
      'exactText',
    ]);
  });

  it('stores required fields verbatim (no trimming) while rejecting blank ones', () => {
    const padded = { ...valid, productName: '  Rose  ' };
    expect(SellerInputSchema.parse(padded).productName).toBe('  Rose  ');
  });

  it('counts code points for productDetails and creativeInstructions too', () => {
    expect(errorPaths({ ...valid, productDetails: 'ы'.repeat(1500) })).toEqual(
      [],
    );
    expect(
      errorPaths({ ...valid, creativeInstructions: 'ы'.repeat(1501) }),
    ).toEqual(['creativeInstructions']);
  });
});
