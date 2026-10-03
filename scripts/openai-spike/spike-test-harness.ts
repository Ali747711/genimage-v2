import { inspectInputImage } from '../../src/libs/image/image-inspection';
import { loadOpenAIConfig } from '../../src/libs/openai/openai-config';
import type {
  GenerateImageParams,
  GenerateImageResult,
  OpenAISettings,
  PreparePromptResult,
} from '../../src/libs/types/openai.types';
import { makeInputImages, makePng } from '../../test/helpers/test-images';
import type { LedgerEntry } from './spike-ledger';
import type { LiveRunDeps, LoadedSample, RunFolderWriter } from './spike.types';

/** Test-only fakes for the live-run specs: an in-memory run folder, ledger and service. */

export const settings = loadOpenAIConfig({
  OPENAI_API_KEY: 'sk-test',
  OPENAI_PROMPT_MODEL: 'gpt-6-luna',
  OPENAI_IMAGE_MODEL: 'gpt-image-2.5-sunburst',
}).settings as OpenAISettings;

export const seller = {
  productName: 'Rose Eau de Parfum',
  exactText: 'Rose Eau de Parfum\n20% chegirma',
  creativeInstructions: 'Mirror concept',
  posterLanguage: 'uz' as const,
};

export async function sample(): Promise<LoadedSample> {
  const { product, inspiration } = await makeInputImages();
  return {
    samplePath: '/tmp/sample.json',
    seller,
    product: {
      path: '/tmp/p.png',
      input: product,
      inspection: await inspectInputImage(product.bytes),
    },
    inspiration: {
      path: '/tmp/i.jpg',
      input: inspiration,
      inspection: await inspectInputImage(inspiration.bytes),
    },
  };
}

export async function imageResult(): Promise<GenerateImageResult> {
  const bytes = await makePng({ width: 32, height: 40 });
  return {
    image: {
      bytes,
      format: 'png',
      mimeType: 'image/png',
      width: 32,
      height: 40,
      hasAlpha: false,
      isOpaque: true,
    },
    model: 'gpt-image-2.5-sunburst',
    requestedSize: '1024x1280',
    requestedFormat: 'png',
    quality: 'high',
    aspectRatio: 0.8,
    matchesRequestedSize: false,
    matchesRequestedFormat: true,
    requestId: 'req_i',
    usage: null,
    durationMs: 30_000,
  };
}

function recordingFolder(events: string[], files: Map<string, unknown>) {
  const record = (name: string, value: unknown): Promise<void> => {
    events.push(`write:${name}`);
    files.set(name, value);
    return Promise.resolve();
  };
  const folder: RunFolderWriter = {
    dir: '/tmp/runs/r1',
    writeJson: record,
    writeText: record,
    writeBytes: record,
  };
  return folder;
}

/** Records every write, ledger line and provider call, in order, in `events`. */
export function harness(
  preparePrompt: () => Promise<PreparePromptResult>,
  generateImage: (params: GenerateImageParams) => Promise<GenerateImageResult>,
) {
  const events: string[] = [];
  const files = new Map<string, unknown>();
  const ledger: LedgerEntry[] = [];
  const prepare = jest.fn(() => {
    events.push('call:prompt');
    return preparePrompt();
  });
  const generate = jest.fn((params: GenerateImageParams) => {
    events.push('call:image');
    return generateImage(params);
  });
  const deps: LiveRunDeps = {
    service: { preparePrompt: prepare, generateImage: generate },
    appendLedger: (entry) => {
      events.push(`ledger:${entry.event}:${entry.call}`);
      ledger.push(entry);
      return Promise.resolve();
    },
    folder: recordingFolder(events, files),
    now: () => new Date('2026-10-04T10:00:00.000Z'),
  };
  return { deps, events, files, ledger, prepare, generate };
}

export const before = (events: string[], a: string, b: string): boolean =>
  events.indexOf(a) >= 0 && events.indexOf(a) < events.indexOf(b);
