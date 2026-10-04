import { PROMPT_TEMPLATE_VERSION } from '../../src/libs/openai/prompt-contract';
import { renderRunSummary } from './spike-summary';
import type {
  AutoRunRecord,
  CallRecord,
  ManualRunRecord,
  OutputRecord,
} from './spike.types';

const success = (model: string, requestId: string): CallRecord => ({
  status: 'success',
  model,
  requestId,
  durationMs: 1500,
  usage: null,
  error: null,
});

const output: OutputRecord = {
  file: 'output.png',
  mimeType: 'image/png',
  width: 1024,
  height: 1280,
  aspectRatio: 0.8,
  requestedSize: '1024x1280',
  matchesRequestedSize: true,
  matchesRequestedFormat: true,
  hasAlpha: false,
  isOpaque: true,
  byteLength: 100,
};

const auto: AutoRunRecord = {
  runId: 'r1',
  label: 'pink',
  mode: 'auto',
  status: 'completed',
  startedAt: '2026-10-04T10:00:00.000Z',
  finishedAt: '2026-10-04T10:01:00.000Z',
  templateVersion: PROMPT_TEMPLATE_VERSION,
  promptCall: success('gpt-6-luna', 'req_p'),
  imageCall: success('gpt-image-2.5-sunburst', 'req_i'),
  conceptSummary: 'Mirror',
  warnings: [],
  output,
};

const manual: ManualRunRecord = {
  runId: 'm1',
  label: 'manual',
  mode: 'manual',
  status: 'completed',
  startedAt: '2026-10-04T10:00:00.000Z',
  finishedAt: '2026-10-04T10:01:00.000Z',
  manualPrompt: {
    sourceFile: 'owner.txt',
    files: ['manual-prompt.txt', 'final-prompt.txt'],
    length: 42,
    sha256: 'abc123',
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
  imageCall: success('gpt-image-2.5-sunburst', 'req_i'),
  output,
};

describe('renderRunSummary', () => {
  it('summarizes an auto run as before, with its mode', () => {
    const text = renderRunSummary(auto, '/runs/r1');
    expect(text).toContain('Run r1 (auto): completed');
    expect(text).toContain('prompt call: success requestId=req_p 1500 ms');
    expect(text).toContain('image call:  success requestId=req_i 1500 ms');
    expect(text).toContain('1024x1280 ratio=0.8 matchesRequestedSize=true');
    expect(text).toContain('usage=unknown');
    expect(text).not.toContain('manual prompt');
    expect(text).toContain('folder: /runs/r1');
  });

  it('marks the prompt call not applicable and shows the manual prompt facts', () => {
    const text = renderRunSummary(manual, '/runs/m1');
    expect(text).toContain('Run m1 (manual): completed');
    expect(text).toContain(
      'prompt call: not applicable (manual prompt; no prompt-preparation call)',
    );
    expect(text).toContain('image call:  success requestId=req_i 1500 ms');
    expect(text).toContain(
      'manual prompt: owner.txt length=42 sha256=abc123 sent verbatim, no copy section appended',
    );
  });

  it('shows the safe error of a failed manual run', () => {
    const failed: ManualRunRecord = {
      ...manual,
      status: 'failed',
      imageCall: {
        status: 'failure',
        model: 'gpt-image-2.5-sunburst',
        requestId: null,
        durationMs: 300_000,
        usage: null,
        error: {
          stage: 'image',
          kind: 'timeout',
          message: 'Image generation failed: timeout.',
          outcomeUnknown: true,
          mayChargeAgain: true,
          requestId: null,
          httpStatus: null,
          upstreamCode: null,
          upstreamParam: null,
        },
      },
      output: null,
    };
    const text = renderRunSummary(failed, '/runs/m1');
    expect(text).toContain('Run m1 (manual): failed');
    expect(text).toContain('"kind":"timeout"');
    expect(text).toContain('"outcomeUnknown":true');
  });
});
