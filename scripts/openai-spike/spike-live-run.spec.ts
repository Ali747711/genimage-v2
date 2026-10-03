import { inspectInputImage } from '../../src/libs/image/image-inspection';
import { OpenAICallError } from '../../src/libs/openai/errors/openai-call.error';
import { loadOpenAIConfig } from '../../src/libs/openai/openai-config';
import { buildSettingsSnapshot } from '../../src/libs/openai/openai-requests';
import { assembleFinalPrompt } from '../../src/libs/openai/prompt-contract';
import type {
  GenerateImageParams,
  GenerateImageResult,
  OpenAISettings,
  PreparePromptResult,
} from '../../src/libs/types/openai.types';
import { makeInputImages, makePng } from '../../test/helpers/test-images';
import type { LedgerEntry } from './spike-ledger';
import { executeLiveRun, type LiveRunDeps } from './spike-live-run';
import type { LoadedSample, RunFolderWriter } from './spike.types';

const settings = loadOpenAIConfig({
  OPENAI_API_KEY: 'sk-test',
  OPENAI_PROMPT_MODEL: 'gpt-6-luna',
  OPENAI_IMAGE_MODEL: 'gpt-image-2.5-sunburst',
}).settings as OpenAISettings;

const seller = {
  productName: 'Rose Eau de Parfum',
  exactText: 'Rose Eau de Parfum\n20% chegirma',
  creativeInstructions: 'Mirror concept',
  posterLanguage: 'uz' as const,
};

const promptResult: PreparePromptResult = {
  prepared: {
    generationPrompt: 'Create a complete 4:5 ad.',
    conceptSummary: 'Mirror',
    warnings: ['check copy'],
  },
  model: 'gpt-6-luna',
  templateVersion: 'prompt-contract.v1',
  requestId: 'req_p',
  responseId: 'resp_p',
  usage: null,
  durationMs: 1200,
};

async function sample(): Promise<LoadedSample> {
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

async function imageResult(): Promise<GenerateImageResult> {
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

function harness(
  preparePrompt: () => Promise<PreparePromptResult>,
  generateImage: (params: GenerateImageParams) => Promise<GenerateImageResult>,
) {
  const events: string[] = [];
  const files = new Map<string, unknown>();
  const ledger: LedgerEntry[] = [];
  const folder: RunFolderWriter = {
    dir: '/tmp/runs/r1',
    writeJson: (name, value) => {
      events.push(`write:${name}`);
      files.set(name, value);
      return Promise.resolve();
    },
    writeText: (name, text) => {
      events.push(`write:${name}`);
      files.set(name, text);
      return Promise.resolve();
    },
    writeBytes: (name, bytes) => {
      events.push(`write:${name}`);
      files.set(name, bytes);
      return Promise.resolve();
    },
  };
  const generate = jest.fn((params: GenerateImageParams) => {
    events.push('call:image');
    return generateImage(params);
  });
  const deps: LiveRunDeps = {
    service: {
      preparePrompt: () => {
        events.push('call:prompt');
        return preparePrompt();
      },
      generateImage: generate,
    },
    appendLedger: (entry) => {
      events.push(`ledger:${entry.event}:${entry.call}`);
      ledger.push(entry);
      return Promise.resolve();
    },
    folder,
    now: () => new Date('2026-10-04T10:00:00.000Z'),
  };
  return { deps, events, files, ledger, generate };
}

const before = (events: string[], a: string, b: string): boolean =>
  events.indexOf(a) >= 0 && events.indexOf(a) < events.indexOf(b);

describe('executeLiveRun', () => {
  it('logs each attempt before its call and saves the final prompt before the image call', async () => {
    const image = await imageResult();
    const h = harness(
      () => Promise.resolve(promptResult),
      () => Promise.resolve(image),
    );
    const record = await executeLiveRun(
      { runId: 'r1', label: 'pink', settings, sample: await sample() },
      h.deps,
    );

    expect(before(h.events, 'ledger:attempt:prompt', 'call:prompt')).toBe(true);
    expect(before(h.events, 'call:prompt', 'ledger:outcome:prompt')).toBe(true);
    expect(
      before(h.events, 'write:final-prompt.txt', 'ledger:attempt:image'),
    ).toBe(true);
    expect(before(h.events, 'ledger:attempt:image', 'call:image')).toBe(true);
    expect(before(h.events, 'call:image', 'ledger:outcome:image')).toBe(true);
    expect(h.events.filter((e) => e.startsWith('call:'))).toEqual([
      'call:prompt',
      'call:image',
    ]);

    const finalPrompt = assembleFinalPrompt(
      promptResult.prepared.generationPrompt,
      seller.exactText,
      'uz',
    );
    expect(h.files.get('final-prompt.txt')).toBe(finalPrompt);
    expect(h.generate.mock.calls[0][0].finalPrompt).toBe(finalPrompt);
    expect(h.files.get('settings.json')).toEqual(
      buildSettingsSnapshot(settings),
    );
    expect(h.files.get('seller-input.json')).toEqual(seller);
    expect(h.files.has('product.png')).toBe(true);
    expect(h.files.has('inspiration.jpg')).toBe(true);
    expect(h.files.get('output.png')).toBe(image.image.bytes);
    expect(record).toMatchObject({
      status: 'completed',
      promptCall: { status: 'success', requestId: 'req_p', durationMs: 1200 },
      imageCall: { status: 'success', requestId: 'req_i', durationMs: 30_000 },
      output: {
        file: 'output.png',
        mimeType: 'image/png',
        width: 32,
        height: 40,
        aspectRatio: 0.8,
        matchesRequestedSize: false,
      },
      warnings: ['check copy'],
    });
    expect(h.files.get('run.json')).toEqual(record);
  });

  it('skips the image call when the prompt call fails', async () => {
    const refused = new OpenAICallError({
      stage: 'prompt',
      kind: 'refused',
      message: 'Prompt preparation failed: refused.',
      outcomeUnknown: false,
      mayChargeAgain: true,
      requestId: 'req_p',
    });
    const h = harness(
      () => Promise.reject(refused),
      () => Promise.reject(new Error('must not be called')),
    );
    const record = await executeLiveRun(
      { runId: 'r1', label: 'pink', settings, sample: await sample() },
      h.deps,
    );
    expect(h.generate).not.toHaveBeenCalled();
    expect(h.files.has('final-prompt.txt')).toBe(false);
    expect(h.ledger.map((e) => `${e.event}:${e.call}`)).toEqual([
      'attempt:prompt',
      'outcome:prompt',
    ]);
    expect(h.ledger[1]).toMatchObject({
      status: 'failure',
      requestId: 'req_p',
      error: refused.toSafeJSON(),
    });
    expect(record).toMatchObject({
      status: 'failed',
      promptCall: { status: 'failure', error: { kind: 'refused' } },
      imageCall: { status: 'skipped' },
      output: null,
    });
  });

  it('records an image failure after persisting the prompt', async () => {
    const timeout = new OpenAICallError({
      stage: 'image',
      kind: 'timeout',
      message: 'Image generation failed: timeout.',
      outcomeUnknown: true,
      mayChargeAgain: true,
    });
    const h = harness(
      () => Promise.resolve(promptResult),
      () => Promise.reject(timeout),
    );
    const record = await executeLiveRun(
      { runId: 'r1', label: 'pink', settings, sample: await sample() },
      h.deps,
    );
    expect(h.files.has('final-prompt.txt')).toBe(true);
    expect(h.files.has('output.png')).toBe(false);
    expect(record).toMatchObject({
      status: 'failed',
      promptCall: { status: 'success' },
      imageCall: {
        status: 'failure',
        error: { kind: 'timeout', outcomeUnknown: true },
      },
    });
  });

  it('records unexpected errors in the safe shape', async () => {
    const h = harness(
      () => Promise.reject(new Error('socket hang up sk-leak')),
      () => Promise.reject(new Error('unused')),
    );
    const record = await executeLiveRun(
      { runId: 'r1', label: 'pink', settings, sample: await sample() },
      h.deps,
    );
    expect(record.promptCall.error).toMatchObject({
      kind: 'upstream',
      outcomeUnknown: true,
    });
    expect(JSON.stringify(record)).not.toContain('sk-leak');
  });
});
