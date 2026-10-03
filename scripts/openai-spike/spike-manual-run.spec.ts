import { createHash } from 'node:crypto';

import { OpenAICallError } from '../../src/libs/openai/errors/openai-call.error';
import { buildSettingsSnapshot } from '../../src/libs/openai/openai-requests';
import { executeManualRun } from './spike-manual-run';
import {
  before,
  harness,
  imageResult,
  sample,
  seller,
  settings,
} from './spike-test-harness';
import type { ManualPrompt, ManualRunContext } from './spike.types';

// Deliberately includes the seller copy and odd whitespace: it must reach the API untouched.
const manualText =
  'Image 1 is the product; image 2 is the mirror concept.\n"Rose Eau de Parfum" 20% chegirma  \n';

const manualPrompt: ManualPrompt = {
  sourcePath: '/owner/prompts/playground-pink.txt',
  text: manualText,
  length: manualText.length,
  sha256: createHash('sha256').update(manualText, 'utf8').digest('hex'),
};

async function context(): Promise<ManualRunContext> {
  return {
    runId: 'm1',
    label: 'manual-pink',
    settings,
    sample: await sample(),
    manualPrompt,
  };
}

const neverPrepare = () =>
  Promise.reject(new Error('prompt preparation must not be called'));

describe('executeManualRun', () => {
  it('makes exactly one image call with the verbatim prompt and records everything', async () => {
    const image = await imageResult();
    const h = harness(neverPrepare, () => Promise.resolve(image));
    const ctx = await context();
    const record = await executeManualRun(ctx, h.deps);

    expect(h.prepare).not.toHaveBeenCalled();
    expect(h.generate).toHaveBeenCalledTimes(1);
    const params = h.generate.mock.calls[0][0];
    expect(params.finalPrompt).toBe(manualText);
    expect(params.productImage).toBe(ctx.sample.product.input);
    expect(params.inspirationImage).toBe(ctx.sample.inspiration.input);

    expect(h.files.get('manual-prompt.txt')).toBe(manualText);
    expect(h.files.get('final-prompt.txt')).toBe(manualText);
    expect(h.files.has('prepared-prompt.json')).toBe(false);
    expect(h.files.get('settings.json')).toEqual(
      buildSettingsSnapshot(settings),
    );
    expect(h.files.get('seller-input.json')).toEqual(seller);
    expect(h.files.has('product.png')).toBe(true);
    expect(h.files.has('inspiration.jpg')).toBe(true);
    expect(h.files.get('output.png')).toBe(image.image.bytes);

    expect(h.ledger.map((e) => `${e.event}:${e.call}`)).toEqual([
      'attempt:image',
      'outcome:image',
    ]);
    expect(h.ledger[0]).toMatchObject({
      event: 'attempt',
      runId: 'm1',
      mode: 'manual',
      model: 'gpt-image-2.5-sunburst',
    });
    expect(h.ledger[1]).toMatchObject({
      status: 'success',
      requestId: 'req_i',
      durationMs: 30_000,
      usage: null,
    });

    expect(record).toEqual({
      runId: 'm1',
      label: 'manual-pink',
      mode: 'manual',
      status: 'completed',
      startedAt: '2026-10-04T10:00:00.000Z',
      finishedAt: '2026-10-04T10:00:00.000Z',
      manualPrompt: {
        sourceFile: 'playground-pink.txt',
        files: ['manual-prompt.txt', 'final-prompt.txt'],
        length: manualText.length,
        sha256: manualPrompt.sha256,
        sentVerbatim: true,
        copySectionAppended: false,
      },
      promptCall: {
        status: 'not_applicable',
        model: null,
        requestId: null,
        durationMs: null,
        usage: null,
        error: null,
      },
      imageCall: {
        status: 'success',
        model: 'gpt-image-2.5-sunburst',
        requestId: 'req_i',
        durationMs: 30_000,
        usage: null,
        error: null,
      },
      output: {
        file: 'output.png',
        mimeType: 'image/png',
        width: 32,
        height: 40,
        aspectRatio: 0.8,
        requestedSize: '1024x1280',
        matchesRequestedSize: false,
        matchesRequestedFormat: true,
        hasAlpha: false,
        isOpaque: true,
        byteLength: image.image.bytes.length,
      },
    });
    expect(h.files.get('run.json')).toEqual(record);
  });

  it('writes both prompt files and the attempt line before the image call, the outcome after', async () => {
    const image = await imageResult();
    const h = harness(neverPrepare, () => Promise.resolve(image));
    await executeManualRun(await context(), h.deps);

    expect(before(h.events, 'write:manual-prompt.txt', 'call:image')).toBe(
      true,
    );
    expect(before(h.events, 'write:final-prompt.txt', 'call:image')).toBe(true);
    expect(before(h.events, 'ledger:attempt:image', 'call:image')).toBe(true);
    expect(before(h.events, 'call:image', 'ledger:outcome:image')).toBe(true);
    expect(before(h.events, 'ledger:outcome:image', 'write:run.json')).toBe(
      true,
    );
    expect(h.events.filter((e) => e.startsWith('call:'))).toEqual([
      'call:image',
    ]);
  });

  it('records an image failure once, without retrying or writing an output', async () => {
    const timeout = new OpenAICallError({
      stage: 'image',
      kind: 'timeout',
      message: 'Image generation failed: timeout.',
      outcomeUnknown: true,
      mayChargeAgain: true,
      requestId: 'req_t',
    });
    const h = harness(neverPrepare, () => Promise.reject(timeout));
    const record = await executeManualRun(await context(), h.deps);

    expect(h.prepare).not.toHaveBeenCalled();
    expect(h.generate).toHaveBeenCalledTimes(1);
    expect(h.files.get('final-prompt.txt')).toBe(manualText);
    expect(h.files.has('output.png')).toBe(false);
    expect(h.ledger.map((e) => `${e.event}:${e.call}`)).toEqual([
      'attempt:image',
      'outcome:image',
    ]);
    expect(h.ledger[1]).toMatchObject({
      status: 'failure',
      requestId: 'req_t',
      error: timeout.toSafeJSON(),
    });
    expect(record).toMatchObject({
      mode: 'manual',
      status: 'failed',
      promptCall: { status: 'not_applicable' },
      imageCall: {
        status: 'failure',
        requestId: 'req_t',
        error: { kind: 'timeout', outcomeUnknown: true, mayChargeAgain: true },
      },
      output: null,
    });
    expect(h.files.get('run.json')).toEqual(record);
  });

  it('records unexpected errors in the safe shape', async () => {
    const h = harness(neverPrepare, () =>
      Promise.reject(new Error('socket hang up sk-leak')),
    );
    const record = await executeManualRun(await context(), h.deps);
    expect(record.imageCall.error).toMatchObject({
      stage: 'image',
      kind: 'upstream',
      outcomeUnknown: true,
    });
    expect(JSON.stringify(record)).not.toContain('sk-leak');
    expect(JSON.stringify(h.ledger)).not.toContain('sk-leak');
  });
});
