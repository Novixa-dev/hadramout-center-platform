import type { AdminViewServerProps } from 'payload';
import { Logo } from './Brand.tsx';
import { isEmailDeliveryEnabled } from '../lib/email.ts';
import { ForgotPasswordForm } from './ForgotPasswordForm.tsx';

/**
 * Replaces Payload's default "forgot password" screen:
 * - While outbound SMTP is disabled, explains the real procedure (an admin sets a temporary password) and avoids
 *   promising an email that cannot be delivered (SEC-012).
 * - Automatically switches to a bilingual password-reset form as soon as SMTP delivery is enabled in production.
 */
const TEXT = {
  ar: {
    title: 'نسيت كلمة المرور؟',
    body: 'لا يرسل الموقع رسائل بريد بعد، لذلك لا يمكن استعادة كلمة المرور من هنا.',
    how: 'اطلب من مدير النظام في المركز أن يعيّن لك كلمة مرور مؤقتة من «المستخدمون»، ثم غيّرها من «حسابي» بعد الدخول.',
    locked: 'إن أُغلق حسابك بعد 5 محاولات خاطئة فانتظر 15 دقيقة، أو اطلب من المدير «إجبار فتح القفل».',
    back: 'العودة إلى تسجيل الدخول',
  },
  en: {
    title: 'Forgot your password?',
    body: 'The site does not send email yet, so a password cannot be recovered from here.',
    how: 'Ask the Center’s administrator to set a temporary password for you under “Users”, then change it under “My account” after signing in.',
    locked: 'If your account is locked after 5 failed attempts, wait 15 minutes or ask the administrator to “Force unlock” it.',
    back: 'Back to sign in',
  },
};

export function ForgotPassword({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult;
  const lang = req.i18n?.language === 'en' ? 'en' : 'ar';
  const t = TEXT[lang];
  const admin = req.payload.config.routes.admin;
  const emailActive = isEmailDeliveryEnabled();
  return (
    <div className="hc-forgot" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="hc-forgot__brand">
        <Logo i18n={{ language: lang }} />
      </div>
      <h1>{t.title}</h1>
      {emailActive ? (
        <ForgotPasswordForm lang={lang} loginUrl={`${admin}/login`} />
      ) : (
        <>
          <p>{t.body}</p>
          <p>{t.how}</p>
          <p className="hc-forgot__note">{t.locked}</p>
          <a className="btn btn--style-primary btn--size-medium" href={`${admin}/login`}>
            {t.back}
          </a>
        </>
      )}
    </div>
  );
}
