import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite';
import { sql } from '@payloadcms/db-sqlite';
import { normalizeArabicTitle } from '../lib/event-attachments.ts';
import type { RawDb } from '../seed/book-records.ts';

/**
 * Links conference and seminar research papers (`events_papers`) that do not yet have an uploaded PDF
 * or URL to their exact-match published full-text articles (`/articles/<id>`) in the archive.
 * Idempotent: never overwrites an existing file_id or file_url.
 */
export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const raw = db as unknown as RawDb;
  const articles = (await raw.all(sql`
    SELECT a.id, l.title
    FROM articles a
    JOIN articles_locales l ON l._parent_id = a.id AND l._locale = 'ar'
    WHERE a.status = 'published' AND l.title IS NOT NULL
  `)) as { id: number; title: string }[];

  const byTitle = new Map<string, number>();
  for (const a of articles) {
    const key = normalizeArabicTitle(a.title);
    if (key.length >= 12 && !byTitle.has(key)) byTitle.set(key, a.id);
  }

  let linked = 0;
  for (const table of ['events_papers', 'forum_events_papers'] as const) {
    const tMain = sql.raw(table);
    const tLoc = sql.raw(`${table}_locales`);
    const rows = (await raw.all(sql`
      SELECT p.id, l.title
      FROM ${tMain} p
      JOIN ${tLoc} l ON l._parent_id = p.id AND l._locale = 'ar'
      WHERE p.file_id IS NULL AND (p.file_url IS NULL OR p.file_url = '')
    `)) as { id: string; title: string }[];

    for (const row of rows) {
      const artId = byTitle.get(normalizeArabicTitle(row.title));
      if (!artId) continue;
      await raw.run(sql`UPDATE ${tMain} SET file_url = ${`/articles/${artId}`} WHERE id = ${row.id}`);
      linked++;
    }
  }
  payload.logger.info(`event paper attachments: linked ${linked} research papers to published articles`);
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
