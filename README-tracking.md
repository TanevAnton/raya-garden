# What Google, Meta and ChatGPT Ads are told

Meta Pixel `2833505250333119`, Google Analytics `G-CCY6SD302S`, Google Tag Manager
`GTM-M5Z8T4VB` and the OpenAI Ads pixel. The names and parameters below are what
the campaigns, ad sets and custom conversions are built on: **rename nothing.**

The website of January 2027 sends the same events as the one before it, with two
differences: nothing is loaded before the guest agrees (see Consent at the end),
and three new forms have sources of their own.

## Where the calls live

```
site/src/track.js     every event of the site: PageView, ViewContent, Contact,
                      PhoneClick, BookingIntent, EventEnquiry, Lead,
                      EnquirySubmitted, Google's generate_lead
site/src/clock.js     what happens in Clock's booking window: the funnel,
                      Purchase, BookingCheckoutAbandon
site/src/consent.js   the question, the answer, and forgetting after a no
site/src/count.js     our own count of visits, which needs no consent and tells
                      nobody else (README-requests.md)
public/api/meta-capi.php   the Conversions API copy of a booking's Purchase
site/src/config.js    the ids, and the switch `trackers.needConsent`
```

Clock's integration script only registers a callback that **already exists** when
it runs. `clock.js` therefore sets the callback first and loads Clock's script
after it, two and a half seconds after the page (at once on `/book`).

Meta's events do not go through GTM: its container holds Google's tags only.

## Site events

| Event | Where | Params |
| --- | --- | --- |
| `PageView` | every page | — |
| `ViewContent` | `/hotel` | `content_type: hotel_room`, `content_ids: ['hotel']`, `content_name`, `lang` |
| `ViewContent` | `/hotel/standard`, `/hotel/standard-city`, `/hotel/deluxe` | `content_type: hotel_room`, `content_ids` = the last part of the address |
| `ViewContent` | `/restaurant` | `content_type: restaurant`, `content_ids: ['restaurant']` |
| `ViewContent` | `/events/firmena-vecherya` | `content_type: event`, `content_ids: ['firmena-vecherya']` |
| `ViewContent` | `/event/<slug>` | `content_type: event`, `content_ids: [slug]` |
| `Lead` | contact form | `content_name: 'Contact form'`, `content_category` by topic, `lang` |
| `Lead` | wedding configurator | `content_name: 'Wedding configurator'`, `content_category: 'events'`, `lang` |
| `Lead` | the event form | `content_name: 'Events enquiry form'`, `content_category: 'events'`, `event_type` (`corporate` / `wedding` / `birthday`), `lang` |
| `Lead` | the table form | `content_name: 'Table request'`, `content_category: 'restaurant'`, `lang` |
| `Lead` | the form for a group stay | `content_name: 'Group stay request'`, `content_category: 'hotel'`, `lang` |
| `Lead` | the wine tasting form | `content_name: 'Wine tasting request'`, `lang` |
| `Contact` | any `tel:`, `mailto:`, `viber:` or WhatsApp (`wa.me`, `api.whatsapp.com`, `whatsapp:`) link | `method`, `content_category` by page, `lang` |
| `EventEnquiry` (custom, `trackCustom`) | see below | `method`, `event_type` |
| `BookingIntent` (custom) | a tap on any link to `/book` or to Clock's engine; the `/book` form's button | `page` (the path), `source` (`button` / `search`) |
| `PhoneClick` (custom) | a tap on any `tel:` link — beside `Contact`, not instead | `page` |
| `EnquirySubmitted` (custom) | a form sent and confirmed — never a tap | `source`, `event_type` |

### `BookingIntent` and `PhoneClick`

Added 12.10.2026, so the room campaigns have a booking signal that does not depend
on Clock. Every «Резервирай» is a link to `/book` or a button on a room card, and
`/book` opens Clock's window on the same page. One listener on the document covers
them all, and any link added later. `source: search` is the form's «Виж свободните
стаи», which actually opens Clock: the stronger of the two signals.

A direct link to Clock's engine (`*.clock-software.com`) counts as well; there are
none today, but one could be pasted into the content editor.

`PhoneClick` is the phone half of `Contact` under its own name, for a custom
conversion that counts calls only.

### `EventEnquiry`

Every way of asking about an event under one name, so one custom conversion
in Events Manager counts them all. Sent alongside the standard event — never
instead of it — and exactly once per action:

| Action | Sent with | `method` | `event_type` |
| --- | --- | --- | --- |
| the event form, confirmed by the server | `Lead` | `form` | `corporate` / `wedding` / `birthday` |
| wedding calculator, confirmed by the server | `Lead` | `form` | `wedding` |
| the calculator's «Обадете ми се», confirmed by the server | — | `source: configurator_callback` | — |
| a contact link tapped on `/events` or any `/event/<slug>` except `nova-godina*`, the bar at the foot of the phone included | `Contact` | `phone` / `email` / `viber` / `whatsapp` | `corporate` if the address has `for=corporate`, otherwise absent |
| a contact link tapped on `/events/firmena-vecherya` (team dinner) | `Contact` | `phone` / `email` / `viber` / `whatsapp` | `corporate`, always |
| a contact link tapped on `/svatben-konfigurator` | `Contact` | `phone` / `email` / `viber` / `whatsapp` | `wedding`, always |

Never on a refused or invalid form, never from `/contact` (even its «Сватба или
събитие» topic), the New Year pages, `/hotel`, `/restaurant` or the home page.
`aboutEvents()`, `eventType()` and `eventEnquiry()` in `site/src/track.js` decide.

### Once per visit (21.12.2026)

`EventEnquiry` and `PhoneClick` now fire at most once per visit (a flag in
sessionStorage, `first()` in `site/src/track.js`). Three taps on
the number, or a tap and then the form, is one enquiry. `EventEnquiry` is what
the event ad sets optimise on, so repeats were teaching Meta the wrong thing
and inflating every report. `Contact` and `BookingIntent` still fire per tap;
`EnquirySubmitted` still fires for every real form (once per source).

Events Manager has two report-only custom conversions on top: **Event form
sent** (`EnquirySubmitted`) and **Event call tap** (`PhoneClick` on a
`/event…` URL).

The event pages also have a Viber button (0879 107 500, its own number, not
reception's), counted as `Contact` with `method: viber` and as `EventEnquiry`. Only
name, phone and consent are required on the form.

### `EnquirySubmitted`

Added 27.10.2026: real enquiries only, so they can be reported apart from
taps, which `EventEnquiry` counts too. It changes nothing else — `Lead` and
`EventEnquiry` fire exactly as before, and the ad sets keep optimising on
`EventEnquiry`.

| Form | `source` | `event_type` |
| --- | --- | --- |
| wedding calculator | `configurator_form` | `wedding` |
| the calculator's quick callback | `configurator_callback` | `wedding` |
| the event form | `events_form` | `corporate` / `wedding` / `private` (a birthday or another celebration) |
| `/contact` | `contact_form` | absent |
| a table (since January 2027) | `table_form` | absent |
| a group stay (since January 2027) | `group_form` | absent |
| a wine tasting (since January 2027) | `tasting_form` | absent |

All are sent only after our server has confirmed the form: never for a tap, a
refused or failed form, or one whose hidden field a robot has filled in. Once per
form per visit (a flag per `source` in sessionStorage). A double tap is one post
and one of each event. Google Analytics gets `generate_lead` with `form` at the
same moment.

### `content_category`

One of `events`, `hotel`, `restaurant`, `nye` — the four ad categories — so
results split the way the campaigns do. `category()` and `method()` in
`site/src/track.js` decide it.

| Where | Category |
| --- | --- |
| `/event/nova-godina*` | `nye` (by slug, so next year's page needs no change) |
| `/events`, `/events/firmena-vecherya`, `/svatben-konfigurator`, any other `/event/<slug>` | `events` |
| `/hotel` and the rooms, `/book`, the Clock booking request | `hotel` |
| `/restaurant` and the menu, drinks and wine list | `restaurant` |
| contact form topic Резервация / Сватба или събитие / Ресторант | `hotel` / `events` / `restaurant` |
| `/`, `/contact`, `/park`, `/winery`, legal pages; topics Езеро, Друго | none — sent without a category rather than a wrong one |

`method` on `Contact` is `phone`, `email`, `viber` or `whatsapp`. The site has no
WhatsApp links today; the listener counts them when they appear.

### Nothing fires twice

The pixel is initialised once, in `site/src/track.js`. GTM container
`GTM-M5Z8T4VB` carries no Meta tag (no pixel id, no `fbq`, no `fbevents` —
checked 24.09.2026); its tags are GA4 only. Meta's own config for the pixel
has no Event Setup Tool rules. What it does have on is automatic button-click
detection, which sends `SubscribedButtonClick` alongside a `Contact` when a
phone button is tapped — a different event, not a duplicate, and switchable
off in Events Manager → Settings → Automatic events.

Every one carries a UUID `eventID`, so the same conversion sent later by the
Conversions API is deduplicated rather than counted twice.

**`Lead` fires on success, never on click.** `/book` fires none: it opens Clock's
window, and `InitiateCheckout` below covers that.

## Booking funnel

`window.clockPmsWbePageViewCallback` is called by Clock on each step — **if
Clock sends it.** Clock's integration script calls it only when the booking
window posts it a `track` message (its `postMessageClient.addHandler('track',
…)`); opening the window sends none (checked 12.10.2026: only
`windowLocationRead` / `windowLocationReplace`). Whether the later steps do
is set on Clock's side, and Clock refuses automated browsers (403), so it
can't be checked from here. If Events Manager shows no `Search` /
`InitiateCheckout` / `Purchase` from real bookings, ask Clock to enable the
page-view callback (`track` events) for the website integration of hotel
15003. The completed booking happens inside Clock's window on rayagarden.bg,
so once Clock sends the steps, `Purchase` is reported from our own page.

| `pageName` | Event | Notes |
| --- | --- | --- |
| `rooms` | `Search` | |
| `rates` | `ViewContent` | `content_name`/`content_ids` = `roomTypeName` |
| `extras` | `AddToCart` | same |
| `checkout` | `InitiateCheckout` | `value`, `currency`, `num_items` |
| `completed` | `Purchase` | `content_ids` = booking numbers, `eventID` = `clock-<numbers>` |
| `offer` | `Lead` | `content_ids` = `[offerNumber]` |

All carry `content_type: 'hotel_room'` plus `checkin_date` / `checkout_date`
when present. No `PageView`: the page has sent its own, and the window does not
change the page.

> **`totalPriceCents` is CENTS.** 9900 is 99.00. Sending 9900 would inflate
> reported revenue a hundredfold while looking perfectly healthy in the code,
> which is why `site/tests/tracking.test.mjs` checks the conversion.

`Purchase` uses a deterministic `eventID` built from the booking numbers
rather than a UUID, so the Conversions API can match the same booking.

### One `Purchase` per booking, three ways to see it

Added 06.11.2026. Clock's iframe talks to the page in postMessages
`{type, id, payload}` from `https://sky-eu1.clock-software.com`. The types it
sends are `track` (the callback's payload, one per step), `windowLocationRead`,
`windowLocationReplace` (the iframe's path, mirrored into `?clock-pms-wbe=`),
`localStorageRead` / `localStorageWrite`, `integrationClose` (its close
button) and `ready`. Read from Clock's own integration script.

A listener in `site/src/clock.js` watches every message from a `*.clock-software.com`
origin. Clock's listener is untouched and still answers them. A confirmed
booking is reported by whichever of these sees it first:

1. **The callback**, `pageName: 'completed'`: the `Purchase` above, unchanged.
2. **A message**: Clock's `track` `completed`, or any message with booking
   numbers (`bookingNumbers`, `booking_id`, `reservationNumber`,
   `confirmationNumber`, …) and a confirmed status (`confirmed`, `success`,
   `completed`, `booked`, `paid`). The total comes from `…Cents` fields ÷ 100,
   or from `total` / `amount` / `totalPrice` as is.
3. **A confirmation URL**: a path with `completed`, `confirmation`,
   `confirmed`, `success`, `thank-you` or `thanks`, in the iframe's path or on
   this page's own URL when it loads. Booking numbers come from the URL's
   parameters or the segment after `completed/` or `confirmation/`. The price
   comes from the checkout before it.

`purchaseOnce()` sends it once per booking. It keeps the booking ids
sent in sessionStorage (`raya.clock.purchased`), so a repeated `completed`, a
message after the callback, or a reload in the same tab sends nothing more.
Paths 2 and 3 send the same event as 1, with the same `eventID`, plus
`order_id`. If they have no booking number, they key on the checkout in
progress (`raya.clock.checkout`) and send no `eventID`. With neither, they
send nothing. In the real order, the callback runs first: Clock's listener
calls it inside the same message, and the page's own `Purchase` waits a tick.

`content_type` stays `hotel_room`, as on the rest of the funnel. The brief
asked for `hotel`, but `hotel_room` is what is already reported. Changing it
for `Purchase` alone would split the funnel in Events Manager.

### Conversions API

Each `Purchase` with booking numbers and a value is also posted to
`/api/meta-capi.php`, which sends it to Meta server-side with the **same
`event_id`** (`clock-<numbers>`). Meta keeps one copy of the two. The server
copy still arrives when an ad blocker stops the pixel. It carries the guest's
IP, user agent and `_fbp` / `_fbc` cookies, and `custom_data` with
`value`, `currency`, `content_type: 'hotel_room'`, `content_ids`, `order_id`,
`num_items` and the dates.

- **Token:** GitHub secret `META_CAPI_TOKEN` (Events Manager → the pixel →
  Settings → Conversions API → Generate access token). The deploy writes it to
  `meta_capi_token` in `raya-qr-config.php`, above the web root
  (`scripts/qr-server-config.mjs`). Without it the endpoint answers
  `{ok:false, error:'not-configured'}` and sends nothing. The pixel's copy is
  unaffected.
- **Checked, not trusted:** the browser cannot prove a booking, so the endpoint
  only accepts what looks like one. It must be `Purchase`, with an `event_id`
  equal to `clock-` + the `content_ids`, and a value over 0 and at most
  100 000. It must come from rayagarden.bg's origin, each `event_id` is sent
  once within 30 days, and one address may post 10 an hour. Someone could
  still post a made-up booking number. Checking it against Clock's API would
  close that, but needs a Clock API user with read access to bookings.
- **Test Events:** open the site with `?meta_test=TEST12345` (the code from
  Events Manager → Test Events → Server). The server copy then goes to Test
  Events, and is not counted or remembered as sent.

### `BookingCheckoutAbandon`

A custom event (`trackCustom`). It fires when Clock's window closes
(`integrationClose`) after `InitiateCheckout` and before a `Purchase`, once
per checkout, with the checkout's `value`, `currency`, `num_items`, dates
and `eventID: clock-abandon-<checkout>`. It doesn't fire when the window
closes before the checkout step or after a booking. It also doesn't fire when
the guest closes the tab or leaves the page with the window open, because
only Clock's close button tells the page.

### `?debugclock=1`

It logs every message from Clock's iframe to the console as `[clock] <type>`
with its full payload, plus each callback, each `Purchase` sent or skipped,
and the Conversions API's answer. It stays on for the tab's visit. `?debugclock=0` turns it off.

### The callback is shared

It reports to **three** systems: ChatGPT Ads `checkout_started`, GA4
`page_view` + `purchase`, and Meta. The Google half predates the Meta half and
is load-bearing — a naive `window.clockPmsWbePageViewCallback = …` would
silently delete GA4 ecommerce revenue reporting.

Each half runs in its own `try`/`catch`, so a throw in one cannot stop the
other. The Google half in particular calls `params.bookingNumbers.join()`
unguarded, which would throw if Clock ever omitted it.

## Checking it

```bash
npm run build && node --test site/tests/tracking.test.mjs
```

It opens the built site in a real browser, writes down what the services would
have been told, and checks every row of the tables above: nothing before consent
or after a no, each page's `PageView` and `ViewContent`, every form only after the
server's answer and once, every kind of contact link, Clock's whole funnel with
euros and not cents, one `Purchase` per booking however it is reported, the
server copy with the same id, and an abandoned checkout.

Then confirm delivery in **Events Manager → Test Events**, which is the only
thing that proves the events reach Meta.

## Consent

Bulgaria and Romania are in the EU, where statistics and advertising need a yes
first, and our cookie policy promises it. So every first visit is asked, in the
guest's language, with «Отказвам» and «Приемам» side by side. Until a yes nothing
of Google, Meta or OpenAI is loaded at all. After a yes the page's events are sent
at once. After a no the cookies already there are removed. The answer is kept for
a year (a no for half a year) and can be changed at the foot of every page.

After the yes Google gets its four consent signals (`ad_storage`, `ad_user_data`,
`ad_personalization`, `analytics_storage`: `default` denied, then `update` granted)
before any of its scripts, on every page. Without them Google Ads measures guests
in the EU only in part.

What to expect in the reports of Google and Meta: fewer visits and events than
before January 2027, by the share of guests who decline or do not answer. That is
not a loss of guests. **https://rayagarden.bg/requests/#visits counts everybody**,
without cookies: visits, calls, requests and room bookings, by the ad or the site
that brought them (README-requests.md, "How many people came"). The same screen
says what share of the visits Google and Meta can see.

`trackers.needConsent: false` in `site/src/config.js` would load everything for
everybody, as the previous website did. Ask a lawyer before that, and change the
cookie policy to match.
