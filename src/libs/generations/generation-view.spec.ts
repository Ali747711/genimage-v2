import type { OpenAISettingsSnapshot } from '../types/openai.types';
import {
  generationAssetIds,
  toGenerationView,
  type ViewAsset,
  type ViewGeneration,
} from './generation-view';

const asset = (id: string, role: ViewAsset['role']): ViewAsset => ({
  id,
  role,
  mimeType: 'image/png',
  width: 1024,
  height: 1280,
  byteSize: 10,
  galleryId: role === 'inspiration' ? 'oval-mirror' : null,
});

const generation: ViewGeneration = {
  id: 'aaaaaaaa-0000-4000-8000-000000000000',
  source: 'api',
  status: 'completed',
  productAssetId: 'p',
  inspirationAssetId: 'i',
  outputAssetId: 'o',
  sellerInput: {
    productName: 'Rose',
    creativeInstructions: 'x',
    posterLanguage: 'uz',
  },
  finalPrompt: 'final',
  conceptSummary: 'summary',
  warnings: null,
  settings: {
    imageModel: 'm',
    imageSize: '1024x1280',
    imageQuality: 'high',
    imageOutputFormat: 'png',
  } as OpenAISettingsSnapshot,
  error: null,
  createdAt: new Date('2026-10-04T10:00:00Z'),
  updatedAt: new Date('2026-10-04T10:01:00Z'),
  startedAt: new Date('2026-10-04T10:00:00Z'),
  completedAt: new Date('2026-10-04T10:01:00Z'),
  durationMs: 60_000,
};

const assets = new Map(
  [asset('p', 'product'), asset('i', 'inspiration'), asset('o', 'output')].map(
    (a) => [a.id, a],
  ),
);

describe('toGenerationView', () => {
  it('maps a completed record onto the frontend Generation fields', () => {
    const view = toGenerationView(generation, assets);
    expect(view).toMatchObject({
      id: generation.id,
      source: 'api',
      status: 'completed',
      startedAt: '2026-10-04T10:00:00.000Z',
      durationMs: 60_000,
      prompt: 'final',
      warnings: [],
      settings: {
        model: 'm',
        size: '1024x1280',
        quality: 'high',
        format: 'png',
      },
      output: {
        url: '/api/assets/o',
        downloadUrl: `/api/generations/${generation.id}/download`,
        fileName: 'genimage-20261004-100100-aaaaaaaa.png',
        width: 1024,
        height: 1280,
      },
      inputs: {
        inspiration: { galleryId: 'oval-mirror', url: '/api/assets/i' },
      },
    });
    expect(generationAssetIds(generation)).toEqual(['p', 'i', 'o']);
  });

  it('exposes no output unless completed, and fails loudly on a missing asset', () => {
    expect(
      toGenerationView({ ...generation, status: 'failed' }, assets).output,
    ).toBeNull();
    expect(generationAssetIds({ ...generation, outputAssetId: null })).toEqual([
      'p',
      'i',
    ]);
    expect(() => toGenerationView(generation, new Map())).toThrow(
      'missing asset',
    );
  });
});
