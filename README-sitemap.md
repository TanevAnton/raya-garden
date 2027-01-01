# Search engines and share previews

Every page is saved as complete HTML in three languages when the site is built, so
Google, Facebook, Viber and a phone with a slow connection all read the same text.
There is no separate version for robots.

```
site/src/routes.js      the addresses
site/src/seo.js         title, description and share picture of each page
site/lib/pages.mjs      which pages exist: the routes, and one per published event
  ├─ site/lib/document.mjs    the head of each page
  ├─ site/prerender.mjs       its content
  └─ site/lib/sitemap.mjs     sitemap.xml
```

**The title of the home page is set by our SEO consultant. Do not reword it.**

## What is in the sitemap

`https://rayagarden.bg/sitemap.xml`: every public page, once per language, each
with its `hreflang` set. Left out are the 404 page and pages with `index:false` in
`seo.js`. `robots.txt` comes from `public/robots.txt`.

An event page is there when it is published in the content editor and switched on
(`active`). The editor has no end date for an event: switch off what is over.

## Languages

`/hotel` is Bulgarian, `/hotel?lang=en` and `/hotel?lang=ro` the other two, as on
the previous website. Each is its own canonical address; the plain one is
`x-default`. `.htaccess` picks the saved page of the language that is asked for.

## Old addresses

Addresses of the WordPress site and of pages that moved lead to the right place
with a 301 (`moved` in `site/lib/htaccess.mjs`). Keep them: other sites, Google
and old ads still link there. An address that never existed answers 404.

## After a change in the editor

Prices, offers and events show at once for guests. What Google and Facebook read is
renewed by the next deploy: see "After a change in the editor" in
[site/README.md](site/README.md).

If the content editor does not answer during a build, the build stops and the live
site stays as it is.

## Checking

```bash
npm run build && node --test site/tests/addresses.test.mjs
SITE=https://rayagarden.bg node --test site/tests/addresses.test.mjs
```

The second reads the live site, from a normal computer: SuperHosting refuses
connections from GitHub's machines (measured 21 September 2026).

What Facebook really shows is in its
[Sharing Debugger](https://developers.facebook.com/tools/debug/). After a change,
press *Scrape Again* there, once for each language.
