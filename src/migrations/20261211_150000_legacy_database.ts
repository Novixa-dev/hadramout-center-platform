import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'
import { sql } from '@payloadcms/db-sqlite'
import { applyLegacyDb } from '../seed/legacy-db.ts'
import { ADDED_PAGES, ADDED_POSTS } from '../seed/legacy-db-data.ts'
import type { RawDb } from '../seed/book-records.ts'
import { reindexDoc } from '../hooks/content.ts'

/**
 * The Center's export of the old site's database (docs/migration/LEGACY_DATABASE_MIGRATION.md): 7 items the old site could not
 * render or published later, 5 conference pages, and the real dates of 40 issues and their articles (they showed the month their
 * covers were uploaded). Data only; a fresh database gets the same from the seeder.
 */
export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const report = await applyLegacyDb(db as unknown as RawDb)
  payload.logger.info(`legacy database: ${JSON.stringify(report)}`)
  if (!report.posts) return
  // only the new items: rebuilding the whole index takes half a minute, and a deploy waits for the health check meanwhile
  try {
    for (const p of ADDED_POSTS) {
      const collection = p.type === 'news' ? 'news' : 'articles'
      const rows = (await db.all(sql`SELECT id FROM ${sql.raw(collection)} WHERE legacy_id = ${p.id}`)) as { id: number }[]
      if (rows[0]) await reindexDoc(payload, collection, rows[0].id)
    }
  } catch (err) {
    payload.logger.warn(`legacy database: new items not indexed for search (${String(err)}); run: SEED_DEFAULTS_ONLY=1 npm run db:seed`)
  }
}

/** Takes the added items away again. The corrected dates stay: the ones they replaced were known to be wrong. */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const p of ADDED_POSTS) await db.run(sql`DELETE FROM ${sql.raw(p.type === 'news' ? 'news' : 'articles')} WHERE legacy_id = ${p.id} AND source = 'legacy'`)
  for (const p of ADDED_PAGES) await db.run(sql`DELETE FROM pages WHERE slug = ${p.slug}`)
}
