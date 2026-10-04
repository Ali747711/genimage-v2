import { parseSpikeArgs, SpikeUsageError } from './spike-args';

const base = ['--sample', 's.json', '--out', 'runs'];
const caps = ['--max-prompt-calls', '3', '--max-image-calls', '4'];

describe('parseSpikeArgs', () => {
  it('defaults to an auto-mode dry run', () => {
    expect(parseSpikeArgs(base)).toEqual({
      samplePath: 's.json',
      outDir: 'runs',
      label: 'run',
      live: false,
      caps: null,
      envFile: '.env',
      manualPromptPath: null,
    });
  });

  it('accepts a live run with both caps and a label', () => {
    expect(
      parseSpikeArgs([...base, '--live', ...caps, '--label', 'pink-1']),
    ).toMatchObject({
      live: true,
      caps: { prompt: 3, image: 4 },
      label: 'pink-1',
      manualPromptPath: null,
    });
  });

  it('accepts a manual prompt in a dry run and in a live run', () => {
    expect(
      parseSpikeArgs([...base, '--manual-prompt', 'owner.txt']),
    ).toMatchObject({ live: false, caps: null, manualPromptPath: 'owner.txt' });
    expect(
      parseSpikeArgs([
        ...base,
        '--manual-prompt',
        'owner.txt',
        '--live',
        ...caps,
      ]),
    ).toMatchObject({
      live: true,
      caps: { prompt: 3, image: 4 },
      manualPromptPath: 'owner.txt',
    });
  });

  it('accepts the boundary caps: 0 prompt calls, 1 and 50 image calls', () => {
    const argv = (prompt: string, image: string) => [
      ...base,
      '--live',
      '--max-prompt-calls',
      prompt,
      '--max-image-calls',
      image,
    ];
    expect(parseSpikeArgs(argv('0', '1')).caps).toEqual({
      prompt: 0,
      image: 1,
    });
    expect(parseSpikeArgs(argv('50', '50')).caps).toEqual({
      prompt: 50,
      image: 50,
    });
  });

  it.each([
    [['--out', 'runs'], '--sample'],
    [['--sample', 's.json'], '--out'],
    [[...base, '--live'], '--max-prompt-calls'],
    [[...base, '--live', '--max-prompt-calls', '1'], '--max-image-calls'],
    [[...base, '--live', '--max-image-calls', '1'], '--max-prompt-calls'],
    [
      [...base, '--live', '--max-prompt-calls=-1', '--max-image-calls', '1'],
      '--max-prompt-calls must be an integer from 0 to 50',
    ],
    [
      [...base, '--live', '--max-prompt-calls', '-1', '--max-image-calls', '1'],
      '--max-prompt-calls',
    ],
    [
      [
        ...base,
        '--live',
        '--max-prompt-calls',
        '2.5',
        '--max-image-calls',
        '1',
      ],
      '--max-prompt-calls',
    ],
    [
      [...base, '--live', '--max-prompt-calls', '51', '--max-image-calls', '1'],
      '--max-prompt-calls',
    ],
    [
      [...base, '--live', '--max-prompt-calls', '', '--max-image-calls', '1'],
      '--max-prompt-calls',
    ],
    [
      [...base, '--live', '--max-prompt-calls', '1', '--max-image-calls', '0'],
      '--max-image-calls must be an integer from 1 to 50',
    ],
    [
      [...base, '--live', '--max-prompt-calls', '1', '--max-image-calls', '51'],
      '--max-image-calls',
    ],
    [
      [...base, '--live', '--max-prompt-calls', '1', '--max-image-calls', 'x'],
      '--max-image-calls',
    ],
    [[...base, '--max-prompt-calls', '2'], '--live'],
    [[...base, '--max-image-calls', '2'], '--live'],
    [[...base, '--live', '--max-runs', '3'], 'replaced'],
    [[...base, '--live', '--max-runs=3'], 'replaced'],
    [[...base, '--manual-prompt', ''], '--manual-prompt'],
    [[...base, '--manual-prompt'], 'manual-prompt'],
    [[...base, '--label', '../escape'], '--label'],
    [[...base, '--label', ''], '--label'],
    [[...base, '--unknown'], 'Unknown option'],
  ])('rejects %j', (argv, message) => {
    expect(() => parseSpikeArgs(argv)).toThrow(SpikeUsageError);
    expect(() => parseSpikeArgs(argv)).toThrow(message);
  });
});
