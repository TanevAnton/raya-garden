# The wedding calculator

**/svatben-konfigurator**: four steps (date and guests, menu, extras, review), a
running estimate, and an enquiry at the end. It takes no payment and keeps no
date, and says so.

What happens to the enquiry after that is the same as for every other form:
stored in the team's list, mailed to the hotel, and only then "Получихме
запитването ви" with a number such as `RG-WD-20270104-7KQ4`. See
[README-requests.md](README-requests.md).

## Where things are

| What | File |
| --- | --- |
| The page | `site/src/planner.js`, `site/src/planner.css` |
| What the page shows: menus, prices, extras, conditions, in three languages | `site/src/wedding.json` |
| What the server counts with, and the words of the mail | `public/api/wedding-offer.json` |
| The rules of the price | `public/api/_lib/quote.php` |
| The endpoint | `public/api/wedding-enquiry.php` |
| Checks | `site/tests/wedding.test.mjs` |

## Changing a price, a menu or a condition

Change it in **both** JSON files, and give both the same new `version`: the mail
says which version an enquiry was priced with. In `wedding.json` prices are whole
euros, in `wedding-offer.json` cents. The first test compares the two files, and
the deploy stops if they say different things.

The server works the whole estimate out again and ignores any sum a browser sends.
The receipt shows the server's figure.

## The rules of the price

- 105 € a person from 60 standard menus, 115 € below. 35 € for a child up to 12.
- At most 150 guests (`max`, `maxGuests`).
- The ritual is charged per guest, and its place brings its own rent:

  | Place | Charged as well |
  | --- | --- |
  | Panoramic terrace | terrace 250 € |
  | Summer garden | lawn 400 € and the marquee at 150 € an hour; the hours are required |

  The spaces the chosen place does not use cannot be added. Without the ritual,
  the terrace, the lawn and the marquee can each be taken on their own.
- One champagne at most, charged by the glass (`upgradeCovers`), because children
  do not drink it.
- Extra services come in three kinds: with a price (the cake, per guest, in the
  sum), "from" a price (rooms, not in the sum), without one (decoration, "По
  договаряне", not in the sum).

`menuUpgradesEnabled` is `false`: twelve proposed dishes with no approved price are
kept in `wedding-offer.json` and shown nowhere. To offer one, give it a
`priceCents`, switch this on and add it to the page.

## Open questions for the hotel

1. **Do children count toward the 60?** The offer does not say. Until it is
   decided, 59 adults and one child see a range, 105 to 115 € a person. When it is,
   set `thresholdBasis` in `wedding-offer.json` (`confirmed: true`, `value`
   `standard_menu_guests` or `combined_guests`) and the same rule in `update()` in
   `planner.js`.
2. **Different menus for different guests** are not offered. A couple who wants
   that writes it under "Други желания".

## Is it working?

https://rayagarden.bg/api/wedding-enquiry.php?selftest=1 says whether this server
can run it and read the prices. https://rayagarden.bg/api/php-check.php re-reads
every file with the server's own PHP and names a syntax error, if there is one.

| Answer | Meaning |
| --- | --- |
| `{"ok":true,"reference":"RG-WD-…","stored":true,"notified":true}` | In the list, and a mail service took the message |
| `"notified":false` | In the list, the mail did not go; it is tried again |
| `422 validation` | `fields` names what was wrong |
| `429 rate-limited` | More than ten in an hour from one connection |
| `502 send-failed` | Neither stored nor mailed; the guest is asked to call |

**A test enquiry on the live site is a real one:** it lands in the hotel's list
and mailbox. Write ТЕСТ as the name, and erase it in `/requests/` afterwards. On
your own computer (`npm run preview`) nothing leaves.
