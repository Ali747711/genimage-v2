import { describeDbError, uniqueViolation } from './pg-errors';

describe('pg-errors', () => {
  it('finds the unique constraint directly or through Drizzle cause', () => {
    const pg = Object.assign(new Error('duplicate key value'), {
      code: '23505',
      constraint: 'x_uq',
    });
    expect(uniqueViolation(pg)).toBe('x_uq');
    expect(
      uniqueViolation(Object.assign(new Error('Failed query'), { cause: pg })),
    ).toBe('x_uq');
    expect(
      uniqueViolation(Object.assign(new Error('fk'), { code: '23503' })),
    ).toBeNull();
    expect(uniqueViolation('nope')).toBeNull();
  });

  it('describes errors by class and SQLSTATE only', () => {
    const pg = Object.assign(new Error('value "secret" violates'), {
      code: '23505',
    });
    const wrapped = Object.assign(new Error('Failed query: params: secret'), {
      name: 'DrizzleQueryError',
      cause: pg,
    });
    expect(describeDbError(wrapped)).toBe('DrizzleQueryError (SQLSTATE 23505)');
    expect(describeDbError(new TypeError('x'))).toBe('TypeError');
    expect(describeDbError(42)).toBe('Error');
  });
});
