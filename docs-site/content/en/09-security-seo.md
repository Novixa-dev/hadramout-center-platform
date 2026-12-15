# Security, privacy and search visibility

> Protection, privacy and visibility in search engines.

## Security

- HTTPS always, and strict security headers (content security policy, no framing, HSTS).
- Hashed passwords, a temporary lock after failed sign-ins, and role-based rights.
- Public read endpoints are capped in size and depth; GraphQL is disabled.
- All formatted text is sanitised before display; forms are protected from spam, and request rates are limited.
- Uploaded files are checked for type and size; payment receipts are private.
- A documented security review for every change touching routes, access rights or deployment.

## Privacy

- Statistics are anonymous: no tracking cookies, no stored IP addresses.
- YouTube is not loaded before a click, and from a domain that sets no cookies.
- Form and order data are seen only by the Center's authorised team.

## Search visibility

- A title and description for every page, a canonical link, and alternate-language links (hreflang).
- Structured data (JSON-LD): scholarly article, book, magazine issue, event, video, author page, breadcrumbs.
- Google Scholar tags for every scholarly item.
- A share image generated for every page (1200×630) with its title.
- A sitemap of every page and language with update dates, and RSS feeds.
- The review copy is never indexed; indexing happens in production only.
- After launch: Google Search Console, sitemap submission and error follow-up.
