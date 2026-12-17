import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findProceedingsBook, normalizeArabicTitle, resolvePaperLink } from '../../src/lib/event-attachments.ts';

describe('event research paper attachments', () => {
  it('normalizes Arabic diacritics and letter variants', () => {
    assert.equal(normalizeArabicTitle('المُؤْتَمَرُ العِلْمِيّ الأوّل: «حضرموت»'), 'المؤتمر العلمي الاول حضرموت');
  });

  it('resolves uploaded PDFs, internal article links, and legacy media URLs', () => {
    assert.deepEqual(resolvePaperLink({ file: { url: '/api/media/file/paper.pdf' }, fileUrl: null }, 'ar'), {
      href: '/api/media/file/paper.pdf',
      kind: 'pdf',
    });
    assert.deepEqual(resolvePaperLink({ file: null, fileUrl: '/articles/498' }, 'en'), {
      href: '/en/articles/498',
      kind: 'article',
    });
    assert.deepEqual(resolvePaperLink({ file: null, fileUrl: 'https://files.hadramout.center/media/2023/10/test.pdf' }, 'ar'), {
      href: '/legacy-media/2023/10/test.pdf',
      kind: 'pdf',
    });
    assert.equal(resolvePaperLink({ file: null, fileUrl: '' }, 'ar'), null);
  });

  it('matches numbered scientific conferences and named seminars to their proceedings book PDFs', () => {
    const books = [
      { id: 16, title: 'المؤتمر العلمي الأول التاريخ والمؤرخون الحضارمة', pdf: '/legacy-media/1.pdf' },
      { id: 14, title: 'المؤتمر العلمي الثاني التاريخ والمؤرخون الحضارمة', pdf: '/legacy-media/2.pdf' },
      { id: 20, title: 'المعالم الحضارية لحضرموت القديمة حتى فجر الإسلام', pdf: '/legacy-media/20.pdf' },
      { id: 2, title: 'في حضرة رائد الطليعة أحمد عوض باوزير', pdf: '/legacy-media/2b.pdf' },
    ];
    assert.equal(findProceedingsBook('المؤتمر العلمي الدولي الأول: (التاريخ والمؤرخون الحضارمة)', books)?.id, 16);
    assert.equal(findProceedingsBook('المؤتمر العلمي الثاني (التاريخ والمؤرخون الحضارمة)', books)?.id, 14);
    assert.equal(findProceedingsBook('المؤتمر العلمي السابع: المدن والبلدات الحضرمية', books), null);
    assert.equal(findProceedingsBook('ندوة علمية: المعالم الحضارية في مملكة حضرموت القديمة حتى فجر الإسلام', books)?.id, 20);
    assert.equal(findProceedingsBook('الندوة العلمية: الأستاذ أحمد عوض باوزير ..رحلة صحفي', books)?.id, 2);
  });
});
