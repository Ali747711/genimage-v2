import type { CreateGenerationInput } from '../dto/generations/create-generation.dto';
import { fingerprintGenerationInput } from './input-fingerprint';

const INSPIRATION_ID = '2a2b3c4d-0000-4000-8000-000000000000';

const INPUT: CreateGenerationInput = {
  productAssetId: '1a2b3c4d-0000-4000-8000-000000000000',
  inspiration: { assetId: INSPIRATION_ID },
  seller: {
    productName: 'Rose',
    creativeInstructions: 'Pink scene',
    posterLanguage: 'uz',
  },
};

describe('fingerprintGenerationInput', () => {
  it('is stable across key order, UUID case and absent-vs-empty optional fields', () => {
    const reordered: CreateGenerationInput = {
      seller: {
        posterLanguage: 'uz',
        creativeInstructions: 'Pink scene',
        productName: 'Rose',
        exactText: '',
        productDetails: '',
      },
      inspiration: { assetId: INSPIRATION_ID.toUpperCase() },
      productAssetId: INPUT.productAssetId.toUpperCase(),
    };
    expect(fingerprintGenerationInput(reordered)).toBe(
      fingerprintGenerationInput(INPUT),
    );
  });

  it.each([
    { seller: { ...INPUT.seller, productName: 'Rose ' } },
    { seller: { ...INPUT.seller, exactText: 'Sale' } },
    { seller: { ...INPUT.seller, posterLanguage: 'ru' as const } },
    { inspiration: { galleryId: 'oval-mirror' } },
    { productAssetId: '3a2b3c4d-0000-4000-8000-000000000000' },
  ])('changes when meaning changes (%#)', (change) => {
    expect(fingerprintGenerationInput({ ...INPUT, ...change })).not.toBe(
      fingerprintGenerationInput(INPUT),
    );
  });

  it('does not confuse fields whose text could be concatenated', () => {
    const a = {
      ...INPUT,
      seller: { ...INPUT.seller, productName: 'ab', productDetails: 'c' },
    };
    const b = {
      ...INPUT,
      seller: { ...INPUT.seller, productName: 'a', productDetails: 'bc' },
    };
    expect(fingerprintGenerationInput(a)).not.toBe(
      fingerprintGenerationInput(b),
    );
  });
});
