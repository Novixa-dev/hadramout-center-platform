import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

/**
 * The meeting of 2026-11-28: news categories and «أسماء ذُكرت» (news_rels), and PDFs uploaded straight to a book or an issue.
 * Only adds. `down` drops the added columns in place: Payload's generated version rebuilt `news`, `books` and `magazines`, and
 * dropping the old table inside a transaction (where PRAGMA foreign_keys does nothing) would cascade into their *_locales.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`news_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`authors_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`news\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`authors_id\`) REFERENCES \`authors\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`news_rels_order_idx\` ON \`news_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`news_rels_parent_idx\` ON \`news_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`news_rels_path_idx\` ON \`news_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`news_rels_authors_id_idx\` ON \`news_rels\` (\`authors_id\`);`)
  await db.run(sql`ALTER TABLE \`news\` ADD \`category_id\` integer REFERENCES categories(id);`)
  await db.run(sql`CREATE INDEX \`news_category_idx\` ON \`news\` (\`category_id\`);`)
  await db.run(sql`ALTER TABLE \`books\` ADD \`pdf_file_id\` integer REFERENCES media(id);`)
  await db.run(sql`CREATE INDEX \`books_pdf_file_idx\` ON \`books\` (\`pdf_file_id\`);`)
  await db.run(sql`ALTER TABLE \`magazines\` ADD \`pdf_file_id\` integer REFERENCES media(id);`)
  await db.run(sql`CREATE INDEX \`magazines_pdf_file_idx\` ON \`magazines\` (\`pdf_file_id\`);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`news_rels\`;`)
  await db.run(sql`DROP INDEX \`news_category_idx\`;`)
  await db.run(sql`ALTER TABLE \`news\` DROP COLUMN \`category_id\`;`)
  await db.run(sql`DROP INDEX \`books_pdf_file_idx\`;`)
  await db.run(sql`ALTER TABLE \`books\` DROP COLUMN \`pdf_file_id\`;`)
  await db.run(sql`DROP INDEX \`magazines_pdf_file_idx\`;`)
  await db.run(sql`ALTER TABLE \`magazines\` DROP COLUMN \`pdf_file_id\`;`)
}
