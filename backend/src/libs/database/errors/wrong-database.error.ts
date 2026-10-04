/** A connection points at a database other than the one this code may touch. */
export class WrongDatabaseError extends Error {
  constructor(actual: string, expected: string) {
    super(`Refusing to use database "${actual}"; expected "${expected}".`);
    this.name = 'WrongDatabaseError';
  }
}
