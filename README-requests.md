# Requests from guests

What happens between "Изпрати" and the hotel. Five kinds of form end here: a
table, a celebration or company event, a group stay, a wine tasting, a message.
The wedding calculator has an endpoint of its own with the same rules
(README-wedding-enquiry.md). A normal room booking does not pass through here at
all: Clock PMS+ takes it.

```
form on the page (site/src/forms.js, requests.js)
   → POST /api/enquiry.php            checks everything again, in PHP
   → raya-enquiries/requests.sqlite   stored, above the web root
   → mail to the hotel                our mailbox, Formspree, the host's mail
   → "Получихме заявката ви", with a number such as RG-270104-7KQ4
```

**The guest reads "received" only after the request was stored or a mail service
took it.** The page never says "booked" or "confirmed": that is for the team to
say. If the server does not answer, the form says so, keeps what was typed and
shows the phone number. Sending again does not make a second request.

## The team's list

https://rayagarden.bg/requests/ — the same password as `/admin`. New requests
come up by themselves. Each can be marked (new, contacted, confirmed, declined),
given a note, answered with a ready text in the guest's language, or erased for
good when a guest asks for it. Nothing is sent to a guest from there by itself:
the ready answer opens in the mail program, Viber or the clipboard.

The password is `admin_password_hash` in `raya-qr-config.php` above the web root
(the deploy writes it from the secret `QR_ADMIN_PASSWORD`). For a separate one,
put `requests_password_hash` into `raya-site-config.php`:

```bash
php -r 'echo password_hash(readline("Password: "), PASSWORD_DEFAULT), "\n";'
```

Requests are erased by themselves after 365 days, as the privacy policy says
(`RAYA_KEEP_DAYS` in `public/api/_lib/intake.php`; change both together).

## How many people came

https://rayagarden.bg/requests/#visits, the second screen of the same page. Visits,
calls and messages, requests, room bookings with their value, for 7 or 30 days, 3 or
12 months; where the guests came from, down to the campaign of each ad
(`utm_campaign`); the pages they opened. Counted from the first day of the website
of January 2027.

It is our own count, so every guest is in it, also those who refuse cookies and
whom Google and Meta cannot see:

```
site/src/count.js              the page says it was opened, or that the phone number,
                               Viber, the e-mail or the room search was tapped
   → POST /api/count.php       answers nothing, and no guest waits for it
   → raya-enquiries/visits.sqlite   sums per day, above the web root
public/api/_lib/visits.php     the rules; its first lines say what is kept
```

- Nothing is stored in the guest's browser. One visit ends after half an hour
  without a page; a guest who comes back from another ad is a new visit.
- For the running day the server keeps a fingerprint of address and browser, made
  with a key that is thrown away with it the next day. That is how three taps on
  the phone number stay one call, and how a request is put down to an ad.
- A request is counted by the server when it stores it, a booking once by its number.
- Robots are left out, and browsers that send Global Privacy Control or Do Not
  Track. The menu for ordering from the table is not counted at all.
- To see a link of ours as a source of its own, add `?utm_source=…&utm_medium=…` to
  it. `utm_source=google&utm_medium=profile` is shown as the Google Maps profile.

## Mail

Three ways, tried in this order until one accepts:

1. **A mailbox of ours**, if `raya-mailer-config.php` exists above the web root, in
   the folder that holds `raya-qr-config.php`. Recommended: no monthly limit, and no
   other company sees what the guest wrote. The address and the password are enough:

   ```php
   <?php
   return ['username' => 'no-reply@rayagarden.bg', 'password' => '…'];
   ```
   The server is found by itself (`RAYA_MAIL_SERVERS` in `intake.php`). With a mailbox
   elsewhere add `host`, `port`, `secure` (`ssl`, `tls` or `none`) and, if it differs,
   `from_email`. Under the list, the staff's page says whether the mailbox takes the
   mail or refuses it. With a `host`, the ordering system's monthly report uses the same
   mailbox; without one it goes as before.
2. **Formspree**, as on the previous website, while there is no such mailbox or when it
   fails: two forms, whose addresses are in `intake.php`. Where they deliver is set in
   the Formspree dashboard. The plan has a monthly limit; a request above it is refused
   there and goes on to 3.
3. **The host's own mail()**.

If all three fail, the request is still in the list, marked „Имейлът … още не е
тръгнал“. It is tried again with the next request and while somebody has the list
open, up to eight times in three days. Only a request that could neither be stored
nor sent is refused, and the guest is told.

**Mail leaves only from rayagarden.bg.** On any other address (a staging copy,
somebody's computer) it is written to `raya-enquiries/outbox/` instead, so a test
cannot land in the hotel's mailbox.

## Settings

All optional. `RAYA_<NAME>` in the environment, or `<name>` in
`raya-site-config.php` above the web root (a PHP file that returns an array):

| Name | |
| --- | --- |
| `enquiry_data` | another folder for the list |
| `mail` | `live` or `store`, instead of deciding by the address |
| `formspree_contact`, `formspree_wedding` | other Formspree forms; `off` skips them |
| `php_mail` | `off` never uses the host's mail() |
| `requests_password_hash` | a password of its own for the list |

## Protection

- Checked again on the server: dates in the past, more guests than fit, unknown
  dishes, lengths, the phone, the consent.
- Robots: a hidden field, a form sent in under two seconds, ten requests an hour
  from one connection. Three or more links make a request "suspicious": kept in
  the list, not mailed.
- Only from our own pages (the `Origin` header), as JSON, at most 16 KB.
- The log holds the number of a request and the fault, never a name or a phone.
  The IP address is kept as a fingerprint for an hour.

## Is it working?

https://rayagarden.bg/api/enquiry.php?selftest=1 answers whether the folder can
be written, which mail ways are set up and whether mail is live, without any data
of guests or secrets. https://rayagarden.bg/api/php-check.php says whether this
server's PHP can read each file.

`npm run test:site` covers all of this. The host runs PHP 7.3: no arrow functions,
typed properties, `?->` or `str_contains()`.
