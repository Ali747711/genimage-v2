/** Invalid process configuration. The message names env variables, never their values. */
export class AppConfigError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`Invalid configuration: ${problems.join('; ')}`);
    this.name = 'AppConfigError';
    this.problems = problems;
  }
}
