import { Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service';
import {
  type AssetRecord,
  assets,
  type NewAssetRecord,
} from '../database/schema';

/** The only reader and writer of the `assets` table. */
@Injectable()
export class AssetsRepository {
  constructor(private readonly database: DatabaseService) {}

  async insert(values: NewAssetRecord): Promise<AssetRecord> {
    const [row] = await this.database.db
      .insert(assets)
      .values(values)
      .returning();
    return row;
  }

  async findById(id: string): Promise<AssetRecord | null> {
    const [row] = await this.database.db
      .select()
      .from(assets)
      .where(eq(assets.id, id))
      .limit(1);
    return row ?? null;
  }

  async findByIds(ids: readonly string[]): Promise<AssetRecord[]> {
    if (ids.length === 0) {
      return [];
    }
    return this.database.db
      .select()
      .from(assets)
      .where(inArray(assets.id, [...ids]));
  }

  async findGalleryFile(
    galleryId: string,
    sha256: string,
  ): Promise<AssetRecord | null> {
    const [row] = await this.database.db
      .select()
      .from(assets)
      .where(
        and(
          eq(assets.source, 'gallery'),
          eq(assets.galleryId, galleryId),
          eq(assets.sha256, sha256),
        ),
      )
      .limit(1);
    return row ?? null;
  }
}
