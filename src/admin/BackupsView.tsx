import type { AdminViewServerProps } from 'payload';
import { DefaultTemplate } from '@payloadcms/next/templates';
import { Gutter } from '@payloadcms/ui';
import { BackupsPanel } from './components/BackupsPanel.tsx';
import { listBackups, readPolicy } from '../lib/backups.ts';

/** Settings → Backups (admin/backups): retention, backups before changes, «back up now» and the list. Admins only. */
export function BackupsView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, locale, permissions, visibleEntities } = initPageResult;
  const isAdmin = (req.user as { role?: string } | null)?.role === 'admin';
  const lang = req.i18n?.language === 'en' ? 'en' : 'ar';
  // a custom view renders its own template, so it passes the header actions (language switch, bell, phone bar) itself
  const viewActions = [...(req.payload.config.admin?.components?.actions ?? [])];
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} req={req} searchParams={searchParams} user={req.user ?? undefined} viewActions={viewActions} visibleEntities={visibleEntities}>
      <Gutter>
        {isAdmin ? (
          <BackupsPanel lang={lang} initial={{ policy: readPolicy(), items: listBackups() }} />
        ) : (
          <p style={{ paddingBlock: '2rem' }}>{lang === 'en' ? 'Only administrators can manage backups.' : 'إدارة النسخ الاحتياطي للمديرين فقط.'}</p>
        )}
      </Gutter>
    </DefaultTemplate>
  );
}
