import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARD_SECTIONS, CREATE_ORDER, GROUPS, SECTIONS, sectionBySlug } from '../../src/admin/sections.ts';
import { withAdminGroups } from '../../src/collections/admin-groups.ts';
import { since } from '../../src/admin/since.ts';

describe('the admin’s sections', () => {
  test('every collection in the config is in the list, once, and the other way round', () => {
    const config = readFileSync('src/payload.config.ts', 'utf8').match(/withAdminGroups\(\[([^\]]+)\]/)?.[1] ?? '';
    const names = config.split(',').map((s) => s.trim()).filter(Boolean);
    assert.equal(names.length, SECTIONS.length);
    assert.equal(new Set(SECTIONS.map((s) => s.slug)).size, SECTIONS.length);
    // the generated types list every collection by slug
    const types = readFileSync('src/payload-types.ts', 'utf8').match(/collections: \{([\s\S]*?)\};/)?.[1] ?? '';
    for (const s of SECTIONS) assert.match(types, new RegExp(`^\\s+'?${s.slug}'?:`, 'm'), s.slug);
  });
  test('labels exist in both languages; what can be created from the dashboard has a name', () => {
    for (const l of [...Object.values(GROUPS), ...SECTIONS.map((s) => s.label)]) {
      assert.match(l.ar, /[؀-ۿ]/);
      assert.doesNotMatch(l.en, /[؀-ۿ]/);
    }
    for (const slug of CREATE_ORDER) assert.ok(sectionBySlug(slug)?.one, slug);
    assert.ok(CARD_SECTIONS.length > 8);
  });
  test('collections get their group and order; an unknown one keeps its own and goes last', () => {
    const out = withAdminGroups([{ slug: 'zzz', fields: [], admin: { group: 'x' } }, { slug: 'users', fields: [] }, { slug: 'articles', fields: [], admin: { useAsTitle: 'title' } }]);
    assert.deepEqual(out.map((c) => c.slug), ['articles', 'users', 'zzz']);
    assert.deepEqual([out[0]?.admin?.group, out[0]?.admin?.useAsTitle, out[2]?.admin?.group], [GROUPS.publishing, 'title', 'x']);
  });
});

test('how long ago, in words', () => {
  const now = new Date('2026-12-11T12:00:00Z');
  assert.equal(since('2026-12-10', 'ar', now), 'أمس');
  assert.equal(since('2026-12-11T11:48:00Z', 'en', now), '12 minutes ago');
  assert.equal(since('2026-12-11T09:00:00Z', 'en', now), '3 hours ago');
  assert.equal(since('2026-10-07', 'ar', now), 'قبل شهرين');
  assert.equal(since('2025-12-24', 'en', now), 'last year');
  assert.equal(since('not a date', 'en', now), '');
});
