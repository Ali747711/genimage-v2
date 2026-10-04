import { Injectable } from '@nestjs/common';
import { desc, eq, inArray } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service';
import {
  type GenerationRecord,
  generations,
  type NewGenerationRecord,
} from '../database/schema';
import {
  ACTIVE_GENERATION_STATUSES,
  isActiveGenerationStatus,
} from '../libs/enums/generation.enum';
import { interruptedFailure } from '../libs/generations/generation-failure';

export type GenerationPatch = Partial<
  Omit<NewGenerationRecord, 'id' | 'createdAt' | 'updatedAt'>
>;

/** The only reader and writer of the `generations` table. */
@Injectable()
export class GenerationsRepository {
  constructor(private readonly database: DatabaseService) {}

  async insert(values: NewGenerationRecord): Promise<GenerationRecord> {
    const [row] = await this.database.db
      .insert(generations)
      .values(values)
      .returning();
    return row;
  }

  async findById(id: string): Promise<GenerationRecord | null> {
    const [row] = await this.database.db
      .select()
      .from(generations)
      .where(eq(generations.id, id))
      .limit(1);
    return row ?? null;
  }

  async findByIdempotencyKey(key: string): Promise<GenerationRecord | null> {
    const [row] = await this.database.db
      .select()
      .from(generations)
      .where(eq(generations.idempotencyKey, key))
      .limit(1);
    return row ?? null;
  }

  async findActive(): Promise<GenerationRecord | null> {
    const [row] = await this.database.db
      .select()
      .from(generations)
      .where(inArray(generations.status, [...ACTIVE_GENERATION_STATUSES]))
      .limit(1);
    return row ?? null;
  }

  async findLatest(): Promise<GenerationRecord | null> {
    const [row] = await this.database.db
      .select()
      .from(generations)
      .orderBy(desc(generations.createdAt), desc(generations.id))
      .limit(1);
    return row ?? null;
  }

  async findLatestCompleted(): Promise<GenerationRecord | null> {
    const [row] = await this.database.db
      .select()
      .from(generations)
      .where(eq(generations.status, 'completed'))
      .orderBy(desc(generations.completedAt), desc(generations.id))
      .limit(1);
    return row ?? null;
  }

  async update(id: string, patch: GenerationPatch): Promise<GenerationRecord> {
    const [row] = await this.database.db
      .update(generations)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(generations.id, id))
      .returning();
    return row;
  }

  /** Startup: every nonterminal request becomes `interrupted`; nothing is replayed. */
  async interruptActive(now: Date): Promise<number> {
    return this.database.db.transaction(async (tx) => {
      const active = await tx
        .select()
        .from(generations)
        .where(inArray(generations.status, [...ACTIVE_GENERATION_STATUSES]))
        .for('update');
      for (const row of active) {
        const stage = isActiveGenerationStatus(row.status)
          ? row.status
          : 'preparing_prompt';
        await tx
          .update(generations)
          .set({
            status: 'interrupted',
            error: interruptedFailure(stage),
            completedAt: now,
            updatedAt: now,
            durationMs: Math.max(0, now.getTime() - row.startedAt.getTime()),
          })
          .where(eq(generations.id, row.id));
      }
      return active.length;
    });
  }
}
