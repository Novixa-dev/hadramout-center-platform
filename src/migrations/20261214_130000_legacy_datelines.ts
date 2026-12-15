import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'
import { applyLegacyDatelines } from '../seed/legacy-db.ts'
import type { RawDb } from '../seed/book-records.ts'
import { reindexDoc } from '../hooks/content.ts'

/**
 * News taken from the old database showed «المكلا / إعلام المركز» as the first line of the text, where every other news item has
 * it as its dateline; 10340 and 10344, brought over by hand, had lost it. They now match a fresh seed. Untouched rows only.
 */
export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const fixed = await applyLegacyDatelines(db as unknown as RawDb)
  payload.logger.info(`legacy datelines: ${fixed.length} news`)
  try {
    for (const id of fixed) await reindexDoc(payload, 'news', id)
  } catch (err) {
    payload.logger.warn(`legacy datelines: not re-indexed for search (${String(err)}); run: SEED_DEFAULTS_ONLY=1 npm run db:seed`)
  }
}

/** Nothing to undo: the text is the same, only its first line moved into its own field. */
export async function down(_args: MigrateDownArgs): Promise<void> {}
