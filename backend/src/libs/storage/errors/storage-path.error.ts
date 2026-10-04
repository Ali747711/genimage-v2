/** A storage path failed the root-containment check. */
export class StoragePathError extends Error {
  constructor() {
    super('Storage path is outside the storage root.');
    this.name = 'StoragePathError';
  }
}
