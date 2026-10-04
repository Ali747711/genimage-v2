import { OpenAICallError } from '../../src/libs/openai/errors/openai-call.error';
import { buildSettingsSnapshot } from '../../src/libs/openai/openai-requests';
import {
  assembleFinalPrompt,
  PROMPT_TEMPLATE_VERSION,
} from '../../src/libs/openai/prompt-contract';
import type { PreparePromptResult } from '../../src/libs/types/openai.types';
import { executeLiveRun } from './spike-live-run';
import {
  before,
  harness,
  imageResult,
  sample,
  seller,
  settings,
} from './spike-test-harness';

const promptResult: PreparePromptResult = {
  prepared: {
    generationPrompt: 'Create a complete 4:5 ad.',
    conceptSummary: 'Mirror',
    warnings: ['check copy'],
  },
  model: 'gpt-6-luna',
  templateVersion: PROMPT_TEMPLATE_VERSION,
  requestId: 'req_p',
  responseId: 'resp_p',
  usage: null,
  durationMs: 1200,
};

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
    expect(h.ledger.filter((e) => e.event === 'attempt')).toEqual([
      expect.objectContaining({ mode: 'auto', call: 'prompt' }),
      expect.objectContaining({ mode: 'auto', call: 'image' }),
    ]);
    expect(record).toMatchObject({
      mode: 'auto',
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
