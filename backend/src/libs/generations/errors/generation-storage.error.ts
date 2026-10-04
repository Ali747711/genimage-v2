/** A local read/write (disk or database) failed while a generation was running. */
export class GenerationStorageError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'GenerationStorageError';
  }
}
