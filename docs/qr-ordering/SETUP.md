# QR menu and table ordering — setup

Guests scan one QR code, pick their table, and order from the menu on their
phone. Staff see the orders on **rayagarden.bg/admin**, each signing in
with their own code and password („Персонал“, see "Staff accounts").

Payment is chosen per evening:

- **Pay staff** (the default): orders arrive at once and are paid on the spot.
- **Pay on the phone**: the guest pays with Stripe before the order reaches
  staff. It needs the Stripe setup below.
- **Pay at the end** ("Сметка накрая"): orders arrive at once and collect on
  their table's bill, from every phone at the table. At the end anyone pays
  the whole bill, or just their part, on the phone. Staff settle what is left.
  It needs the same Stripe setup; see "Pay at the end" below.

| Page | Who | What |
| --- | --- | --- |
| `rayagarden.bg/menu/` | guests | the menu (BG/EN), table picker, cart, paying, order status |
| `rayagarden.bg/admin/` | staff | live orders, the evening's set-up, sold-out items, the till list |
| `rayagarden.bg/api/php-check.php` | you | checks the server can run all of it |

Both pages are `noindex` and carry no tracking.

## Where things live

```
public/api/qr-menu.json          the menu: names, sizes, prices (euro cents), allergens
public/api/qr/                   the PHP API (runs on the host's PHP 7.3)
  state.php, order.php, order-status.php, stripe-webhook.php
  bill.php, bill-pay.php, bill-abandon.php   the table's bill ("pay at the end")
  admin/  login, logout, session, feed, order, settings, sold-out, till, bill, waiters,
          history (past evenings), export (CSV for Excel), report (monthly e-mail)
  _lib/   core.php, order.php, auth.php, pay.php, bill.php, history.php, report.php,
          clock.php (payments into Clock PMS+), clock-settings.php (its charge templates),
          fiscal.php (fiscal receipts), fiscal-settings.php (tax groups, УНП)
  fiscal/ claim, report: for the fiscal bridge in the restaurant
tools/fiscal-bridge/             the bridge: prints the receipts through ErpNet.FP
          (not reachable from the web)
src/qr/menu/, menu/index.html    the guest page
src/qr/admin/, admin/index.html  the staff page
scripts/qr-server-config.mjs     puts the password and Stripe keys on the server (run by the deploy)
scripts/qr-print.mjs             makes the QR code and the A6 table card
docs/qr-ordering/print/          the QR code and the card, ready to print
tests/qr/                        API tests, browser tests, a fake Stripe
```

On the server, **above** the web root (the folder that holds `rayagarden.bg/`):

```
raya-qr-config.php          the staff password's bcrypt hash and the Stripe keys (written by the deploy)
raya-qr-data/orders.sqlite  every order, the evening's settings, the sold-out list
```

Nothing above the web root can be downloaded. The deploy only mirrors the web
root, so a deploy can never delete an order, the password or the keys.

## History and keeping it safe

Nothing deletes an order: every evening's orders, lines and payments stay in
`orders.sqlite`, filed under the evening (service date) they were placed on.
Only guests' and payers' names are erased, after 3 days. "История" on the
staff screen reads any evening back, and downloads an evening or a month as
two CSV files that open in Excel (UTF-8, ";" between cells, decimal comma):

- **поръчки** — one row per order line: evening, time, code, table,
  waiter, status, how it was paid, kitchen or bar, item, quantity, what was
  taken off and why, amount, the guest's note;
- **плащания с карта** — one row per payment on the phone: amount, tip,
  refunded, kept, whether it was entered in Clock, and Stripe's payment id
  (`pi_…`) to find it in the Stripe Dashboard.

A file's figures are the database's at the moment of download, so a refund
made later shows up when the file is downloaded again.

### The monthly summary by e-mail

Staff set an address at the bottom of "История". On the 1st, from 06:00
Sofia time, the first poll of a staff tablet sends last month's summary
there: the figures (sales, payments, each evening, waiters, best sellers)
and both CSV files attached. The tablet gets its answer first; the e-mail
goes after it (PHP-FPM's `fastcgi_finish_request`), so nothing waits on it.
There is no cron job — if no tablet is opened on the 1st, it goes the next
time one is. A refused send is tried again an hour later, up to 6 times;
every attempt is listed under the address, with the mail server's reason
when it failed. "Изпрати … сега" sends the chosen month at once (at most 5
an hour) — use it to test a new address.

It is sent with the host's own mail (PHP `mail()`), from
`no-reply@rayagarden.bg`: rayagarden.bg's mail is on the same server, and
its SPF record (`+a +mx`) allows it. If that ever stops working, put SMTP
settings in `raya-mailer-config.php` above the web root (the same file as
wedding enquiries would use: host, port, secure, username, password,
from_email) and the report uses SMTP instead. `/api/php-check.php` shows
which one is in use (`report_mail`). A different sender address can be set
with `'report_from'` in `raya-qr-config.php`.

### Keeping it safe

The database file is the only full copy. It lives on SuperHosting, outside
the site, so a deploy never touches it, and the host's backups of the
account include it (check in SPanel how often they run and how long they
are kept). A monthly download of both files from "История" is a copy kept
elsewhere — for the accountant, and in case the account is ever lost.

## Server settings come from GitHub secrets

GitHub → the repository → Settings → Secrets and variables → Actions:

| Secret | What |
| --- | --- |
| `QR_ADMIN_PASSWORD` | the shared password, at least 8 characters (set): only until the first manager account exists |
| `QR_STRIPE_SECRET_KEY` | a **restricted** Stripe key, `rk_test_…` or `rk_live_…` (see below) |
| `QR_STRIPE_WEBHOOK_SECRET` | the signing secret of the Stripe webhook, `whsec_…` |
| `QR_CLOCK_*` | Clock PMS+: mode, API user and key, ids (see "The end-of-day transfer to Clock") |
| `QR_FISCAL_*` | the fiscal printer for phone payments: mode and the bridge's key (see "Fiscal receipts on the restaurant's own printer") |
| `QR_STAFF_ORDERS` | `on` brings back orders paid to staff; unset (the default): on a pay-staff evening the QR code is the menu only |
| `QR_SUPTO` | `on` for the version registered with НАП: no test keys, no test printing (see "The registered version") |

After the site is live, every deploy runs the step *QR ordering settings (staff
password, Stripe keys)*. It rewrites `raya-qr-config.php` only when a secret
changed, and never prints a secret. A secret that isn't set leaves its line
alone. Setting a Stripe secret to `off` removes that key.

To change a secret, change it, then run the deploy (Actions → *Build & deploy
to SuperHosting* → *Run workflow*). A new staff password signs every device
out.

**Without GitHub**, on any computer with Node and PHP, run
`npm run qr:password`. It prints a config file with the staff password. Save
it as `raya-qr-config.php` in the folder above the web root, for example with
SPanel's File Manager.

## Checking the server

Open `https://rayagarden.bg/api/php-check.php`. Under `"qr"` you want:

- `pdo_sqlite`: `yes (SQLite 3.x)` (live: 3.26.0)
- `menu_readable`: `true`
- `config_found`: `true`
- `admin_password_set`: `true`
- `data_folder`: `exists, writable`

For paying on the phone, you also want:

- `stripe_key`: `TEST restricted key`, or `LIVE restricted key` once live
- `stripe_webhook_secret_set`: `true`
- `curl_reaches_stripe`: `yes (HTTP 401)`. The 401 is expected: the check sends
  no key.

`parses` should say `ok` for every file.

The database needs no setup. It creates itself on first use and upgrades itself
in place. The schema version is kept in SQLite's `user_version`, and each step
runs once, inside a transaction.

**A deploy that stops at "1/4 assets/".** Nothing is switched: the site keeps
running the previous build, whole. A file the server will not take whole is
retried file by file, each resumed where it stopped, as long as anything
still grows. If it still stops, the log quotes **the server's own answer**
for one of the files. Read it:

- "Quota exceeded" / "552": the **FTP account's quota** is full (SPanel → FTP
  accounts: raise it or set it to unlimited). It is separate from the disk,
  and files deleted in the file manager may not lower it.
- "Disk full" / "Insufficient storage" / "452": the account's disk is full.
  Free space in SPanel (mailboxes, backups, logs). A full disk can also stop
  the QR database from saving orders, so check that first.
- "451-Error during read from data connection" with 0 bytes stored: the
  upload connection broke at once. Deploys #91–#94 hit this; uploads over
  TLS 1.3 were dropped, so the deploy now uses TLS 1.2 (still encrypted).
- Timeouts or closed connections with no reply: the connection itself fails.

Then re-run the deploy in GitHub → Actions.

**A deploy that sits on one step with no new lines.** Deploy #95 sent every
file of step 2 and then waited 53 minutes: the upload program (lftp) had
finished its work but never exited while closing the connection. Each lftp
session now runs under a watchdog. lftp prints a mark once its last command
has run and is stopped a few seconds later if it is still there. A session
that runs past its time limit (a few minutes, more for big files) is stopped
too, and what it did not finish is resumed file by file as above. The log
then says "lftp finished but did not exit — stopped it" or "lftp still busy
after …s". Both are harmless: every file is still checked on the server
before index.html switches.

## Paying on the phone (Stripe)

### How it works

1. On an evening set to *С карта в телефона*, the guest's *Плати 15,80 €* button
   saves the order as waiting for payment. Staff don't see it yet.
2. The guest goes to Stripe's own payment page and pays by card, Apple Pay or
   Google Pay. No card data ever touches our server.
3. Stripe tells `https://rayagarden.bg/api/qr/stripe-webhook.php`, with a signed
   message. That, and only that, marks the order paid and sends it to the staff
   screen with *Платена онлайн*.
   - The guest's phone coming back to the menu proves nothing: a guest can pay
     and then lose signal.
   - The server also checks that the amount paid is the order's total (plus
     the tip, if the guest added one).
4. **Cancelling a paid order refunds it in full, automatically.** If the refund
   fails, the order is **not** cancelled, and staff try again.
   **Taking one line off** ("Няма") refunds just that line (or the part of it
   taken off); the rest of the order goes on. If that refund fails, the line
   is off anyway and the order card shows "Дължим на госта …" with
   *Върни сега*.
5. **An unpaid order never reaches staff.** The guest has an hour to pay, and
   after that Stripe closes the payment page.
   **Back from paying**, the guest gets a thank-you screen ("Благодарим!",
   with the code, table and amount) and a button back to the menu. It first
   shows "Потвърждаваме плащането…" until the server has Stripe's
   confirmation; the same holds for paying a table's bill.
6. **"За касата"** lists every paid order still to be entered in the till
   (Clock), and every refund to void there. With the fiscal printer on, only
   what never printed stays here, to enter by hand; printed sales reach Clock
   by themselves (see "The end-of-day transfer to Clock"). Without it, one
   person enters them by hand and ticks each one off.

   ⚠ **Ask the accountant how the fiscal receipt works for payments taken this
   way**, before the first real evening.

Prices are fixed by the server when the order is placed, and Stripe charges
exactly that. The payment page shows each line.

**Tips are off** (19.10.2026): no tips of any kind through this system. The
menu offers none, and the server drops a tip any page still tries to send.
`QR_TIPS` = `on` (a GitHub secret) would bring back what follows.

**Tips.** Before paying, the guest may add a tip for the team: 5, 10 or 15 %,
or an amount of their own, at most the order. It is a line of its own on
Stripe's page, shown to staff as "+ бакшиш" on the order and in "За касата",
and left out of the amount entered in Clock. Taking one line off refunds that
line only; cancelling the whole order refunds the tip too. История and the
monthly e-mail count card tips apart from the sales.

**Names.** Staff see the name entered on Stripe's payment page (*платил: …*)
on the order, the bill and the till list, plus the name a guest may type when
ordering (*Вашето име*, optional). Both are erased automatically 3 days later;
the email from the payment page is never stored. The privacy policy says so —
keep it in step if this changes (`src/content/legal/privacy.jsx`).

### Setting it up: test first

1. **Stripe account.** The company's account at dashboard.stripe.com: the
   company number (ЕИК), IBAN and the manager's ID. Use **test mode** (or a
   sandbox) until the rehearsal below has passed.
2. **Restricted key.** Developers → API keys → *Create restricted key*.
   - Name: `rayagarden.bg QR ordering`.
   - Permissions: **Checkout Sessions: Write** and **Refunds: Write**.
     Everything else stays *None*.
   - Copy the `rk_test_…` key.
   - Don't use the full secret key (`sk_…`). The deploy accepts it with a
     warning, but a leak of a restricted key can do far less.
3. **Webhook.** Developers → Webhooks → *Add endpoint*.
   - URL, exactly: `https://rayagarden.bg/api/qr/stripe-webhook.php`. Use https
     and no `www.`: a redirect makes every delivery fail.
   - If asked for an API version, choose `2026-08-26.dahlia`, the version the
     server calls.
   - Events:
     - `checkout.session.completed`
     - `checkout.session.async_payment_succeeded`
     - `checkout.session.async_payment_failed`
     - `checkout.session.expired`
     - `charge.refunded`
   - Copy its *Signing secret*, `whsec_…`.
4. **GitHub secrets.** Set `QR_STRIPE_SECRET_KEY` = the `rk_test_…` key and
   `QR_STRIPE_WEBHOOK_SECRET` = the `whsec_…` secret. Run the deploy. The step
   prints `stripe_secret_key set … the Stripe key is a TEST key`.
5. **Check.** `php-check.php` shows `TEST restricted key`.
6. **Switch an evening to it.** In `/admin` → **Вечерта** → *Плащане: С карта в
   телефона* → *Запази и активирай*. The staff screen says **ТЕСТОВ РЕЖИМ**.
7. **Rehearse** with Stripe's test card: `4242 4242 4242 4242`, any future
   date, any CVC.
   - Pay one order. It arrives *Платена онлайн* and is on **За касата**.
   - Cancel one paid order. The refund appears in Stripe's test dashboard, and
     the guest sees *Сумата е върната*.
   - Back out of the payment page once. Nothing reaches staff, and the guest
     can still pay from *Поръчки*.

   If the guest sees *Плащането не може да започне*, or a refund fails, look
   at Stripe → Developers → Logs, and at `api/error_log` in SPanel's File
   Manager. A `403` there names a permission the restricted key is missing:
   add it to the key. Nothing else needs changing.

### Going live

1. Activate the Stripe account for live payments.
2. In live mode, repeat steps 2–3 above. This gives a **live** restricted key
   and a **live** webhook, with its own signing secret.
3. Replace both GitHub secrets with the live values, and run the deploy.
   `php-check.php` shows `LIVE restricted key`.
4. **Branding and receipts** (Settings → Business; they apply to test and live
   alike):
   - *Branding*: icon `docs/qr-ordering/stripe-branding/raya-stripe-icon-256.png`,
     logo `raya-stripe-logo.png` (light lettering — it needs the dark accent),
     brand colour `#a87f28`, accent colour `#100e0c`.
   - *Customer emails*: turn on **Successful payments** and **Refunds**, so
     guests get Stripe's receipt (and a refund receipt) by email. Stripe sends
     them for live payments only; a test receipt is sent by hand from the
     payment's *Receipt history*.
   - *Public details*: the statement descriptor (e.g. `RAYA GARDEN`) and the
     contact shown at the foot of receipts.
   Stripe's receipt confirms the payment; it is not the fiscal receipt, which
   comes from our fiscal printer, or from „За касата“ entered by hand.
6. The guest's e-receipt is off (see *The guest's e-receipt*). Fiscal
   receipts for phone payments come from our fiscal printer.
5. Which payment methods appear is set in Stripe → Settings → Payment methods;
   cards, Apple Pay and Google Pay are on by default. The code doesn't restrict
   it, and Stripe's own page needs no domain verification for Apple Pay.

### Turning it off

- **For one evening:** `/admin` → *При сервитьора*.
- **For good:** set both Stripe secrets to `off` and deploy. Without keys, every
  evening falls back to paying staff, whatever was chosen.

### Pay at the end ("Сметка накрая")

**Off since 29.10.2026**, with orders paid to staff: staff settling the
rest of a bill is a payment to staff. It can't be chosen in „Вечерта“, and
an evening already set to it shows the menu only. `QR_STAFF_ORDERS` = `on`
brings both back (never in the registered version).

It uses the same keys, webhook and events; nothing more needs setting up.
Choose *Сметка накрая* in `/admin` → **Вечерта**.

- **Orders go straight to staff** and onto their table's bill (one per table
  and evening), from every phone that orders for that table.
- **Guests pay from "Сметка"** in the menu's header. It lists every line
  ordered for the table; each phone's own lines are marked and ticked
  first. "Избери всичко" covers the birthday case of one person paying for
  everyone.
  - One line is the unit: "2 × beer" can't be split between two people.
  - Paying works after ordering has closed.
- **Nothing is locked while someone pays.** The first payment Stripe
  confirms gets a line. Anyone who paid for the same line at the same moment
  gets that share back automatically, as a partial refund.
- **Cancelling an order** refunds its already-paid lines to whoever paid
  them. **Taking one line off** ("Няма" on the order card) does the same
  for just that line, or part of it.
- **Tips.** When paying, a guest can add a tip: none (the default), 5, 10 or
  15 %, or an amount of their own, at most what they are paying for. It is
  its own line on Stripe's page and stays apart from the bill everywhere:
  on the table's card in **Сметки**, next to the payment in **За касата**,
  and as a total for the day at the top of **За касата**. If everything a
  payment covered is refunded, its tip is refunded too.

  ⚠ **Ask the accountant how card tips go through the till and payroll**
  before the first real evening with tips.
- **Refunds that fail** stay on the table's card in **Сметки**
  ("Дължим на госта …") with *Върни сега* until they succeed.
- **Staff, in Сметки:**
  - *Платено на място* marks what is left as paid in cash or at the
    terminal.
  - *Затвори сметката* (only when nothing is left) closes the bill; the
    table's next order starts a new one.
  - A new evening starts new bills too.
- **For the till:** each payment from a bill (code `P-…`) goes on
  **За касата** at its net amount, without the tip. A refund made after it
  was entered shows up there to void, for its own amount.
- **Anyone who picks table 7 can see table 7's bill**: items and prices,
  never notes. That is the same trust as picking the table itself.

### Keys: rules that matter

- **Never put a key in the code, a chat or an email.** It goes in GitHub
  secrets only.
- **If a key leaks:** Stripe → API keys → *Roll* it at once, put the new one in
  the secret, and deploy.
- Use passkeys or an authenticator app for the Stripe login, not SMS.

### The guest's e-receipt („Електронна бележка“)

After every phone payment the guest gets an e-mail like the one Randevue
sends: „ЕЛЕКТРОННА БЕЛЕЖКА“ with a 10-digit number, the seller's details,
each line with its unit price without VAT, tax group and total, the VAT,
the order number, Stripe's transaction reference and Наредба Н-18's QR code.
A refund gets a „СТОРНО ДОКУМЕНТ“ for exactly what went back. The thank-you
screen and "Моите поръчки" link to the same document as a page
(`/api/qr/receipt.php`). Stripe can't send this document itself: its receipts
have no unbroken numbering and no QR code. The code is
`public/api/qr/_lib/ereceipt.php`; the QR code is drawn by
`_lib/qrcode.php`, with no library.

**It is switched off** (`'mode' => 'off'` in
`public/api/qr/_lib/ereceipt-settings.php`, since 12.10.2026). The e-shop
rules are for sales made at a distance; guests here order and pay at the
table, so their fiscal receipt has to come from the till — Clock. The code
stays for now, unused, and its tests still run (in test mode). The privacy
policy says the payment page's e-mail is not kept; switching this on again
means changing that too.

`'test'` would issue documents only while Stripe runs on test keys, each
marked „ТЕСТ — НЕ Е ДАНЪЧЕН ДОКУМЕНТ“ and numbered apart from real ones.

**What `'live'` would need, if it ever applied:**
1. The accountant confirms that phone payments may be documented this way
   (Н-18's rules for e-shops: card payments at a distance, delivered
   electronically) instead of a fiscal receipt from Clock, and how tips are
   treated.
2. The shop is registered with НАП as an e-shop. Its number goes in
   `'eshop_number'`, the first field of the QR code.
3. The seller's details in the settings file are checked: name, ЕИК, VAT
   number (assumed `BG203389338`), address, and the tax groups (food and
   drinks `Б`, 20 %).
4. **The monthly audit file to НАП (by the 15th) is not built yet.** It is
   needed before going live, from this system or from a service such as
   Take a NAP.

Each document is e-mailed after the answer that issued it has gone back,
so neither Stripe nor the tablet waits for the mail. A send that fails is
tried again from the staff screen's poll, ten minutes apart, up to 4 times.
The guest's address is erased 3 days later, like names; the document stays.
`/api/php-check.php` shows the mode (`ereceipt_mode`).

## Fiscal receipts on the restaurant's own printer

Clock ruled (15–19.10.2026) that bills paid on the spot are the restaurant's
to collect **and to fiscalise**, without passing them through Clock's POS. So
every phone payment is printed as a fiscal receipt on a **fiscal printer kept
for phone payments**, by a small program in the restaurant: the bridge.

```
rayagarden.bg  ⇄  the bridge (a computer in the restaurant)  →  ErpNet.FP  →  the fiscal printer
```

- **The server** queues a receipt in the same transaction that records the
  payment (`public/api/qr/_lib/fiscal.php`, table `fiscal_docs`). A refund
  queues a reversal receipt with the sale's УНП and number, reason "refund",
  for exactly what went back.
- **The bridge** (`tools/fiscal-bridge/`, Node.js, no dependencies) asks
  `/api/qr/fiscal/claim.php` every 3 seconds, prints through
  [ErpNet.FP](https://github.com/erpnet/ErpNet.FP), and reports back to
  `/api/qr/fiscal/report.php`. It only makes outgoing connections. Its setup is
  in `tools/fiscal-bridge/README.md` (Bulgarian, for whoever installs it).
- **Exactly once on paper:**
  - ErpNet.FP's idempotent printing, with our task id;
  - the bridge's own journal;
  - when nobody knows whether a receipt printed, it stops at "Провери на
    касата", never printed again by itself.
- **„За касата“** shows each payment's receipt:
  - "Чака касата…" / "Печата се…" on its way;
  - "бон № …" once printed;
  - "Не се отпечата: …" with *Опитай пак*.
  A warning appears at the top when the bridge has gone quiet or the printer
  isn't ready. Anything can still be entered by hand ("Въведена ръчно ✓"),
  which stops it from printing.

- **Storno, command by command** (bridge 1.1.0): ErpNet.FP's own reversal
  receipt drops the payments and pays the storno in cash, which a Datecs
  refuses with no cash in the till (-111017). The bridge sends the printer's
  own commands through ErpNet.FP's `rawrequest` instead, with the card payment.
  On the real FP-700MX (13.11.2026) a card payment in a storno is refused
  (-112201): under Наредба Н-18 a storno is paid in cash only (Datecs). So the
  bridge reads the till (0x46), puts in only what is missing („служебно
  въведени“, never twice on a retry), and pays the storno in cash; the money
  goes back to the card through Stripe. `storno_payment` in
  `fiscal-settings.php` ('cash'; 'card' only for a printer that takes it).
  ⚠ Iva to confirm the cash records this makes.
- **A cancelled storno is a fiscal document.** A storno the printer opened and
  then cancelled prints as „АНУЛИРАН – НЕ СЕ ДЪЛЖИ ПЛАЩАНЕ“ under its own
  number and stays in the printer's journal. The bridge logs each one (event
  `annulled`, operations log `receipt_annulled`, with the number, amount, УНП
  and reason), keeping it in its journal until the server has it. A storno the
  printer refuses is not retried by itself (each try prints another): it stays
  failed until staff press „Опитай пак“.
- **ErpNet.FP over the network:** printer URI `bg.dt.x.isl.tcp://<ip>:4999`
  (the printer's interface set to LAN). ErpNet.FP looks for printers only
  when it starts, so a printer switched on later stays unseen: the bridge
  (1.2.0) then asks it to look again (`GET /service/detect`), at most once a
  minute. Tried on the mini PC 15.11.2026: started with the printer off, the
  printer is found only after a detect.
- **Task ids** carry the receipt's creation time, so a database started over
  or restored never reuses one ErpNet.FP still remembers (it would hand back
  the old receipt without printing).
- **Reports**: „За касата“ → "Касата за онлайн плащания" asks the bridge for
  the day's Z report, an X report, or a duplicate of the last receipt. A Z
  report is never printed while a receipt is still on its way. The day's Z
  report also prints by itself at 23:55 (`auto_z` in `fiscal-settings.php`,
  '' to switch it off) if a receipt was printed since the last one; receipts
  paid from then on wait for it and belong to the next fiscal day. If it
  fails, the screen says so and staff print it by hand.
- **Setup on the day**: `sudo ./install-linux.sh` on a Raspberry Pi / Linux
  (a service that starts on boot); `node bridge.mjs --check` tells what the
  bridge can and can't see, printing nothing.

### The operations log

Every order, line, cancellation, payment, refund, till tick, receipt and
report is written into `audit_log` by the database itself (triggers, schema
v14), so no code path can leave one out. The triggers refuse any change or
deletion, and the log holds no guests' names. Since schema v15 every row
also names its **operator** (code and name): the signed-in person, `9001`
"QR гост" for what a guest does on the phone, `9000` "Система" for Stripe's
webhook, the bridge and the clean-ups. Sign-ins (and failed ones),
sign-outs, settings, sold-out items and staff-account changes are in it
too. „История“ downloads it for an evening or a month ("журнал на
операциите"), with the operator columns.

### The registered version (Annex 29 т. 4, 20)

- **Version:** `QR_VERSION` in `_lib/core.php`. Raise it with every change
  to the sales part or the database; each needs a new declaration to НАП
  within 7 days.
- **Manifest and integrity:** `npm run build` writes
  `dist/api/qr/_manifest.json` (version, commit, SHA-256 of every file).
  The server checks the files against it every 5 minutes and whenever it
  changes; anything changed, missing or added outside a deploy is logged
  and shown in red on the staff screen and in „Система“. A development copy
  without a manifest says so.
- **No test mode:** `QR_SUPTO` = `on`. Stripe test keys then don't count,
  receipts and Clock run only live, and the test hooks are off. Switch it
  on when going live for real, with live Stripe keys and `QR_FISCAL_MODE` =
  `live`.
- **Menu changes** (the menu is `api/qr-menu.json`, changed by deploy) are
  logged item by item, and `menu_items` keeps each item's dates for НАП's
  nomenclature.
- **„Система“** in /admin (manager, auditor): the version, the integrity,
  every setting read-only.

### The log screen and НАП's tables (Annex 29 т. 16, 18)

For a manager or the auditor, in /admin:
- **„Журнал“**: the operations log, newest first, by period, operator and
  kind of action (`admin/audit.php`).
- **„Справки НАП“**: the tables of т. 18 on screen and as CSV, by period,
  fiscal printer (serial) and operator (`admin/nap.php`, `_lib/nap.php`):
  18.1 sales, 18.2 payments, 18.3 sale lines, 18.4 storno, 18.5
  cancellations, and the 18.9 nomenclatures (items, operations, payment
  types, site, workplace, operators, roles, rights). 18.6–18.8 (deliveries,
  stock) don't apply.

**The printer: Datecs FP-700MX** (replaces the FP-700X, same protocol; Datecs,
4.11.2026). ErpNet.FP's X driver accepts it; not yet tried on a real one. ⚠ Ask
the service to set **currency parameter 3**, with the latest firmware: amounts
then print in euro with no leva line, which Datecs says is the legal form after
8.8.2026. Names print up to 72 characters on three lines of 24; longer ones are
cut. The clock can't be set behind the last record in the printer's journal
(КЛЕН): a printer running ahead keeps refusing until real time catches up, and
past 5 minutes phone payments stop.

A sale is what has a УНП: an order paid on the phone, or a bill. Prices
include VAT; the tables split it by the tax group's rate (`vat_rates` in
`fiscal-settings.php`). Amounts are in euro. ⚠ Before registering: fill in
the site's code and address in `fiscal-settings.php` (`site_code`,
`site_address`), and the items' dates (first configured, last changed,
deactivated) are still empty until menu changes are logged.

### No sale the printer can't take (Annex 29 т. 5 and 8)

With the fiscal mode on and guests paying on the phone, a sale is opened
and paid only while the printer is ready: the bridge heard from within 90
seconds, the printer reporting no error, and its clock within 5 minutes of
the right time.
- **Pay on the phone:** ordering stops (the menu says "the receipt printer
  isn't ready, please ask a waiter"; `state.php` `reason: "printer"`), and
  starts again by itself.
- **Pay at the end:** orders onto a bill already open go on; a new bill
  and paying from the phone wait (`409 printer_not_ready`).
- The staff screen shows a red line across the top while this lasts.
- Pay-staff evenings, and the fiscal mode off: nothing waits.

**The printer's clock** follows the bridge computer's (kept right by its
operating system): the bridge sets it when it starts, at least once a day,
and whenever it's over 30 seconds off (ErpNet.FP `POST /printers/{id}/datetime`).
If the printer refuses (some only take a new time after the Z report),
„За касата“ says how far off it is; past 5 minutes, phone payments stop.
„За касата“ also warns when the bridge computer's clock is over a minute
from the website's.

### The УНП (unique sale number)

`<printer serial>-<operator code>-<7 digits>`, given **when the sale is
entered** (Annex 29 т. 9): when the order is placed on a "pay on the phone"
evening, when the table's bill opens on a "pay at the end" evening (every
payment from that bill carries the bill's УНП). One sequence per printer
(`usn_counters`). The operator code is `9001`: guests enter the sales. It is
given only when the fiscal mode is on and the bridge has reported its
printer within the last 2 hours (with the readiness check above, it always
has); a sale entered before the fiscal mode was switched on gets it when
the bridge claims it. It's shown on the order card and the bill in /admin.
"Pay staff" evenings get none (the sale is Clock's). ⚠ To check on the real
printer: that it takes the same УНП on several receipts of one bill.

⚠ **Open before going live:** the accountant's answers in
`FISCAL-QUESTIONS-BG.md`, above all whether this makes our system "СУПТО"
under Наредба Н-18 (Annex 29: УНП, audit log, НАП export, registration).
The tax groups and the tip line are in `public/api/qr/_lib/fiscal-settings.php`
and wait for them too.

### Settings

| Secret | What |
| --- | --- |
| `QR_FISCAL_MODE` | `test` (only Stripe test payments are printed), `live` (only real ones), or `off` |
| `QR_FISCAL_BRIDGE_TOKEN` | the bridge's key, 32+ characters (`openssl rand -hex 32`); the same value as `RAYA_BRIDGE_KEY` on the bridge |

`php-check.php` shows `fiscal_mode` and `fiscal_bridge_key_set`.

### Test first

1. Ask the service company for the printer's training mode, if it has one.
   ErpNet.FP and the bridge go on the computer in the restaurant
   (`tools/fiscal-bridge/README.md`).
2. Secrets: `QR_FISCAL_MODE` = `test`, `QR_FISCAL_BRIDGE_TOKEN` = a new key.
   Deploy.
3. Pay a test order (Stripe's `4242 4242 4242 4242`): the receipt prints within
   a few seconds, and „За касата“ shows "бон № …".
4. Take a line off with "Няма": a reversal receipt prints for it.

## The end-of-day transfer to Clock

Our sales have to be in the restaurant's turnover in Clock (the condition for
two СУПТО in one site). Each morning at 04:00 (`transfer_hour` in
`public/api/qr/_lib/clock-settings.php`) the previous evening's card sales go
to Clock, as its EOD Guide describes: one folio per bill on one company, its
lines, the payment („Продажба чрез ФУ с ИН …“), closed without a document type.
The bill and the УНП are in each charge's `print_text`.

They go to a **separate POS account** with no fiscal policy and no devices, so
nothing can print on the restaurant's printer. Staff do nothing in Clock.

- **The polls start it**, the bridge's above all, since it runs all night.
- **Only printed sales go.** A receipt not out yet holds its sale back; one
  entered by hand in Clock never goes.
- **A day in Clock is a Z report.** A sale counts for its fiscal day: paid from
  the automatic Z report (23:55, `auto_z` in `fiscal-settings.php`) on, it is the
  next day's and goes a morning later.
- **A refund on the sale's own fiscal day** is taken off: Clock gets the day's
  result. A sale refunded in full that day sends nothing.
- **A refund on a later day** is a folio of its own in that day's transfer, with
  negative lines and a negative payment, whether or not its sale has gone yet.
- **A sale that could not get through** shows Clock's reason on „За касата“,
  with *Опитай пак*.
- Off unless receipts are on (`QR_FISCAL_MODE`): Clock only hears of fiscalised
  sales.

Before going live, on the live EOD POS account (ask Clock to activate it):
1. a charge template for food and one for drinks, their ids in `clock-settings.php`;
2. tax settings identical to the PMS account;
3. Auto Revenue Date Offset 6 (the most Clock offers), so a transfer before
   06:00 counts for the evening before: two hours' margin after 04:00.
   **Done 13.11.2026** on „Sveta Gora QR menu EOD“ (POS account 16596): tax
   mode „Данъкът се включва в цените, закръгляне – на тотала“ and label ДДС, as
   „Ресторант RAYA GARDEN“; currency EUR; offset 6; no document type on close;
   no printers; charge templates „QR меню – храна“ 1520748 and „QR меню –
   напитки“ 1520749 (20%, floating price). Still to do: the integration in
   AppConnector and its API user, when the transfer is to start.
   ⚠ This is what puts a sale on the right day: Clock ignored `service_date`,
   `revenue_date` and `preffered_revenue_date` in the sandbox (4.11.2026) and
   booked the day it arrived, so a transfer after the offset hour lands a day late;
4. the integration on in AppConnector, which gives the API user and URL for
   `QR_CLOCK_*`; a company for `QR_CLOCK_COMPANY_ID`.

**Certification: passed on 12.11.2026** (folios 36–38 in POS DEMO; next steps in
`CLOCK-CERTIFICATION-BG.md`). Clock tests only this transfer, with a
few simulated bills in the sandbox (POS DEMO, 16516; `QR_CLOCK_CURRENCY` = `BGN`).
`npm run qr:clock-demo` runs it step by step against the sandbox (needs
`~/.raya-clock-sandbox.env`); the brief is `CLOCK-CERTIFICATION-BG.md`. Real runs
through this code passed on 4 and 5.11.2026: closed at balance 0, no document type,
20% VAT, a refund netted and one as its own folio (folios 24–26 and 28–33).

### Settings

| Secret | What |
| --- | --- |
| `QR_CLOCK_MODE` | `test` (only Stripe test payments go), `live` (only real ones), or `off` |
| `QR_CLOCK_BASE_URL` | `https://<region>.clock-software.com/base_api/<subscription>/<the EOD POS account>` |
| `QR_CLOCK_API_USER`, `QR_CLOCK_API_KEY` | that account's API user and key |
| `QR_CLOCK_COMPANY_ID` | the company the folios are made on |
| `QR_CLOCK_CURRENCY` | only if the account is not in EUR (Clock's sandbox is BGN only) |

`php-check.php` shows `clock_mode`, `clock_configured`, `clock_templates` and
`curl_reaches_clock`.

**To turn it off:** `QR_CLOCK_MODE` = `off`, and deploy. New sales are then not
queued for Clock, so they'd have to reach its turnover another way.

The code is `public/api/qr/_lib/clock.php`; the reasons are in DECISIONS.md.

## Staff accounts

Each person has a code (4 digits, `0001`–`8999`), at least two names as on
their ID, their own password (at least 8 characters) and roles, each with
the dates it's held (Наредба Н-18, Annex 29 т. 6–7):

| Role | May |
| --- | --- |
| Сервитьор | the service: orders, bills, „За касата“, pause, sold-out, waiters, history, the printer's reports |
| Управител | also „Вечерта“ (window, tables, payment mode), the monthly e-mail address, „Персонал“ |
| Проверяващ | reads everything, changes nothing (for НАП's inspectors) |

**The first time:** sign in at /admin with the shared password and no code
(it only works while no manager exists), open „Персонал“, make the first
manager account. From then on the shared password is refused and its
sessions end; everyone signs in with their code.

Nothing is deleted: someone who leaves is made inactive (signed out at
once), a role that ends gets its end date. A new password signs the person
out everywhere. The last manager can't be made inactive or lose the role.
Every change is in the operations log with the manager who made it.

## Printing the cards

`docs/qr-ordering/print/table-card-a6.pdf` is an A6 card (105 × 148 mm). Print
it at 100 % ("actual size").

- **Every card has the same code.** Staff write the table number in the box on
  the day.
- **Numbered cards:** run `npm run qr:print -- --tables 40`.
- **Bare code:** `raya-menu-qr.pdf` (the code alone on a 100 × 100 mm page,
  vector) or `raya-menu-qr.svg`, for any other design. Keep it at least
  2.5 cm wide, dark on light, with the white margin around it.

## Changing the menu

Edit `public/api/qr-menu.json`, raise its `version`, and deploy. The pages and
the API use the same file, and the API takes every price from it, never from
the phone.

- **If a guest's open page is out of date** when they order, they see exactly
  what changed and nothing is sent until they check it again.
- **Old orders** keep the names and prices they were placed with.
- **On the night,** staff mark items sold out in **Изчерпани**, with no deploy
  needed.
- **The website's menu** (`site/src/*-full.json`) has to say the same price and
  portion: change both, or the build stops and names the difference.
- **Kitchen or bar.** Every category has `"station": "kitchen"` or `"bar"`:
  where its items are made, and so which staff screen they go to. A new
  category needs one (anything else counts as kitchen).
- **Sizes and choices.** An item with several `variants` (50 ml / 100 ml)
  shows a button for each; `bg` is the label in Bulgarian, with Cyrillic
  units (`"100 мл"`). The spirits' 100 ml is twice the 50 ml price; change
  any one of them in the file. `choices` (the Coca-Cola drinks, the fresh
  juice's fruit) are picked after tapping Добави and cost the same.

## Running the checks

```bash
npm run test:qr            # API: 126 tests, most of them paying against a fake Stripe and a fake Clock (needs php with pdo_sqlite;
                           # zbarimg, from zbar-tools, reads the e-receipt's QR code back where it is installed)
npm run build && npm run test:qr:e2e   # browser: guest and staff pages, 25 tests
composer install && npm run qr:php-check   # the PHP still parses on 7.3
```

| Setting | Where | Default |
| --- | --- | --- |
| `admin_password_hash` | `raya-qr-config.php` | none: sign-in shows "Паролата не е настроена" |
| `stripe_secret_key` | `raya-qr-config.php` | none: paying on the phone can't be switched on |
| `stripe_webhook_secret` | `raya-qr-config.php` | none: the same |
| `public_url` | `raya-qr-config.php` | `https://rayagarden.bg`, where Stripe sends the guest back |
| `data_dir` | `raya-qr-config.php` | `<above web root>/raya-qr-data` |
| `RAYA_QR_CONFIG` | environment | the path to the config file, if it isn't above the web root |
| `RAYA_QR_DATA_DIR` | environment | overrides `data_dir` |
| `RAYA_QR_TEST` | environment | **never on the live site.** Lets tests set the clock and use a fake Stripe (`RAYA_QR_STRIPE_API`). |

## Limits worth knowing

- **Orders per table:** 5 per 5 minutes. **Orders per network address:** 60
  per 5 minutes; a whole terrace on the venue Wi-Fi counts as one address.
  Both reset by themselves.
- **Staff sign-in:** after 10 wrong passwords from one address within
  15 minutes, that address has to wait. A sign-in lasts 16 hours on that
  device.
- **The staff page asks for news every 4 seconds.** After a lost connection
  it catches up on everything it missed, including changes made on another
  tablet.
- **Four "per 100 g" Wagyu items** are shown but not orderable online. They
  are ordered from the waiter.
- **Stripe's fees** are about 1.5 % + €0.25 per EU card, and more for non-EU
  cards. On a €3 coffee that is about 10 %, so one order per round is cheaper.
  Check Stripe's current prices for Bulgaria.
