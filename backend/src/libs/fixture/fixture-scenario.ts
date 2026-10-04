/**
 * Fixture-only scenario hook: a marker such as `[fixture:timeout]` in the creative
 * instructions changes what the fake OpenAI client does. The real client never reads it.
 */

export const FIXTURE_SCENARIOS = [
  'slow',
  'refused',
  'billing',
  'timeout',
] as const;

export type FixtureScenario = (typeof FIXTURE_SCENARIOS)[number];

const MARKER = /\[fixture:(slow|refused|billing|timeout)\]/;

export function parseFixtureScenario(text: string): FixtureScenario | null {
  const match = MARKER.exec(text);
  return match ? (match[1] as FixtureScenario) : null;
}

export function fixtureMarker(scenario: FixtureScenario): string {
  return `[fixture:${scenario}]`;
}
