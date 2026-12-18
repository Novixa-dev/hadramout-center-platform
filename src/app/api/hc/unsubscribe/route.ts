import { NextResponse } from 'next/server';
import { getPayloadClient } from '../../../../lib/runtime.ts';
import { allow, clientKey } from '../../../../lib/ratelimit.ts';

export const dynamic = 'force-dynamic';

const TOKEN_RE = /^[a-f0-9]{32}$/;

function renderHtml(lang: 'ar' | 'en', ok: boolean): string {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const title =
    lang === 'ar'
      ? ok
        ? 'تم إلغاء الاشتراك — مركز حضرموت'
        : 'رابط غير صالح — مركز حضرموت'
      : ok
        ? 'Unsubscribed — Hadhramout Center'
        : 'Invalid link — Hadhramout Center';
  const heading =
    lang === 'ar'
      ? ok
        ? 'تم إلغاء اشتراكك بنجاح'
        : 'رابط إلغاء الاشتراك غير صالح'
      : ok
        ? 'You have been unsubscribed'
        : 'Invalid unsubscribe link';
  const body =
    lang === 'ar'
      ? ok
        ? 'لن تصلك رسائل النشرة البريدية بعد الآن. يمكنك إعادة الاشتراك في أي وقت من الصفحة الرئيسية.'
        : 'يبدو أن الرابط غير مكتمل أو لم يعد صالحاً.'
      : ok
        ? 'You will no longer receive newsletter emails. You can subscribe again anytime from the homepage.'
        : 'This unsubscribe link appears to be incomplete or invalid.';
  const backLabel = lang === 'ar' ? 'العودة إلى الموقع' : 'Back to the site';
  const homeHref = lang === 'ar' ? '/ar' : '/en';

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <title>${title}</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f8f5ef;color:#1b2a24;font-family:system-ui,-apple-system,sans-serif}
    main{max-width:480px;background:#fff;border:1px solid #e2dacb;border-radius:14px;padding:32px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.06)}
    h1{margin:0 0 12px;font-size:1.35rem;color:#114635}
    p{margin:0 0 24px;line-height:1.7;color:#4a5852}
    a{display:inline-block;padding:10px 20px;border-radius:8px;background:#114635;color:#fff;text-decoration:none;font-weight:600}
    a:hover{background:#0d372a}
  </style>
</head>
<body>
  <main>
    <h1>${heading}</h1>
    <p>${body}</p>
    <a href="${homeHref}">${backLabel}</a>
  </main>
</body>
</html>`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = (url.searchParams.get('token') ?? '').trim().toLowerCase();
  const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'ar';

  if (!allow(`unsub:${clientKey(req)}`, 30, 3600)) {
    return NextResponse.json({ error: 'rate limited' }, { status: 429 });
  }

  if (!TOKEN_RE.test(token)) {
    return new NextResponse(renderHtml(lang, false), {
      status: 400,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex, nofollow',
      },
    });
  }

  const payload = await getPayloadClient();
  const found = await payload.find({
    collection: 'subscribers',
    where: { token: { equals: token } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (found.docs[0]) {
    await payload.delete({ collection: 'subscribers', id: found.docs[0].id, overrideAccess: true });
  }

  return new NextResponse(renderHtml(lang, true), {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}
