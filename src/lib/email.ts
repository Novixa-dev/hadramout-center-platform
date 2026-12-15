import { nodemailerAdapter } from '@payloadcms/email-nodemailer';
import type { EmailAdapter } from 'payload';
import { isProductionSite } from './site-env.ts';

type EnvMap = Record<string, string | undefined>;

/**
 * Returns true only when SMTP email delivery is explicitly configured AND allowed for this environment.
 * Staging deployments NEVER send real outbound emails unless MAIL_ALLOW_STAGING=1 is explicitly set.
 */
export function isEmailDeliveryEnabled(env: EnvMap = process.env): boolean {
  if (env.MAIL_PROVIDER !== 'smtp') return false;
  if (!env.SMTP_HOST?.trim()) return false;
  const prod = env.SITE_ENV === 'production' || (env === process.env && isProductionSite());
  return prod || env.MAIL_ALLOW_STAGING === '1';
}

/**
 * Builds the Payload Nodemailer adapter when SMTP is enabled, or returns undefined otherwise.
 * When undefined, password reset endpoints remain refused (SEC-012) and no outbound mail is sent.
 */
export function buildEmailAdapter(env: EnvMap = process.env): Promise<EmailAdapter> | undefined {
  if (!isEmailDeliveryEnabled(env)) return undefined;
  const port = Number(env.SMTP_PORT || 587);
  const secure = env.SMTP_SECURE === '1' || env.SMTP_SECURE === 'true' || port === 465;
  const user = env.SMTP_USER?.trim();
  const pass = env.SMTP_PASS;
  return nodemailerAdapter({
    defaultFromAddress: env.MAIL_FROM_ADDRESS?.trim() || 'no-reply@hadramout.center',
    defaultFromName: env.MAIL_FROM_NAME?.trim() || 'مركز حضرموت للدراسات التاريخية',
    transportOptions: {
      host: env.SMTP_HOST!.trim(),
      port: Number.isFinite(port) && port > 0 ? port : 587,
      secure,
      ...(user && pass ? { auth: { user, pass } } : {}),
    },
  });
}

/**
 * Returns the recipient address for contact form notifications when email delivery is active,
 * or null when notifications are disabled (e.g. staging or missing CONTACT_NOTIFY_EMAIL).
 */
export function contactNotifyRecipient(env: EnvMap = process.env): string | null {
  if (!isEmailDeliveryEnabled(env)) return null;
  const to = env.CONTACT_NOTIFY_EMAIL?.trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) return null;
  return to;
}
