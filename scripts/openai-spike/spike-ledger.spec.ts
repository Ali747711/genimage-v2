import {
  checkRunCap,
  countPriorRuns,
  type LedgerEntry,
  parseLedger,
} from './spike-ledger';

const attempt = (runId: string, call: 'prompt' | 'image'): LedgerEntry => ({
  event: 'attempt',
  ts: '2026-10-04T10:00:00.000Z',
  runId,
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

  it('round-trips entries', () => {
    const entries = [attempt('r1', 'prompt'), outcome('r1')];
    expect(parseLedger(toText(entries))).toEqual(entries);
  });

  it('refuses a malformed line rather than undercounting', () => {
    expect(() => parseLedger('{"event":"attempt"}\n')).toThrow(/line 1/);
    expect(() =>
      parseLedger(`${toText([attempt('r1', 'prompt')])}garbage\n`),
    ).toThrow(/line 2/);
  });
});

describe('countPriorRuns', () => {
  it('counts distinct runs that dispatched a prompt call', () => {
    const entries = [
      attempt('r1', 'prompt'),
      outcome('r1'),
      attempt('r1', 'image'),
      attempt('r2', 'prompt'),
      attempt('r3', 'image'),
    ];
    expect(countPriorRuns(entries)).toBe(2);
  });
});

describe('checkRunCap', () => {
  it.each([
    [0, 1, true],
    [2, 3, true],
    [3, 3, false],
    [4, 3, false],
  ])('prior=%i max=%i → allowed=%s', (prior, max, allowed) => {
    const result = checkRunCap(prior, max);
    expect(result.allowed).toBe(allowed);
    expect(result.message).toContain(`${prior}`);
  });
});
