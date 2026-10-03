import { parseSpikeArgs, SpikeUsageError } from './spike-args';

const base = ['--sample', 's.json', '--out', 'runs'];

describe('parseSpikeArgs', () => {
  it('defaults to a dry run', () => {
    expect(parseSpikeArgs(base)).toEqual({
      samplePath: 's.json',
      outDir: 'runs',
      label: 'run',
      live: false,
      maxRuns: null,
      envFile: '.env',
    });
  });

  it('accepts a live run with a cap and a label', () => {
    expect(
      parseSpikeArgs([
        ...base,
        '--live',
        '--max-runs',
        '3',
        '--label',
        'pink-1',
      ]),
    ).toMatchObject({ live: true, maxRuns: 3, label: 'pink-1' });
  });

  it.each([
    [['--out', 'runs'], '--sample'],
    [['--sample', 's.json'], '--out'],
    [[...base, '--live'], '--max-runs'],
    [[...base, '--live', '--max-runs', '0'], '--max-runs'],
    [[...base, '--live', '--max-runs', '2.5'], '--max-runs'],
    [[...base, '--live', '--max-runs', '51'], '--max-runs'],
    [[...base, '--max-runs', '2'], '--live'],
    [[...base, '--label', '../escape'], '--label'],
    [[...base, '--label', ''], '--label'],
    [[...base, '--unknown'], 'Unknown option'],
  ])('rejects %j', (argv, message) => {
    expect(() => parseSpikeArgs(argv)).toThrow(SpikeUsageError);
    expect(() => parseSpikeArgs(argv)).toThrow(message);
  });
});
