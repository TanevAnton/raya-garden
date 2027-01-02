<?php
// The pages report here that they were opened, and what the guest did next, so
// the hotel can count visits without cookies (_lib/visits.php says how).
//
//   POST {what:'page', path, lang, from, tags:{source,medium,campaign}, ad, agreed}
//   POST {what:'call'|'viber'|'mail'|'search', path}
//   POST {what:'booking', number, value}      a room booked in Clock's window, in euro
//   POST {what:'yes'|'no'}            the answer about cookies
//
// Nobody waits for the answer, and it says nothing.
//
// ⚠ PHP 7.3 on the production host — see _lib/intake.php.

declare(strict_types=1);

define('RAYA_ENQUIRY', true);
require __DIR__ . '/_lib/intake.php';

header('X-Robots-Tag: noindex, nofollow');

$input = raya_read(2 * 1024);
$what = $input['what'] ?? '';
$path = $input['path'] ?? '/';
$path = is_string($path) && preg_match('#^/[A-Za-z0-9/_-]{0,80}$#', $path) ? $path : '/404';

if ($what === 'page') {
    raya_count_page([
        'path' => $path,
        'lang' => raya_language($input),
        'from' => is_string($input['from'] ?? null) ? $input['from'] : '',
        'tags' => is_array($input['tags'] ?? null) ? $input['tags'] : [],
        'ad' => is_string($input['ad'] ?? null) ? $input['ad'] : '',
        'agreed' => is_bool($input['agreed'] ?? null) ? $input['agreed'] : null,
    ]);
} elseif (in_array($what, ['call', 'viber', 'mail', 'search'], true)) {
    raya_count_deed($what, $path);
} elseif ($what === 'booking') {
    $value = $input['value'] ?? 0;
    raya_count_deed('booking', '', [
        'number' => raya_line($input['number'] ?? '', 120),
        'value' => is_numeric($value) && $value > 0 && $value < 20000 ? (int) round((float) $value) : 0,
    ]);
} elseif ($what === 'yes' || $what === 'no') {
    raya_count_deed($what);
} else {
    raya_respond(400, ['ok' => false, 'error' => 'bad-request']);
}
http_response_code(204);
