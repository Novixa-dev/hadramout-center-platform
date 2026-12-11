import type { CollectionConfig } from 'payload';
import { GROUPS, SECTIONS } from '../admin/sections.ts';

/** Puts every collection in its sidebar group and order (src/admin/sections.ts). A collection missing from that list fails the unit test. */
export function withAdminGroups(collections: CollectionConfig[]): CollectionConfig[] {
  const at = new Map(SECTIONS.map((s, i) => [s.slug, i]));
  const place = (c: CollectionConfig) => at.get(c.slug) ?? SECTIONS.length;
  return [...collections]
    .sort((a, b) => place(a) - place(b))
    .map((c) => {
      const section = SECTIONS[place(c)];
      return section ? { ...c, admin: { ...c.admin, group: GROUPS[section.group] } } : c;
    });
}
