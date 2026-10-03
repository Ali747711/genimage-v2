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
