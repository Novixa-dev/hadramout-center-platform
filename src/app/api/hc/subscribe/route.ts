import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getPayloadClient } from '../../../../lib/runtime.ts';
import { allow, clientKey } from '../../../../lib/ratelimit.ts';
import { sanitizeText } from '../../../../lib/sanitize.ts';
import { isEmailDeliveryEnabled } from '../../../../lib/email.ts';

export const dynamic = 'force-dynamic';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  let b: { email?: string; website?: string; lang?: string };
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }
  if (b.website) return NextResponse.json({ ok: true });
  if (!allow(`sub:${clientKey(req)}`, 5, 3600)) return NextResponse.json({ error: 'rate limited' }, { status: 429 });
  const email = sanitizeText(b.email ?? '').toLowerCase().slice(0, 200);
  if (!EMAIL.test(email)) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const lang = sanitizeText(b.lang ?? 'ar').slice(0, 10) || 'ar';
  const payload = await getPayloadClient();
  const existing = await payload.find({ collection: 'subscribers', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true });
  if (existing.docs.length === 0) {
    const token = randomBytes(16).toString('hex');
    await payload.create({ collection: 'subscribers', overrideAccess: true, data: { email, lang, token } });
    if (isEmailDeliveryEnabled()) {
      const origin = (process.env.SITE_URL?.trim() || 'https://hadramout.center').replace(/\/$/, '');
      const unsubUrl = `${origin}/api/hc/unsubscribe?token=${token}&lang=${lang === 'en' ? 'en' : 'ar'}`;
      const isEn = lang === 'en';
      try {
        await payload.sendEmail({
          to: email,
          subject: isEn
            ? 'Welcome to Hadhramout Center Newsletter'
            : 'مرحباً بك في النشرة البريدية لمركز حضرموت',
          text: isEn
            ? `Thank you for subscribing to the Hadhramout Center for Historical Studies, Documentation and Publishing newsletter.\n\nVisit the platform: ${origin}/en\nUnsubscribe anytime: ${unsubUrl}`
            : `شكراً لاشتراكك في النشرة البريدية لمركز حضرموت للدراسات التاريخية والتوثيق والنشر.\n\nزيارة المنصة: ${origin}/ar\nإلغاء الاشتراك في أي وقت: ${unsubUrl}`,
        });
      } catch (err) {
        console.error('[subscribe] welcome email failed (subscriber saved in DB):', err instanceof Error ? err.message : String(err));
      }
    }
  }
  return NextResponse.json({ ok: true });
}
