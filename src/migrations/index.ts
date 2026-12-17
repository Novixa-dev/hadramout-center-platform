import * as migration_20261014_215254_initial from './20261014_215254_initial';
import * as migration_20261014_220000_locales_indexes from './20261014_220000_locales_indexes';
import * as migration_20261015_222148_taxonomy_reviews_timeline from './20261015_222148_taxonomy_reviews_timeline';
import * as migration_20261015_222500_curate_topics from './20261015_222500_curate_topics';
import * as migration_20261015_223000_editorial_fixes from './20261015_223000_editorial_fixes';
import * as migration_20261015_224000_accessibility_statement from './20261015_224000_accessibility_statement';
import * as migration_20261020_164115_locales_parent_id_indexes from './20261020_164115_locales_parent_id_indexes';
import * as migration_20261026_234603_article_lead_image from './20261026_234603_article_lead_image';
import * as migration_20261027_120000_tidy_titles from './20261027_120000_tidy_titles';
import * as migration_20261031_011621_add_page_blocks from './20261031_011621_add_page_blocks';
import * as migration_20261031_014604_add_event_tracks_and_papers from './20261031_014604_add_event_tracks_and_papers';
import * as migration_20261031_020508_add_audio_and_announcements from './20261031_020508_add_audio_and_announcements';
import * as migration_20261031_024246_add_partners_and_testimonials from './20261031_024246_add_partners_and_testimonials';
import * as migration_20261031_025843_add_author_honorific from './20261031_025843_add_author_honorific';
import * as migration_20261031_070000_enhance_pages_schema from './20261031_070000_enhance_pages_schema';
import * as migration_20261103_154435_center_feedback_fields from './20261103_154435_center_feedback_fields';
import * as migration_20261103_154557_partners_logo_optional from './20261103_154557_partners_logo_optional';
import * as migration_20261103_160000_center_book_content from './20261103_160000_center_book_content';
import * as migration_20261106_120000_split_author_honorifics from './20261106_120000_split_author_honorifics';
import * as migration_20261106_130000_add_center_pages from './20261106_130000_add_center_pages';
import * as migration_20261106_140000_add_event_supporters_attendance from './20261106_140000_add_event_supporters_attendance';
import * as migration_20261108_120000_reconcile_center_feedback from './20261108_120000_reconcile_center_feedback';
import * as migration_20261108_130000_book_records from './20261108_130000_book_records';
import * as migration_20261109_125858_platforms from './20261109_125858_platforms';
import * as migration_20261111_141033_receipts from './20261111_141033_receipts';
import * as migration_20261119_235429_promotions from './20261119_235429_promotions';
import * as migration_20261120_010000_support_page_links from './20261120_010000_support_page_links';
import * as migration_20261211_141002_meeting_2026_11_28 from './20261211_141002_meeting_2026_11_28';
import * as migration_20261211_150000_legacy_database from './20261211_150000_legacy_database';
import * as migration_20261214_120000_legacy_database_sync from './20261214_120000_legacy_database_sync';
import * as migration_20261214_130000_legacy_datelines from './20261214_130000_legacy_datelines';
import * as migration_20261218_120000_link_event_paper_attachments from './20261218_120000_link_event_paper_attachments';

export const migrations = [
  {
    up: migration_20261014_215254_initial.up,
    down: migration_20261014_215254_initial.down,
    name: '20261014_215254_initial',
  },
  {
    up: migration_20261014_220000_locales_indexes.up,
    down: migration_20261014_220000_locales_indexes.down,
    name: '20261014_220000_locales_indexes',
  },
  {
    up: migration_20261015_222148_taxonomy_reviews_timeline.up,
    down: migration_20261015_222148_taxonomy_reviews_timeline.down,
    name: '20261015_222148_taxonomy_reviews_timeline',
  },
  {
    up: migration_20261015_222500_curate_topics.up,
    down: migration_20261015_222500_curate_topics.down,
    name: '20261015_222500_curate_topics',
  },
  {
    up: migration_20261015_223000_editorial_fixes.up,
    down: migration_20261015_223000_editorial_fixes.down,
    name: '20261015_223000_editorial_fixes',
  },
  {
    up: migration_20261015_224000_accessibility_statement.up,
    down: migration_20261015_224000_accessibility_statement.down,
    name: '20261015_224000_accessibility_statement',
  },
  {
    up: migration_20261020_164115_locales_parent_id_indexes.up,
    down: migration_20261020_164115_locales_parent_id_indexes.down,
    name: '20261020_164115_locales_parent_id_indexes',
  },
  {
    up: migration_20261026_234603_article_lead_image.up,
    down: migration_20261026_234603_article_lead_image.down,
    name: '20261026_234603_article_lead_image',
  },
  {
    up: migration_20261027_120000_tidy_titles.up,
    down: migration_20261027_120000_tidy_titles.down,
    name: '20261027_120000_tidy_titles',
  },
  {
    up: migration_20261031_011621_add_page_blocks.up,
    down: migration_20261031_011621_add_page_blocks.down,
    name: '20261031_011621_add_page_blocks',
  },
  {
    up: migration_20261031_014604_add_event_tracks_and_papers.up,
    down: migration_20261031_014604_add_event_tracks_and_papers.down,
    name: '20261031_014604_add_event_tracks_and_papers',
  },
  {
    up: migration_20261031_020508_add_audio_and_announcements.up,
    down: migration_20261031_020508_add_audio_and_announcements.down,
    name: '20261031_020508_add_audio_and_announcements',
  },
  {
    up: migration_20261031_024246_add_partners_and_testimonials.up,
    down: migration_20261031_024246_add_partners_and_testimonials.down,
    name: '20261031_024246_add_partners_and_testimonials',
  },
  {
    up: migration_20261031_025843_add_author_honorific.up,
    down: migration_20261031_025843_add_author_honorific.down,
    name: '20261031_025843_add_author_honorific',
  },
  {
    up: migration_20261031_070000_enhance_pages_schema.up,
    down: migration_20261031_070000_enhance_pages_schema.down,
    name: '20261031_070000_enhance_pages_schema',
  },
  {
    up: migration_20261103_154435_center_feedback_fields.up,
    down: migration_20261103_154435_center_feedback_fields.down,
    name: '20261103_154435_center_feedback_fields',
  },
  {
    up: migration_20261103_154557_partners_logo_optional.up,
    down: migration_20261103_154557_partners_logo_optional.down,
    name: '20261103_154557_partners_logo_optional',
  },
  {
    up: migration_20261103_160000_center_book_content.up,
    down: migration_20261103_160000_center_book_content.down,
    name: '20261103_160000_center_book_content',
  },
  {
    up: migration_20261106_120000_split_author_honorifics.up,
    down: migration_20261106_120000_split_author_honorifics.down,
    name: '20261106_120000_split_author_honorifics',
  },
  {
    up: migration_20261106_130000_add_center_pages.up,
    down: migration_20261106_130000_add_center_pages.down,
    name: '20261106_130000_add_center_pages',
  },
  {
    up: migration_20261106_140000_add_event_supporters_attendance.up,
    down: migration_20261106_140000_add_event_supporters_attendance.down,
    name: '20261106_140000_add_event_supporters_attendance',
  },
  {
    up: migration_20261108_120000_reconcile_center_feedback.up,
    down: migration_20261108_120000_reconcile_center_feedback.down,
    name: '20261108_120000_reconcile_center_feedback',
  },
  {
    up: migration_20261108_130000_book_records.up,
    down: migration_20261108_130000_book_records.down,
    name: '20261108_130000_book_records',
  },
  {
    up: migration_20261109_125858_platforms.up,
    down: migration_20261109_125858_platforms.down,
    name: '20261109_125858_platforms',
  },
  {
    up: migration_20261111_141033_receipts.up,
    down: migration_20261111_141033_receipts.down,
    name: '20261111_141033_receipts',
  },
  {
    up: migration_20261119_235429_promotions.up,
    down: migration_20261119_235429_promotions.down,
    name: '20261119_235429_promotions',
  },
  {
    up: migration_20261120_010000_support_page_links.up,
    down: migration_20261120_010000_support_page_links.down,
    name: '20261120_010000_support_page_links',
  },
  {
    up: migration_20261211_141002_meeting_2026_11_28.up,
    down: migration_20261211_141002_meeting_2026_11_28.down,
    name: '20261211_141002_meeting_2026_11_28',
  },
  {
    up: migration_20261211_150000_legacy_database.up,
    down: migration_20261211_150000_legacy_database.down,
    name: '20261211_150000_legacy_database',
  },
  {
    up: migration_20261214_120000_legacy_database_sync.up,
    down: migration_20261214_120000_legacy_database_sync.down,
    name: '20261214_120000_legacy_database_sync',
  },
  {
    up: migration_20261214_130000_legacy_datelines.up,
    down: migration_20261214_130000_legacy_datelines.down,
    name: '20261214_130000_legacy_datelines',
  },
  {
    up: migration_20261218_120000_link_event_paper_attachments.up,
    down: migration_20261218_120000_link_event_paper_attachments.down,
    name: '20261218_120000_link_event_paper_attachments',
  },
];
