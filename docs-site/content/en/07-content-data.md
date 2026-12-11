# Content and data

> The content model, the migration from the previous site, files, old links and editorial rules.

## Content model

| Type | Main fields |
|---|---|
| Article/study | Title, author, topic, issue, text, abstract, publication date |
| Book | Title, authors, cover, description, PDF, publication data, store availability |
| Magazine issue | Number, date, cover, PDF, the issue's articles |
| News | Title, text, images, categories, names mentioned, video link |
| Event | Title, date and place, participants and papers, registration |
| Author | Name, biography, photo, works |
| Page | Title, lead, text or blocks, search-engine data |

## Migration from the previous site

- The content was migrated and then checked record by record against the previous site's database: 1,454 identical items, **no conflicts**.
- 7 missing items and 5 conference pages were added, and 959 publication dates corrected.
- The old database holds no news categories and no author biographies (281 names only).
- A final sync from a fresh export at launch, after which publishing on the old site stops.

## Files

- 4,677 files (1.7 GB), including 61 PDFs of books and magazine issues.
- Today on Cloudflare R2 storage at `media.hadramout.center` and `files.hadramout.center`, separate from the old site's code.
- The platform reads the old files through a proxy path, copies what it needs into its own storage, and all of them are backed up.

## Old links

Every link of the previous site (such as `/articles/9597`) redirects permanently (301) to its new page; 1,610 links were tested with no failures.

## Editorial rules

- Nothing is published in the Center's name that the Center has not provided.
- Names and titles are written as the Center approves them.
- Machine translations are edited only by the translation reviewer; the Arabic text is the reference.
