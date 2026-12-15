import type { CollectionBeforeChangeHook, CollectionBeforeDeleteHook, CollectionConfig } from 'payload';
import { snapshotBeforeChange } from '../lib/backups.ts';

/** Bookkeeping collections written by the system, not content a person could lose. */
const SKIP = new Set(['translation-usage', 'payload-jobs', 'payload-locked-documents', 'payload-preferences', 'payload-migrations']);

const staffChange = (req: { user?: unknown; context?: Record<string, unknown> }) =>
  Boolean(req.user) && req.context?.fromImport !== true && req.context?.fromTranslation !== true;

/**
 * Takes a database snapshot before a staff member creates, edits, uploads or deletes anything (src/lib/backups.ts:
 * at most one per window set in Settings → Backups). Imports, translations and visitors' own submissions do not trigger it.
 */
export function withBackupBeforeChange(collections: CollectionConfig[]): CollectionConfig[] {
  const log = (req: { payload: { logger: { warn: (o: object) => void } } }) => (msg: string, err?: unknown) => req.payload.logger.warn({ err, msg });
  const beforeChange: CollectionBeforeChangeHook = async ({ req, data }) => {
    if (staffChange(req)) await snapshotBeforeChange(log(req));
    return data;
  };
  const beforeDelete: CollectionBeforeDeleteHook = async ({ req }) => {
    if (staffChange(req)) await snapshotBeforeChange(log(req));
  };
  return collections.map((c) =>
    SKIP.has(c.slug)
      ? c
      : { ...c, hooks: { ...c.hooks, beforeChange: [beforeChange, ...(c.hooks?.beforeChange ?? [])], beforeDelete: [beforeDelete, ...(c.hooks?.beforeDelete ?? [])] } },
  );
}
