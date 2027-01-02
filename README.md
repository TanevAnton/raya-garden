# Park Hotel RAYA Garden

The website of **Park Hotel RAYA Garden**, Veliko Tarnovo (Bulgarian, English,
Romanian), and the table ordering of its restaurant.

- **Live:** https://rayagarden.bg (SuperHosting; every push to `main` goes live by itself)
- **Content editor for the team:** https://raya-garden.sanity.studio
- **Requests from guests:** https://rayagarden.bg/requests/ (the same password as `/admin`)

> **A merge to `main` changes the live website.** Work in a branch, open a pull
> request, look at it, then merge.

## What is where

| Folder | What it is | Read |
| --- | --- | --- |
| `site/` | The website: pages, 3D tour, forms, the team's list of requests | [site/README.md](site/README.md) |
| `public/api/` | The server side (PHP 7.3): requests, wedding estimate, Meta's server copy | [README-requests.md](README-requests.md), [README-wedding-enquiry.md](README-wedding-enquiry.md) |
| `public/api/qr/`, `src/qr/` | Ordering from the table: `/menu` for guests, `/admin` for the staff | [docs/qr-ordering/](docs/qr-ordering/) |
| `public/ad-creatives/` | Pictures and videos the ads link to. **Never rename or delete one.** | [README-ad-creatives.md](README-ad-creatives.md) |
| `studio/` | The content editor (Sanity Studio) | below |
| `scripts/` | Deploy, server settings, one-off content scripts | the head of each file |

Also: [README-tracking.md](README-tracking.md) (what Google, Meta and ChatGPT Ads
are told) and [README-sitemap.md](README-sitemap.md) (search engines).

The website is plain JavaScript drawn at build time; the ordering pages are React.
`src/pages/`, `src/components/` and the other React files of the website before
January 2027 are not built any more. They stay for one release, so that a way
back is a single revert, and can be deleted after that.

## Start

Node 20.19 or newer. PHP 7.3 or newer with SQLite, if you want the forms to work.

```bash
npm ci
npm run build      # the whole site into dist/
npm run preview    # http://127.0.0.1:4300, nothing here reaches the hotel
```

| Command | What it does |
| --- | --- |
| `npm run build` | The live build: ordering pages, website, every page in three languages |
| `npm run preview` | Shows `dist/` as the hosting does, forms included, mail into a folder |
| `npm run test:site` | Checks the build on a real Apache with PHP, in a real browser (needs `apache2`, `libapache2-mod-php`, `php-sqlite3`) |
| `npm run test:deploy` | Checks the deploy script against a stand-in server (needs `lftp`) |
| `npm run test:qr` / `test:qr:e2e` | Checks the table ordering |
| `npm run dev` | The ordering pages with live reload |
| `npm run build:staging` | A private copy of the website, see site/README.md |
| `npm run studio:dev` / `studio:deploy` | The content editor, locally / to its address |

## Content the team edits themselves

Room prices, offers, event pages, the PDF files, and the texts and photographs of
the pages come from the content editor and show on the website at once. So does
„Ресторантът сега“: the weekly menu, new prices, dishes that ran out, the garden,
days off and dates already taken by events. Every night the website is built again
if something changed, so that Google reads the new texts too. Everything else (the
full menu, the wedding offer) is in this repository; site/README.md says in which
file.

Every text has three languages. Bulgarian is required; an empty English or
Romanian field shows the English, then the Bulgarian text.

The editor's screens are in `studio/` and go out by themselves after a merge
(site/README.md, "The content editor"). In Sanity →
API → CORS origins the site's address must be allowed, or the browser cannot read
new prices (the page then shows the ones it was built with).

## Deploy

`.github/workflows/deploy.yml`: build → check on a web server → send over FTPS →
settings of the table ordering. The live site is never half new, and if a check
fails it stays as it was. Details in the workflow and in `scripts/deploy-ftp.mjs`.

GitHub → Settings → Secrets and variables → Actions:

| Name | Kind | What for |
| --- | --- | --- |
| `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD` | secret | the hosting account |
| `FTP_SERVER_DIR` | variable | the web root, `rayagarden.bg/` |
| `QR_*`, `META_CAPI_TOKEN` | secret | table ordering, Meta's server copy |
| `SANITY_DEPLOY_TOKEN` | secret | the screens of the content editor |
| `STAGING_SERVER_DIR`, `STAGING_AUTH_FILE` | variable | the staging copy, if there is one |

No password or key belongs in this repository: it is public.

## Contact

Phone +359 896 100 100 · hotel@svetagora.bg · Sveta Gora Park, 5000 Veliko Tarnovo

© Park Hotel RAYA Garden. All rights reserved.
