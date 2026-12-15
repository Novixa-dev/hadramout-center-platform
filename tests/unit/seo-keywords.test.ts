import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSeoKeywords } from '../../src/lib/seo-keywords.ts';

describe('multilingual SEO keywords', () => {
  it('generates Arabic section and core keywords with page tags first', () => {
    const kw = buildSeoKeywords({ lang: 'ar', path: '/articles/12', section: 'المقالات والدراسات', tags: ['تاريخ حضرموت', 'المكلا', 'الشحر'] });
    assert.equal(kw[0], 'تاريخ حضرموت');
    assert.ok(kw.includes('الشحر'));
    assert.ok(kw.includes('مقالات ودراسات'));
    assert.equal(new Set(kw.map((s) => s.toLowerCase())).size, kw.length);
  });

  it('generates English keywords for en and other non-Arabic languages', () => {
    const kwEn = buildSeoKeywords({ lang: 'en', path: '/books/5', tags: ['Yemen'] });
    assert.equal(kwEn[0], 'Yemen');
    assert.ok(kwEn.includes('historical books'));
    assert.ok(kwEn.includes('Hadhramout Center for Historical Studies'));

    const kwFr = buildSeoKeywords({ lang: 'fr', path: '/timeline' });
    assert.ok(kwFr.includes('Hadhramout timeline'));
    assert.ok(kwFr.length <= 16);
  });
});
