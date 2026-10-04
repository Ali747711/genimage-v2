import { SerialLock } from './serial-lock';

describe('SerialLock', () => {
  it('runs sections one at a time in arrival order, even after a failure', async () => {
    const lock = new SerialLock();
    const events: string[] = [];
    const section =
      (name: string, fail = false) =>
      async () => {
        events.push(`start ${name}`);
        await new Promise((resolve) => setTimeout(resolve, 5));
        events.push(`end ${name}`);
        if (fail) {
          throw new Error(name);
        }
        return name;
      };
    const results = await Promise.allSettled([
      lock.run(section('a')),
      lock.run(section('b', true)),
      lock.run(section('c')),
    ]);
    expect(events).toEqual([
      'start a',
      'end a',
      'start b',
      'end b',
      'start c',
      'end c',
    ]);
    expect(results.map((result) => result.status)).toEqual([
      'fulfilled',
      'rejected',
      'fulfilled',
    ]);
  });
});
