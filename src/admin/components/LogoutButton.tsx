'use client';
import { useState } from 'react';
import { useAuth, useConfig, useTranslation } from '@payloadcms/ui';
import { performAdminSignOut } from '../signout.ts';

/** Sign-out at the foot of the sidebar: calls POST /api/users/logout reliably and redirects to /admin/login. */
export function LogoutButton() {
  const { i18n } = useTranslation();
  const { config } = useConfig();
  const { logOut } = useAuth();
  const [busy, setBusy] = useState(false);

  const isEn = i18n?.language === 'en';
  const label = busy ? (isEn ? 'Signing out…' : 'جاري تسجيل الخروج…') : (isEn ? 'Sign out' : 'تسجيل الخروج');
  const loginUrl = `${config.routes.admin}${config.admin.routes.login}`;

  const handleSignOut = async () => {
    if (busy) return;
    setBusy(true);
    await performAdminSignOut({ loginUrl, apiRoute: config.routes.api, logOut });
  };

  return (
    <button type="button" className="hc-logout" onClick={handleSignOut} disabled={busy} aria-busy={busy}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />
      </svg>
      <span>{label}</span>
    </button>
  );
}
