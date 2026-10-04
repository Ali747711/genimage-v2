import {
  checkCallCaps,
  countPriorCalls,
  type LedgerEntry,
  parseLedger,
  PLANNED_CALLS,
} from './spike-ledger';
import type { SpikeMode } from './spike.types';

type AttemptEntry = Extract<LedgerEntry, { event: 'attempt' }>;

const attempt = (
  runId: string,
  call: 'prompt' | 'image',
  mode: SpikeMode = 'auto',
): AttemptEntry => ({
  event: 'attempt',
  ts: '2026-10-04T10:00:00.000Z',
  runId,
  mode,
  call,
  model: 'm',
});

const outcome = (runId: string): LedgerEntry => ({
  event: 'outcome',
  ts: '2026-10-04T10:00:05.000Z',
  runId,
  call: 'prompt',
  status: 'success',
  requestId: 'req_1',
  durationMs: 5000,
  usage: { total_tokens: 10 },
  error: null,
});

const toText = (entries: LedgerEntry[]): string =>
  entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n';

describe('parseLedger', () => {
  it('parses an empty ledger', () => {
    expect(parseLedger('')).toEqual([]);
    expect(parseLedger('\n\n')).toEqual([]);
  });

  it('round-trips entries of both modes', () => {
    const entries = [
      attempt('r1', 'prompt'),
      outcome('r1'),
      attempt('r2', 'image', 'manual'),
    ];
    expect(parseLedger(toText(entries))).toEqual(entries);
  });

  it('refuses a malformed line rather than undercounting', () => {
    expect(() => parseLedger('{"event":"attempt"}\n')).toThrow(/line 1/);
    expect(() =>
      parseLedger(`${toText([attempt('r1', 'prompt')])}garbage\n`),
    ).toThrow(/line 2/);
  });

  it('refuses an attempt line without a valid mode', () => {
    const { mode, ...withoutMode } = attempt('r1', 'image', 'manual');
    expect(mode).toBe('manual');
    expect(() => parseLedger(`${JSON.stringify(withoutMode)}\n`)).toThrow(
      /line 1/,
    );
    expect(() =>
      parseLedger(
        `${JSON.stringify({ ...withoutMode, mode: 'playground' })}\n`,
      ),
    ).toThrow(/line 1/);
  });
});

describe('countPriorCalls', () => {
  it('counts attempt lines per call across all runs and modes', () => {
    const entries = [
      attempt('r1', 'prompt'),
      outcome('r1'),
      attempt('r1', 'image'),
      attempt('r2', 'prompt'),
      attempt('r3', 'image', 'manual'),
      attempt('r4', 'image', 'manual'),
    ];
    expect(countPriorCalls(entries)).toEqual({ prompt: 2, image: 3 });
  });

  it('counts nothing for an empty ledger', () => {
    expect(countPriorCalls([])).toEqual({ prompt: 0, image: 0 });
  });
});

describe('checkCallCaps', () => {
  const caps = { prompt: 3, image: 4 };

  it('plans 1+1 calls for auto and 0+1 for manual', () => {
    expect(PLANNED_CALLS).toEqual({
      auto: { prompt: 1, image: 1 },
      manual: { prompt: 0, image: 1 },
    });
  });

  it.each<[SpikeMode, number, number, boolean]>([
    ['auto', 0, 0, true],
    ['auto', 2, 3, true],
    ['auto', 3, 0, false],
    ['auto', 0, 4, false],
    ['auto', 3, 4, false],
    ['manual', 0, 3, true],
    ['manual', 3, 3, true],
    ['manual', 9, 0, true],
    ['manual', 0, 4, false],
    ['manual', 0, 5, false],
  ])('%s prompt=%i image=%i → allowed=%s', (mode, prompt, image, allowed) => {
    const result = checkCallCaps({ prompt, image }, caps, mode);
    expect(result.allowed).toBe(allowed);
    expect(result.message).toContain(`prompt attempts ${prompt} (cap 3)`);
    expect(result.message).toContain(`image attempts ${image} (cap 4)`);
    expect(result.message).toContain(mode);
    expect(result.message).toMatch(allowed ? /Starting/ : /Refusing to start/);
  });

  it('refuses auto mode when the prompt cap is 0', () => {
    expect(
      checkCallCaps({ prompt: 0, image: 0 }, { prompt: 0, image: 1 }, 'auto')
        .allowed,
    ).toBe(false);
    expect(
      checkCallCaps({ prompt: 0, image: 0 }, { prompt: 0, image: 1 }, 'manual')
        .allowed,
    ).toBe(true);
  });
});
