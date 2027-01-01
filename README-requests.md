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
   → mail to the hotel                Formspree, then SMTP, then the host's mail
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

## Mail

Three ways, tried in this order until one accepts:

1. **Formspree**, as on the previous website: two forms, whose addresses are in
   `intake.php`. Where they deliver is set in the Formspree dashboard. The plan
   has a monthly limit; a request above it is refused there and goes on to 2.
2. **A mailbox of ours over SMTP**, if `raya-mailer-config.php` exists above the
   web root. Recommended: no limit and no third party.

   ```php
   <?php
   return [
       'host' => 'mail.rayagarden.bg', 'port' => 465, 'secure' => 'ssl',  // or 587 and 'tls'
       'username' => 'no-reply@rayagarden.bg', 'password' => '…',
       'from_email' => 'no-reply@rayagarden.bg', 'from_name' => 'RAYA Garden',
   ];
   ```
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
