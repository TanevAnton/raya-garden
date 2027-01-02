<?php
// Wedding-enquiry endpoint for /svatben-konfigurator.
//
// Accepts the configuration as JSON, validates every field and option id
// against public/api/wedding-offer.json and recalculates the estimate here:
// amounts a browser sends are ignored. Storing the enquiry, telling the hotel
// and answering the guest are the same as for every other form on the site
// (_lib/intake.php). The answer carries the server's own estimate, and that
// is the sum the receipt shows.
//
// Pages opened before the September redesign send the same fields without a
// request id; they keep working.
//
// ⚠ The production host runs PHP 7.3 (FPM). Keep this file parseable there:
//   no typed properties, no arrow functions (fn() =>), no `never`/`mixed`
//   types, no `?->`, no str_contains(). /api/php-check.php reports the host's
//   version and re-parses these files on it.

declare(strict_types=1);

define('RAYA_ENQUIRY', true);

require __DIR__ . '/_lib/intake.php';
require __DIR__ . '/_lib/quote.php';

const RAYA_MAX_BODY_BYTES = 64 * 1024;

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && isset($_GET['selftest'])) {
    // Health check: can this host run the endpoint? Abilities only: nothing
    // here reveals credentials, configured values or any enquiry.
    raya_respond(200, ['ok' => true, 'selftest' => raya_selftest() + [
        'offer_config_readable' => is_readable(__DIR__ . '/wedding-offer.json'),
    ]]);
}

$input = raya_read(RAYA_MAX_BODY_BYTES);

try {
    $offer = raya_load_offer();
} catch (Throwable $e) {
    raya_log('-', 'offer config unreadable: ' . $e->getMessage());
    raya_respond(500, ['ok' => false, 'error' => 'server-error']);
}

[$data, $errors] = raya_validate($input, $offer);
if ($errors) {
    raya_respond(422, ['ok' => false, 'error' => 'validation', 'fields' => $errors]);
}

$quote = raya_build_quote($data, $offer);
$estimate = $quote['isRange']
    ? raya_money($quote['minTotalCents']) . ' – ' . raya_money($quote['maxTotalCents'])
    : raya_money($quote['maxTotalCents']);
$when = $data['dateMode'] === 'date'
    ? raya_day_bg($data['date'])
    : ($data['period'] !== '' ? $data['period'] : 'без избрана дата');
$guests = $data['standardGuests'] + $data['children'];
$contact = ['name' => $data['name'], 'phone' => $data['phone'], 'email' => $data['email']];

// For the staff's list: the sections of the mail without their headings, and
// without what is true of every enquiry.
$rows = [];
foreach (raya_summary_blocks($data, $offer, $quote, '', '') as $i => $block) {
    foreach ($i === 0 || $block[0] === 'Контакт' ? [] : $block[1] as $row) {
        if ($row[0] !== 'Валидност' && $row[0] !== 'Статус') {
            $rows[] = $row;
        }
    }
}
foreach ([['Съобщение', $data['message']], ['Други желания', $data['otherWishes']]] as $row) {
    if ($row[1] !== '') {
        $rows[] = $row;
    }
}

raya_submit([
    'request' => raya_request_id($input), 'type' => 'wedding', 'lang' => $data['lang'], 'page' => raya_page($input), 'contact' => $contact,
    'day' => $data['date'], 'title' => 'Сватба, ' . $when . ', ' . $guests . ' гости, ' . $estimate, 'rows' => $rows,
    'details' => ['date' => $data['date'], 'period' => $data['period'], 'guests' => $guests],
    'answer' => ['estimate' => ['minCents' => $quote['minTotalCents'], 'maxCents' => $quote['maxTotalCents']]],
    'automatic' => raya_looks_automatic($input, $data['message'] . ' ' . $data['otherWishes'] . ' ' . $data['name']),
], function (string $reference, string $sentAt) use ($data, $offer, $quote, $when, $estimate) {
    $blocks = raya_summary_blocks($data, $offer, $quote, $reference, $sentAt);
    return [
        'form' => 'wedding',
        'subject' => 'Ново сватбено запитване | ' . $when . ' | ' . $data['name'] . ' | ' . $reference,
        'text' => raya_render_text($blocks),
        'html' => raya_render_html($blocks),
        'fields' => [
            'date' => $when,
            'guests' => $data['standardGuests'] . ' стандартно меню + ' . $data['children'] . ' детски',
            'estimate' => $estimate,
            'offer_version' => $offer['version'],
        ],
    ];
});
