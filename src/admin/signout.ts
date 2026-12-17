/**
 * Reliable admin sign-out helper:
 * 1. Sends POST /api/users/logout with credentials so Payload clears the HttpOnly payload-token cookie.
 * 2. Calls Payload's client logOut() if available.
 * 3. Performs a hard navigation to /admin/login to flush any cached Next.js/React state.
 */
export async function performAdminSignOut(opts: {
  loginUrl: string;
  apiRoute?: string;
  logOut?: () => Promise<unknown> | void;
}): Promise<void> {
  const apiBase = (opts.apiRoute || '/api').replace(/\/$/, '');
  try {
    await fetch(`${apiBase}/users/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
    });
  } catch {
    // Fall through to client logOut and hard redirect even on transient network errors.
  }
  try {
    await opts.logOut?.();
  } catch {
    // Ignore client state errors once the cookie is cleared.
  }
  window.location.assign(opts.loginUrl);
}
