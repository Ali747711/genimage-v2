import { fixtureMarker, parseFixtureScenario } from './fixture-scenario';

describe('fixture scenarios', () => {
  it('reads one marker and ignores anything else', () => {
    expect(parseFixtureScenario('Pink scene [fixture:timeout] please')).toBe(
      'timeout',
    );
    expect(parseFixtureScenario(fixtureMarker('slow'))).toBe('slow');
    expect(parseFixtureScenario('[fixture:explode]')).toBeNull();
    expect(parseFixtureScenario('plain text')).toBeNull();
  });
});
