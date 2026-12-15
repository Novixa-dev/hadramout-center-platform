import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'
import { sql } from '@payloadcms/db-sqlite'
import { applyLegacyDb } from '../seed/legacy-db.ts'
import type { RawDb } from '../seed/book-records.ts'
import { reindexDoc } from '../hooks/content.ts'

/**
 * Second sync with the Center's export of the old site (last change in it: 2026-12-13): the news published there since the first
 * export. 10340, 10341 and 10344 were already brought over by hand and stay as they are; 10342 had been typed in by staff, so that
 * copy gets its old id instead of a twin. Data only; a fresh database gets the same from the seeder.
 */
const SYNCED = Array.from({ length: 10365 - 10339 + 1 }, (_, i) => 10339 + i) // news 10339…10365

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const report = await applyLegacyDb(db as unknown as RawDb)
  payload.logger.info(`legacy database sync: ${JSON.stringify(report)}`)
  if (!report.posts) return
  try {
    for (const legacyId of SYNCED) {
      const rows = (await db.all(sql`SELECT id FROM news WHERE legacy_id = ${legacyId} AND source = 'legacy'`)) as { id: number }[]
      if (rows[0]) await reindexDoc(payload, 'news', rows[0].id)
    }
  } catch (err) {
    payload.logger.warn(`legacy database sync: new items not indexed for search (${String(err)}); run: SEED_DEFAULTS_ONLY=1 npm run db:seed`)
  }
}

/** Takes away what this sync added; a hand-typed copy keeps its text and loses only the old id. The 3 items brought over by hand before it stay. */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const legacyId of SYNCED) {
    if ([10340, 10341, 10344].includes(legacyId)) continue
    await db.run(sql`DELETE FROM news WHERE legacy_id = ${legacyId} AND source = 'legacy'`)
    await db.run(sql`UPDATE news SET legacy_id = NULL, legacy_url = NULL WHERE legacy_id = ${legacyId} AND source <> 'legacy'`)
  }
}
