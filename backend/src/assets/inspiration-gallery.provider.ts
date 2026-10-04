import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Provider } from '@nestjs/common';

import { BACKEND_PATHS, INSPIRATION_GALLERY } from '../libs/config';
import { inspectInputImage } from '../libs/image/image-inspection';
import { normalizeOrientation } from '../libs/image/orientation';
import type { GalleryEntry } from '../libs/types/asset.types';

/**
 * Curated inspiration files (backend/gallery/), read and validated once at boot with the
 * same checks as uploads. A missing or invalid file fails process start, never a request.
 */

export const INSPIRATION_GALLERY_CATALOG = Symbol(
  'INSPIRATION_GALLERY_CATALOG',
);

export type GalleryCatalog = ReadonlyMap<string, GalleryEntry>;

async function loadEntry(
  directory: string,
  item: { readonly id: string; readonly file: string },
): Promise<GalleryEntry> {
  const original = await readFile(join(directory, item.file));
  const image = await normalizeOrientation(
    original,
    await inspectInputImage(original),
  );
  return {
    id: item.id,
    bytes: image.bytes,
    mimeType: image.inspection.mimeType,
    width: image.inspection.width,
    height: image.inspection.height,
    byteSize: image.bytes.length,
    sha256: createHash('sha256').update(image.bytes).digest('hex'),
  };
}

export async function loadGalleryCatalog(
  directory: string = BACKEND_PATHS.GALLERY_DIR,
): Promise<GalleryCatalog> {
  const entries = await Promise.all(
    INSPIRATION_GALLERY.map((item) => loadEntry(directory, item)),
  );
  return new Map(entries.map((entry) => [entry.id, entry]));
}

export const inspirationGalleryProvider: Provider = {
  provide: INSPIRATION_GALLERY_CATALOG,
  useFactory: () => loadGalleryCatalog(),
};
