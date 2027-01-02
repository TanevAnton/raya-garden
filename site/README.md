# The website

Anton's design of January 2027: a 3D tour that follows the scroll, 25 pages in
three languages, a 3D bottle, rings and room plans, a wedding calculator. Plain
JavaScript, no framework in the browser. Every page is complete HTML before any
script runs, so it reads well on a slow phone and for search engines.

## Files

| | |
| --- | --- |
| `build.mjs` | Puts the website into `dist/`: scripts, styles, photographs, `.htaccess`, sitemap |
| `prerender.mjs` | Opens every page once and saves its content into the HTML |
| `preview.mjs` | `npm run preview`: the finished build on this computer |
| `src/` | The website itself. `main.js` starts every page, `pages.js` says what is on which |
| `src/routes.js` | The addresses. Old ones that lead here are in `lib/htaccess.mjs` |
| `src/config.js` | Phones, opening hour, garden months, booking engine, trackers, consent |
| `staff/` | The team's list of requests and the number of visits, `/requests/` |
| `static/` | Photographs (three sizes each), fonts, the 3D model |
| `lib/` | What only the build needs |
| `demo/` | `npm run build:demo` makes a clickable copy without a server, for showing around; this answers its table menu |
| `tests/` | `npm run test:site` |
| `changed.mjs` | Did the team change something since the last build? For the nightly deploy |

## Where a text or a price lives

| What | Where |
| --- | --- |
| Room prices, offers, event pages, PDF menus and brochures | The content editor (raya-garden.sanity.studio) |
| Weekly menu, a new price, a dish that ran out, the garden, days off, dates taken by events | The content editor → „Ресторантът сега“ |
| Texts of the pages | The content editor → „Текстове на сайта“. What is written there wins; everything else is as in `src/*.js`, each text as `'Български\|English\|Română'` |
| Photographs of the pages, more pictures for the gallery | The content editor → „Снимки на сайта“, or `static/photos/` (below) |
| Phone, e-mail, Instagram, Facebook, Google Maps, the winery's site | The content editor → „Контакти и файлове“; written everywhere by the next build |
| Dishes, drinks, wines | `src/menu-full.json`, `drinks-full.json`, `wine-full.json`. A price changed in the editor wins over these, unless it looks like a typing slip (less than 40% or more than 250% of the listed one) |
| Wedding menus and prices | `src/wedding.json` (what the page shows) and `public/api/wedding-offer.json` (what the server counts with). Change both; the deploy stops if they differ |
| Team dinner menus | `src/corporate.json` |
| Conference room, room facilities | `src/business.js`, `src/amenities.json` |
| Titles and descriptions for Google | `src/seo.js` |
| −10% and free cancellation next to the booking form | `src/config.js`, `direct`. They repeat what Clock sells: change both |
| Restaurant closing hour, usual months of the garden | `src/config.js` |
| Ready answers of the team | `staff/replies.js` |

The build stops if a dish has another price or portion here than in the menu of
the table ordering (`public/api/qr-menu.json`), or if a page does not come out
right. The live site then stays as it is.

**Writing Bulgarian:** read every new line aloud. Say what people do; no
sentences translated from English.

## The content editor

https://raya-garden.sanity.studio , its screens are in `studio/`. The website keeps
the list of its own texts and photographs: every build writes it to
`/editable.json` (`lib/editable.mjs`), and the editor reads it there. So the editor
always shows what the site says now, and keeps only what the team changed.

A text is known by a sum of its three languages as they stand in the code
(`src/text-id.js`). Rewritten in the code, it is a new text: a change the team made
to the old one no longer shows, and the editor says so.

Not in the list: forms and their messages, the buttons of the 3D tour, the menus,
and names that are the same in every language.

After a change under `studio/` the screens go out by themselves when it is merged
(`.github/workflows/studio.yml`). That needs a token, once:

1. https://www.sanity.io/manage → RAYA Garden → API → Tokens → Add API token: name
   `GitHub`, expiration 1 year, under "Show 3 other roles" **Deploy Studio (Token
   only)**, Add token. Copy the token.
2. GitHub → Settings → Secrets and variables → Actions → New repository secret,
   name `SANITY_DEPLOY_TOKEN`, paste, save.
3. GitHub → Actions → "Update the content editor" → Run workflow.

When the token runs out, that workflow fails. Make a new one in the same way.

To try the screens on your computer: `npm run studio:dev`. With
`SANITY_STUDIO_SITE=http://127.0.0.1:4300` in front they read the list from
`npm run preview`.

## Photographs

Each has a short name (`A64`) and up to three files in `static/photos/`: `-s`,
`-m`, `-l` (WebP, about 640, 1080 and 1750 pixels wide). To replace one, save the
new picture in the same sizes under the same names; the address changes by itself,
so no guest sees an old copy. `static/share/` holds the pictures for Facebook.
Or put another picture in its place in the content editor, without a release.

## Forms

Every form goes to the site's own server, which stores it, tells the hotel and
only then answers the guest. What the guest reads is always "we have your
request", never "booked". See [README-requests.md](../README-requests.md).

A link can open a request straight away, for the buttons in Google Maps, the link
in an Instagram profile or a QR code: `/restaurant#table`,
`/restaurant?venue=garden#table`, `/winery#tasting`. `&lang=en` or `&lang=ro`
before the `#` sets the language.

Rooms are booked in Clock PMS+: the page passes the dates to Clock's own window.
Clock alone knows which rooms are free and the final price, so the site calls its
own figure an estimate. Payment and the confirmation stay in Clock.

## After a change in the editor

A new price, offer, event, text or photograph is on the website at once, because
the browser asks the editor for it. What Google and Facebook read is saved at
build time. So every night at 3:40 (4:40 in summer) the website is built and sent
again, if anything in the editor changed since the last time (`site/changed.mjs`
compares). A new phone, e-mail or link under "Контакти и файлове" also waits for
that build, because it stands inside many texts.

Not waiting for the night: GitHub → Actions → "Build & deploy to SuperHosting" →
Run workflow (about ten minutes). GitHub switches nightly runs off after 60 days
without a change in the code; the same page then has a button to switch them on.

To have it happen right after publishing, set up once:

1. GitHub → Settings → Developer settings → a fine-grained token for this
   repository with **Contents: read and write**.
2. https://www.sanity.io/manage → RAYA Garden → API → Webhooks → Create: URL
   `https://api.github.com/repos/TanevAnton/raya-garden/dispatches`, on create,
   update and delete, filter `_type in ["eventPage","specialOffer","room","siteTexts","sitePhotos","siteSettings"]`,
   method POST, headers `Authorization: Bearer <token>` and
   `Accept: application/vnd.github+json`, body
   `{"event_type":"sanity-content-published"}`.

## A staging copy

A private copy of the website behind a password, for trying a change before guests
see it. It stores requests in a folder of its own, mails nobody, measures nothing,
says "ТЕСТОВО КОПИЕ" on every page and is closed to search engines. The booking
button opens Clock's real system: **do not finish a booking there.**

Once:

1. The hosting panel (https://rayagarden.bg/spanel) → Domains → Subdomains: name
   `staging`, Document Root a folder `staging.rayagarden.bg` next to
   `rayagarden.bg` (not inside it), Create Subdomain.
2. In Terminal: `printf 'raya:%s\n' "$(openssl passwd -apr1)"`. It asks for a new
   password twice and prints one line. Then the panel → Files → File Manager → a new
   file `.htpasswd-raya-staging` in the folder that holds `rayagarden.bg`, with that
   line in it. The user is `raya`.
3. GitHub → Settings → Secrets and variables → Actions → Variables:
   `STAGING_SERVER_DIR` = `staging.rayagarden.bg/`,
   `STAGING_AUTH_FILE` = the full path of that password file.
4. https://www.sanity.io/manage → RAYA Garden → API → CORS origins → add
   `https://staging.rayagarden.bg`.

Then: GitHub → Actions → "Deploy the staging copy" → choose the branch → Run
workflow. `/requests/` works there too, with its own list.

`scripts/deploy-ftp.mjs` refuses to send a staging build to the live folder and a
live build to a staging one.

## Back to the previous version

GitHub → the merged pull request → **Revert** → merge the revert. The deploy puts
the previous version back in about ten minutes; requests from guests are stored
outside the website's folder and stay where they are.

If GitHub itself is down: the hosting panel (https://rayagarden.bg/spanel) → Files →
Restore Backup → Browse Files beside a day before the change → tick the folder
`rayagarden.bg` → Restore Selected.

## Tests

`npm run test:site` needs `dist/` and, on Debian or Ubuntu,
`apt-get install apache2 libapache2-mod-php php-cli php-sqlite3 php-curl`. A
Chrome comes with `npm ci`; `CHROME_PATH` names another.

| File | What it checks |
| --- | --- |
| `addresses` | Every page in three languages, old links, share cards, sitemap, what must not be served. `SITE=https://rayagarden.bg node --test site/tests/addresses.test.mjs` reads the live site instead |
| `requests`, `wedding` | The server side: what it accepts, prices recalculated, mail refused or down |
| `staff` | The team's list |
| `tracking` | What Google, Meta and ChatGPT Ads are told, and that nothing is before consent |
| `visits` | Our own count of visits: what is counted, under which source, what is not kept |
| `journeys` | A room, a table, a celebration, a wedding, a message, from the first page to the receipt |
| `pages` | Phone, computer, keyboard, screen reader, no 3D, no animations, slow connection, new content from the editor |
| `deploy` | `npm run test:deploy`: a launch and a way back while a visitor keeps clicking |

Nothing in them reaches the hotel, Clock or the ad accounts.

## The 3D model

`static/model/` is made from `src/architecture.js`, `garden.js`, `land.js` and the
rest by the scripts next to them (`bake.mjs`, `export.mjs`, `posters.mjs` and
others). They came with the design and are needed only when the building itself
changes; they ask for canvas packages that the website does not use. Three.js
(MIT) and the fonts (OFL) are listed in `/licenses.txt`.
