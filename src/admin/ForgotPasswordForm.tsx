'use client';

import { useState, type FormEvent } from 'react';

type Props = {
  lang: 'ar' | 'en';
  loginUrl: string;
};

const COPY = {
  ar: {
    intro: 'أدخل بريدك الإلكتروني المسجّل في لوحة التحكم وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'name@hadramout.center',
    submit: 'إرسال رابط الاستعادة',
    submitting: 'جارٍ الإرسال…',
    sent: 'إن كان هذا البريد مسجلاً لدينا، فقد أُرسل إليه رابط إعادة تعيين كلمة المرور. راجع صندوق الوارد أو الرسائل غير المرغوب فيها.',
    error: 'تعذّر إرسال الطلب حالياً. حاول مرة أخرى بعد قليل أو تواصل مع مدير النظام.',
    back: 'العودة إلى تسجيل الدخول',
  },
  en: {
    intro: 'Enter your staff email address and we will send you a link to reset your password.',
    emailLabel: 'Email address',
    emailPlaceholder: 'name@hadramout.center',
    submit: 'Send reset link',
    submitting: 'Sending…',
    sent: 'If this email is registered, a password reset link has been sent. Please check your inbox or spam folder.',
    error: 'Could not send the request right now. Please try again shortly or contact an administrator.',
    back: 'Back to sign in',
  },
} as const;

export function ForgotPasswordForm({ lang, loginUrl }: Props) {
  const t = COPY[lang];
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setState('submitting');
    try {
      const res = await fetch('/api/users/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: trimmed }),
      });
      if (res.ok) {
        setState('sent');
      } else {
        setState('error');
      }
    } catch {
      setState('error');
    }
  }

  if (state === 'sent') {
    return (
      <div className="hc-forgot__form">
        <p role="status" className="hc-forgot__status">
          {t.sent}
        </p>
        <a className="btn btn--style-primary btn--size-medium" href={loginUrl}>
          {t.back}
        </a>
      </div>
    );
  }

  return (
    <form className="hc-forgot__form" onSubmit={onSubmit} noValidate={false}>
      <p>{t.intro}</p>
      <div className="hc-forgot__field">
        <label htmlFor="hc-forgot-email">{t.emailLabel}</label>
        <input
          id="hc-forgot-email"
          name="email"
          type="email"
          dir="ltr"
          required
          autoComplete="email"
          placeholder={t.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={state === 'submitting'}
        />
      </div>
      {state === 'error' ? (
        <p role="alert" className="hc-forgot__error">
          {t.error}
        </p>
      ) : null}
      <div className="hc-forgot__actions">
        <button type="submit" className="btn btn--style-primary btn--size-medium" disabled={state === 'submitting'}>
          {state === 'submitting' ? t.submitting : t.submit}
        </button>
        <a className="btn btn--style-secondary btn--size-medium" href={loginUrl}>
          {t.back}
        </a>
      </div>
    </form>
  );
}
