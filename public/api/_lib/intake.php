<?php
// What every form on the site shares on the server: reading the request,
// keeping robots out, storing it under a number, and telling the hotel.
//
// A guest reads "we have your request" only after this file has stored it or
// handed it to a mail service that accepted it. Which of the two happened is
// in the answer: 'stored' and 'notified'.
//
// Stored: one SQLite file ABOVE the web root, next to the ordering system's
//   (../raya-enquiries/requests.sqlite). The staff see it at /requests.
// Told:   the mailbox in raya-mailer-config.php, once there is one; until
//   then, or if it fails, Formspree as on the previous website; then the
//   host's own mail.
//
// Only the real site writes to the hotel. On any other host name (a staging
// copy, somebody's computer) the message goes to a folder instead, so a test
// can never end up in the hotel's mailbox. See raya_mail_is_live().
//
// Nothing here is a secret. Optional settings are environment variables or
// raya-site-config.php above the web root; README-requests.md lists them.
//
// ⚠ The production host runs PHP 7.3 (FPM): no typed properties, no arrow
//   functions, no `?->`, no str_contains(). /api/php-check.php re-parses this
//   file there.

declare(strict_types=1);

if (!defined('RAYA_ENQUIRY')) {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/smtp.php';
require_once __DIR__ . '/visits.php';

const RAYA_RECIPIENT = 'hotel@svetagora.bg';
const RAYA_SENDER = 'no-reply@rayagarden.bg';
// Where a mailbox at this host takes mail (help.superhosting.bg): the first two
// as for a mail program, the third as for a script on the same server.
const RAYA_MAIL_SERVERS = 'mail.rayagarden.bg:465:ssl,mail.rayagarden.bg:587:tls,rayagarden.bg:25:none';
// The two forms in the site's Formspree account. Not secrets: the address
// they deliver to is set on the form itself, in the Formspree dashboard.
const RAYA_FORMSPREE = [
    'contact' => 'https://formspree.io/f/mvzlnlav',
    'wedding' => 'https://formspree.io/f/xvkovrvg',
];
const RAYA_PER_HOUR = 10;           // requests from one connection; a mobile operator puts many guests on one
const RAYA_MIN_FILL_SECONDS = 2;    // faster than this is a robot; a second request in one visit comes filled in already
const RAYA_KEEP_DAYS = 365;         // as the privacy policy says
const RAYA_SPAM_PER_DAY = 200;      // kept for checking, then no more

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function raya_respond(int $status, array $payload)
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Enough to find a fault, and nothing about the guest. */
function raya_log(string $reference, string $message)
{
    error_log('[raya-requests] ' . $reference . ' ' . $message);
}

// ── settings ─────────────────────────────────────────────────────────

/** The folder that holds the web root: the deploy never touches it. */
function raya_above(): string
{
    $docRoot = isset($_SERVER['DOCUMENT_ROOT']) ? rtrim((string) $_SERVER['DOCUMENT_ROOT'], '/') : '';
    return $docRoot !== '' ? dirname($docRoot) : dirname(__DIR__, 3);
}

/** A setting: the environment first, then raya-site-config.php, then ''. */
function raya_setting(string $name): string
{
    static $file = null;
    $env = getenv('RAYA_' . strtoupper($name));
    if (is_string($env) && $env !== '') {
        return $env;
    }
    if ($file === null) {
        $file = [];
        // The staging build leaves this one beside us; see site/build.mjs.
        foreach ([__DIR__ . '/site-mode.php', raya_above() . '/raya-site-config.php'] as $path) {
            if (is_readable($path)) {
                $loaded = include $path;
                $file += is_array($loaded) ? $loaded : [];
            }
        }
    }
    return isset($file[$name]) ? (string) $file[$name] : '';
}

/**
 * Whether mail really leaves. Only on the site's own name, or where somebody
 * has set RAYA_MAIL=live on purpose.
 */
function raya_mail_is_live(): bool
{
    $mode = raya_setting('mail');
    if ($mode !== '') {
        return $mode === 'live';
    }
    $host = strtolower(preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
    return $host === 'rayagarden.bg' || $host === 'www.rayagarden.bg';
}

// ── text ─────────────────────────────────────────────────────────────

// mbstring is not guaranteed on shared hosting, and a missing mb_* call is a
// fatal error. quote.php has the same stand-ins; whoever loads first wins.
if (!function_exists('mb_substr')) {
    function mb_substr($string, $start, $length = null, $encoding = null)
    {
        $chars = preg_split('//u', $string, -1, PREG_SPLIT_NO_EMPTY);
        return is_array($chars) ? implode('', array_slice($chars, $start, $length)) : substr($string, $start, $length === null ? PHP_INT_MAX : $length);
    }
}
if (!function_exists('mb_strlen')) {
    function mb_strlen($string, $encoding = null)
    {
        return preg_match_all('/./us', $string) ?: 0;
    }
}

/** One line of typed text: control characters out, spaces tidied, cut to $max. */
function raya_line($value, int $max): string
{
    return trim(preg_replace('/\s+/u', ' ', raya_text($value, $max)) ?? '');
}

/** Typed text that may have line breaks. */
function raya_text($value, int $max): string
{
    if (!is_string($value)) {
        return '';
    }
    $value = str_replace(["\r\n", "\r"], "\n", $value);
    $value = trim(preg_replace('/[^\P{C}\n]+/u', '', $value) ?? '');
    return mb_substr($value, 0, $max, 'UTF-8');
}

/** A whole number from $min to $max, or null. */
function raya_number($value, int $min, int $max)
{
    if (is_string($value) && preg_match('/^\d{1,6}$/', trim($value))) {
        $value = (int) trim($value);
    }
    return is_int($value) && $value >= $min && $value <= $max ? $value : null;
}

function raya_now(): DateTimeImmutable
{
    return new DateTimeImmutable('now', new DateTimeZone('Europe/Sofia'));
}

/** A real calendar day as YYYY-MM-DD, or ''. */
function raya_day($value): string
{
    if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
        return '';
    }
    $day = DateTimeImmutable::createFromFormat('!Y-m-d', $value, new DateTimeZone('Europe/Sofia'));
    return $day && $day->format('Y-m-d') === $value ? $value : '';
}

/** „понеделник, 4 януари 2027 г.“ The weekday is where a wrong date shows. */
function raya_day_bg(string $day): string
{
    $d = new DateTimeImmutable($day, new DateTimeZone('Europe/Sofia'));
    $week = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'];
    $month = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
    return $week[(int) $d->format('w')] . ', ' . $d->format('j') . ' ' . $month[(int) $d->format('n') - 1] . ' ' . $d->format('Y') . ' г.';
}

// ── the request ──────────────────────────────────────────────────────

/** Is this POST from one of our own pages? Browsers always name the origin. */
function raya_same_origin(): bool
{
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin === '') {
        return ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') === 'same-origin';
    }
    $host = parse_url($origin, PHP_URL_HOST);
    $port = parse_url($origin, PHP_URL_PORT);
    return is_string($host) && strtolower($host . ($port ? ':' . $port : '')) === strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
}

/** The posted JSON, or an answer that says what was wrong with it. */
function raya_read(int $maxBytes): array
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        header('Allow: POST');
        raya_respond(405, ['ok' => false, 'error' => 'method-not-allowed']);
    }
    if (!raya_same_origin()) {
        raya_respond(403, ['ok' => false, 'error' => 'origin']);
    }
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $maxBytes) {
        raya_respond(413, ['ok' => false, 'error' => 'too-large']);
    }
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if (!is_string($raw) || $raw === '' || strlen($raw) > $maxBytes) {
        raya_respond(400, ['ok' => false, 'error' => 'bad-request']);
    }
    $input = json_decode($raw, true, 12);
    if (!is_array($input)) {
        raya_respond(400, ['ok' => false, 'error' => 'bad-json']);
    }
    return $input;
}

/**
 * A filled-in hidden field or a form sent within seconds of opening: almost
 * surely a robot. Such a request is kept and marked, never dropped without a
 * trace, because a browser add-on may have filled the hidden field for a
 * real guest.
 */
function raya_looks_automatic(array $input, string $text = ''): bool
{
    $hidden = $input['website'] ?? '';
    if (!is_string($hidden) || trim($hidden) !== '') {
        return true;
    }
    $elapsed = $input['elapsed'] ?? $input['elapsedSeconds'] ?? null;
    if (is_numeric($elapsed) && (float) $elapsed < RAYA_MIN_FILL_SECONDS) {
        return true;
    }
    return preg_match_all('#https?://|www\.#i', $text) > 2;
}

/** Name, phone, email and consent: what $errors says is missing or wrong. */
function raya_contact(array $input, array &$errors, bool $phoneRequired = true): array
{
    $from = is_array($input['contact'] ?? null) ? $input['contact'] : [];
    $contact = [
        'name' => raya_line($from['name'] ?? '', 90),
        'phone' => raya_line($from['phone'] ?? '', 40),
        'email' => raya_line($from['email'] ?? '', 125),
    ];
    if (mb_strlen($contact['name'], 'UTF-8') < 2) {
        $errors['contact.name'] = 'required';
    }
    $digits = strlen(preg_replace('/\D+/', '', $contact['phone']) ?? '');
    if ($contact['phone'] !== '' || $phoneRequired) {
        if (!preg_match('#^[+()\d ./-]+$#', $contact['phone']) || $digits < 6 || $digits > 15) {
            $errors['contact.phone'] = 'invalid';
        }
    }
    if ($contact['email'] !== '' && !filter_var($contact['email'], FILTER_VALIDATE_EMAIL)) {
        $errors['contact.email'] = 'invalid';
    }
    if (($input['consent'] ?? false) !== true) {
        $errors['consent'] = 'required';
    }
    return $contact;
}

function raya_language(array $input): string
{
    return in_array($input['lang'] ?? '', ['bg', 'en', 'ro'], true) ? $input['lang'] : 'bg';
}

function raya_page(array $input): string
{
    $page = $input['page'] ?? '';
    return is_string($page) && preg_match('#^/[A-Za-z0-9/_?=.-]{0,120}$#', $page) ? $page : '';
}

/**
 * The page makes one id per request and repeats it when it tries again, so a
 * second attempt after a lost answer finds the first one. An older page has
 * none: the same content counts as the same request.
 */
function raya_request_id(array $input): string
{
    $id = $input['request'] ?? '';
    if (is_string($id) && preg_match('/^[0-9a-f-]{32,36}$/i', $id)) {
        return strtolower($id);
    }
    unset($input['elapsed'], $input['elapsedSeconds']);
    return 'h-' . substr(hash('sha256', (string) json_encode($input)), 0, 40);
}

// ── storage ──────────────────────────────────────────────────────────

function raya_data_dir(): string
{
    $dir = raya_setting('enquiry_data');
    return $dir !== '' ? rtrim($dir, '/') : raya_above() . '/raya-enquiries';
}

/** The database, or null when this server cannot keep one. */
function raya_db()
{
    static $db = false;
    if ($db !== false) {
        return $db;
    }
    $db = null;
    // Two first requests at the same moment can meet while the list is being
    // made; the second one waits a little and finds it ready.
    for ($attempt = 1; $db === null && $attempt <= 3; $attempt++) {
        $db = raya_open_db($attempt === 3);
        if ($db === null) {
            usleep(60000 * $attempt);
        }
    }
    return $db;
}

function raya_open_db(bool $last)
{
    try {
        if (!class_exists('PDO') || !in_array('sqlite', PDO::getAvailableDrivers(), true)) {
            throw new RuntimeException('pdo_sqlite is not enabled');
        }
        $dir = raya_data_dir();
        if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
            throw new RuntimeException('the data folder cannot be created');
        }
        // Above the web root nothing is served. If a copy of the site lives in
        // a subfolder, this folder may end up inside another site's: refuse.
        if (!is_file($dir . '/.htaccess')) {
            @file_put_contents($dir . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nOrder allow,deny\nDeny from all\n</IfModule>\n");
        }
        $pdo = new PDO('sqlite:' . $dir . '/requests.sqlite', null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $pdo->exec('PRAGMA busy_timeout = 5000');
        // What is erased is overwritten, not just unlinked.
        $pdo->exec('PRAGMA secure_delete = ON');
        if ((int) $pdo->query('PRAGMA user_version')->fetchColumn() < 1) {
            $pdo->exec("BEGIN IMMEDIATE;
                CREATE TABLE IF NOT EXISTS requests (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    request_id TEXT NOT NULL UNIQUE,
                    reference TEXT NOT NULL UNIQUE,
                    type TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'new',
                    lang TEXT NOT NULL DEFAULT 'bg',
                    page TEXT NOT NULL DEFAULT '',
                    name TEXT NOT NULL DEFAULT '',
                    phone TEXT NOT NULL DEFAULT '',
                    email TEXT NOT NULL DEFAULT '',
                    day TEXT NOT NULL DEFAULT '',
                    title TEXT NOT NULL DEFAULT '',
                    summary TEXT NOT NULL DEFAULT '[]',
                    details TEXT NOT NULL DEFAULT '{}',
                    answer TEXT NOT NULL DEFAULT '{}',
                    mail TEXT NOT NULL DEFAULT '',
                    note TEXT NOT NULL DEFAULT '',
                    notified INTEGER NOT NULL DEFAULT 0,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    created_at INTEGER NOT NULL,
                    updated_at INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS requests_by_time ON requests (created_at);
                CREATE TABLE IF NOT EXISTS hits (kind TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL);
                CREATE TABLE IF NOT EXISTS secrets (name TEXT PRIMARY KEY, value TEXT NOT NULL);
                PRAGMA user_version = 1;
                COMMIT");
        }
        return $pdo;
    } catch (Throwable $e) {
        if ($last) {
            raya_log('-', 'storage: ' . $e->getMessage());
        }
        return null;
    }
}

/**
 * The first row of an answer, or null. All of it is read, so nothing stays
 * open: a half-read answer next to a write makes SQLite refuse a second guest
 * who sends at the same moment.
 */
function raya_row(PDO $db, string $sql, array $values = [])
{
    $find = $db->prepare($sql);
    $find->execute($values);
    return $find->fetchAll()[0] ?? null;
}

/** A random value made once on this server and never sent anywhere. */
function raya_secret(PDO $db, string $name): string
{
    $db->prepare('INSERT OR IGNORE INTO secrets (name, value) VALUES (?, ?)')->execute([$name, bin2hex(random_bytes(32))]);
    return (string) raya_row($db, 'SELECT value FROM secrets WHERE name = ?', [$name])['value'];
}

/**
 * Counts one more attempt of this kind from this connection and says whether
 * it is within $limit. The address is kept only as a keyed fingerprint, and
 * no longer than $seconds.
 */
function raya_within_limit(PDO $db, string $kind, int $limit, int $seconds, bool $count = true): bool
{
    $who = substr(hash_hmac('sha256', (string) ($_SERVER['REMOTE_ADDR'] ?? ''), raya_secret($db, 'visitor')), 0, 32);
    $db->prepare('DELETE FROM hits WHERE kind = ? AND at <= ?')->execute([$kind, time() - $seconds]);
    if ((int) raya_row($db, 'SELECT COUNT(*) n FROM hits WHERE kind = ? AND who = ?', [$kind, $who])['n'] >= $limit) {
        return false;
    }
    if ($count) {
        $db->prepare('INSERT INTO hits (kind, who, at) VALUES (?, ?, ?)')->execute([$kind, $who, time()]);
    }
    return true;
}

/** RG-270104-7KQ4. Without letters and digits that sound or look alike. */
function raya_reference(string $prefix): string
{
    $letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    $tail = '';
    for ($i = 0; $i < 4; $i++) {
        $tail .= $letters[random_int(0, strlen($letters) - 1)];
    }
    return $prefix . raya_now()->format($prefix === 'RG-WD-' ? 'Ymd' : 'ymd') . '-' . $tail;
}

// ── telling the hotel ────────────────────────────────────────────────

/**
 * The site's own mailbox: RAYA_SMTP_* or raya-mailer-config.php above the web
 * root. Its address and password are enough; 'from_email' is '' without one.
 */
function raya_mailer_config(): array
{
    $cfg = [
        'host' => getenv('RAYA_SMTP_HOST') ?: '',
        'port' => (int) (getenv('RAYA_SMTP_PORT') ?: 587),
        'secure' => getenv('RAYA_SMTP_SECURE') ?: 'tls',
        'username' => getenv('RAYA_SMTP_USER') ?: '',
        'password' => getenv('RAYA_SMTP_PASS') ?: '',
        'from_email' => getenv('RAYA_MAIL_FROM') ?: '',
        'from_name' => getenv('RAYA_MAIL_FROM_NAME') ?: 'RAYA Garden',
    ];
    foreach ([(string) getenv('RAYA_MAILER_CONFIG'), raya_above() . '/raya-mailer-config.php', dirname(__DIR__, 3) . '/raya-mailer-config.php'] as $path) {
        if ($cfg['host'] === '' && $path !== '' && is_readable($path)) {
            $loaded = require $path;
            if (is_array($loaded)) {
                $cfg = $loaded + $cfg;
                break;
            }
        }
    }
    $cfg['from_email'] = (string) ($cfg['from_email'] ?: $cfg['username']);
    return $cfg;
}

/** What happened to the last mail: {door, last, failed}. Read by the staff's list. */
function raya_mail_note(array $change = []): array
{
    $file = raya_data_dir() . '/mail.json';
    $note = json_decode((string) @file_get_contents($file), true) ?: [];
    if ($change && array_merge($note, $change) !== $note) {
        $note = array_merge($note, $change);
        @file_put_contents($file, json_encode($note), LOCK_EX);
    }
    return $note;
}

/** RFC 2047 for a header that may hold Cyrillic. */
function raya_encode_header(string $value): string
{
    $value = str_replace(["\r", "\n"], ' ', $value);
    if (!preg_match('/[\x80-\xFF]/', $value)) {
        return $value;
    }
    // An encoded word may be 75 characters long, so a long subject is several.
    $words = [];
    $piece = '';
    foreach (preg_split('//u', $value, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $char) {
        if (strlen($piece . $char) > 42) {
            $words[] = $piece;
            $piece = '';
        }
        $piece .= $char;
    }
    $words[] = $piece;
    return implode("\r\n ", array_map(function ($w) {
        return '=?UTF-8?B?' . base64_encode($w) . '?=';
    }, $words));
}

/** A display name and address, with both parts injection-safe. */
function raya_address(string $email, string $name = ''): string
{
    $email = str_replace(["\r", "\n", '<', '>'], '', $email);
    if ($name === '') {
        return $email;
    }
    if (preg_match('/[\x80-\xFF]/', $name)) {
        return raya_encode_header($name) . ' <' . $email . '>';
    }
    // Quoted, so an address pasted into the name field stays one atom.
    return str_replace(["\r", "\n"], ' ', '"' . str_replace(['\\', '"'], ['\\\\', '\\"'], $name) . '"') . ' <' . $email . '>';
}

/** Hands the fields to Formspree: [true, ''] only when it says it took them. */
function raya_send_via_formspree(string $endpoint, array $fields): array
{
    $body = json_encode($fields, JSON_UNESCAPED_UNICODE);
    // The form may be set to take messages from our own site only.
    $headers = ['Content-Type: application/json', 'Accept: application/json', 'Origin: https://rayagarden.bg', 'Referer: https://rayagarden.bg/'];
    if (function_exists('curl_init')) {
        $ch = curl_init($endpoint);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_CONNECTTIMEOUT => 5,
        ]);
        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        if ($response === false) {
            return [false, 'formspree: ' . ($error ?: 'request failed')];
        }
    } else {
        $context = stream_context_create(['http' => [
            'method' => 'POST', 'header' => implode("\r\n", $headers), 'content' => $body, 'timeout' => 10, 'ignore_errors' => true,
        ]]);
        $response = @file_get_contents($endpoint, false, $context);
        if ($response === false) {
            return [false, 'formspree: request failed'];
        }
        $status = 0;
        foreach ($http_response_header ?? [] as $line) {
            if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) {
                $status = (int) $m[1];
            }
        }
    }
    $decoded = json_decode((string) $response, true);
    if ($status === 200 && is_array($decoded) && !empty($decoded['ok'])) {
        return [true, ''];
    }
    // Its reasons name fields, not what the guest typed.
    $codes = is_array($decoded) && is_array($decoded['errors'] ?? null) ? implode(',', array_column($decoded['errors'], 'code')) : '';
    return [false, 'formspree: HTTP ' . $status . ($codes !== '' ? ' ' . $codes : '')];
}

/** The message as it travels: plain text and HTML, both base64. */
function raya_mail_parts(array $mail, string $boundary): string
{
    $part = function (string $type, string $content) use ($boundary) {
        return "--{$boundary}\r\nContent-Type: {$type}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($content), 76, "\r\n");
    };
    return $part('text/plain', $mail['text']) . $part('text/html', $mail['html']) . "--{$boundary}--\r\n";
}

/** Through the forms at Formspree, as on the previous website. */
function raya_tell_formspree(array $mail): array
{
    $endpoint = raya_setting('formspree_' . $mail['form']) ?: (raya_setting('formspree_endpoint') ?: RAYA_FORMSPREE[$mail['form']]);
    if ($endpoint === 'off') {
        return [false, ''];
    }
    $fields = ['_subject' => $mail['subject'], 'reference' => $mail['reference'], 'sent_at' => $mail['sentAt'], 'name' => $mail['name'], 'phone' => $mail['phone']];
    if ($mail['email'] !== '') {
        // Formspree answers to this address; an empty one it refuses.
        $fields['email'] = $mail['email'];
    }
    return raya_send_via_formspree($endpoint, $fields + $mail['fields'] + ['summary' => $mail['text']]);
}

/** Through the site's own mailbox, if there is one. */
function raya_tell_mailbox(array $mail): array
{
    $cfg = raya_mailer_config();
    if ($cfg['from_email'] === '') {
        return [false, ''];
    }
    // Without a server of its own in the settings: the doors of this host, and
    // first the one that opened last time.
    $doors = [$cfg['host'] . ':' . $cfg['port'] . ':' . $cfg['secure']];
    if ($cfg['host'] === '') {
        $doors = explode(',', raya_setting('mail_servers') ?: RAYA_MAIL_SERVERS);
        $last = raya_mail_note()['door'] ?? '';
        if (in_array($last, $doors, true)) {
            $doors = array_merge([$last], array_diff($doors, [$last]));
        }
    }
    $boundary = 'rg-' . bin2hex(random_bytes(12));
    $message = implode("\r\n", array_merge([
        'Date: ' . raya_now()->format(DATE_RFC2822),
        'Message-ID: <' . $mail['reference'] . '.' . bin2hex(random_bytes(6)) . '@rayagarden.bg>',
        'From: ' . raya_address($cfg['from_email'], (string) $cfg['from_name']),
        'To: ' . RAYA_RECIPIENT,
        'Subject: ' . raya_encode_header($mail['subject']),
    ], raya_mail_headers($mail, $boundary))) . "\r\n\r\n" . raya_mail_parts($mail, $boundary);
    $failed = [];
    foreach ($doors as $door) {
        list($host, $port, $secure) = explode(':', $door);
        // The guest is waiting for the receipt, so not long at any of them.
        $sent = (new Smtp(['host' => $host, 'port' => (int) $port, 'secure' => $secure, 'username' => $cfg['username'], 'password' => $cfg['password'],
            'ehlo' => $_SERVER['SERVER_NAME'] ?? 'rayagarden.bg', 'timeout' => 6]))->send($cfg['from_email'], [RAYA_RECIPIENT], $message);
        if ($sent->ok) {
            raya_mail_note(['door' => $door]);
            return [true, ''];
        }
        $failed[] = $host . ':' . $port . ' ' . $sent->stage;
        // It let us in and refused this message: another door will not help.
        if (in_array($sent->stage, ['mail-from', 'rcpt-to', 'data', 'body'], true)) {
            break;
        }
    }
    return [false, 'smtp: ' . implode(', ', $failed)];
}

/** Through the host's own mail(). rayagarden.bg's mail is on this server and
 *  its SPF record lets it send: the ordering system's monthly report already
 *  goes out this way. */
function raya_tell_host(array $mail): array
{
    if (raya_setting('php_mail') === 'off' || !function_exists('mail')) {
        return [false, ''];
    }
    $boundary = 'rg-' . bin2hex(random_bytes(12));
    $headers = array_merge(['From: RAYA Garden <' . RAYA_SENDER . '>'], raya_mail_headers($mail, $boundary));
    $ok = @mail(RAYA_RECIPIENT, raya_encode_header($mail['subject']), raya_mail_parts($mail, $boundary), implode("\r\n", $headers));
    return [$ok, $ok ? '' : 'mail: refused'];
}

function raya_mail_headers(array $mail, string $boundary): array
{
    return array_merge($mail['email'] !== '' ? ['Reply-To: ' . raya_address($mail['email'], $mail['name'])] : [], [
        'MIME-Version: 1.0',
        'X-Enquiry-Reference: ' . $mail['reference'],
        'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
    ]);
}

/**
 * Tell the hotel. $mail: form (contact|wedding), subject, text, html, name,
 * email, phone, reference, sentAt, fields. Returns [told, how].
 */
function raya_notify(array $mail): array
{
    if (!raya_mail_is_live()) {
        // A copy of the site: the message is written down, not sent.
        $dir = raya_data_dir() . '/outbox';
        if (!is_dir($dir)) {
            @mkdir($dir, 0700, true);
        }
        $ok = @file_put_contents($dir . '/' . $mail['reference'] . '.txt', 'Subject: ' . $mail['subject'] . "\n\n" . $mail['text']) !== false;
        return [$ok, 'sandbox'];
    }
    // A mailbox of ours, once it is set up, comes before Formspree: it has no
    // monthly limit, and no other company sees what the guest wrote.
    $ways = ['smtp' => 'raya_tell_mailbox', 'formspree' => 'raya_tell_formspree', 'mail' => 'raya_tell_host'];
    $failed = [];
    foreach ($ways as $how => $tell) {
        list($ok, $error) = $tell($mail);
        if ($ok) {
            raya_mail_note(['last' => $how, 'failed' => implode('; ', $failed)]);
            return [true, $how];
        }
        if ($error !== '') {
            $failed[] = $error;
        }
    }
    raya_mail_note(['last' => '', 'failed' => implode('; ', $failed)]);
    raya_log($mail['reference'], 'not told: ' . ($failed ? implode('; ', $failed) : 'no way to send is set up'));
    return [false, ''];
}

/**
 * The guest's e-mail as the hotel reads it. Without one, a reply to the mail
 * goes to the service that carried it, so the row says what to do instead.
 */
function raya_email_row(string $email): array
{
    return ['Имейл', $email !== '' ? $email : 'не е оставен. Обадете се на госта: отговор на това писмо няма да стигне до него.'];
}

/** The same rows as text and as a small HTML table, for the mail. */
function raya_rows_text(array $rows): string
{
    return implode("\n", array_map(function ($row) {
        return $row[0] . ': ' . str_replace("\n", "\n    ", $row[1]);
    }, $rows));
}

function raya_rows_html(string $title, array $rows): string
{
    $esc = function ($s) {
        return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    };
    $html = '<!doctype html><html lang="bg"><meta charset="utf-8"><body style="margin:0;padding:24px;background:#f5f3ee;font-family:Helvetica,Arial,sans-serif;color:#1b3a2f">'
        . '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e3dcc9">'
        . '<tr><td colspan="2" style="padding:20px 24px;background:#15362b;color:#fff8e8;font-size:20px">' . $esc($title) . '</td></tr>';
    foreach ($rows as $row) {
        $html .= '<tr><td style="padding:9px 12px 9px 24px;color:#6b6055;vertical-align:top;width:34%;font-size:14px;border-bottom:1px solid #efeadd">' . $esc($row[0])
            . '</td><td style="padding:9px 24px 9px 0;vertical-align:top;font-size:15px;border-bottom:1px solid #efeadd">' . nl2br($esc($row[1])) . '</td></tr>';
    }
    return $html . '</table></body></html>';
}

// ── everything together ──────────────────────────────────────────────

/** What the guest's page gets for a stored row. */
function raya_answer(array $row): array
{
    $answer = json_decode($row['answer'], true);
    return ['ok' => true, 'reference' => $row['reference'], 'stored' => true, 'notified' => (bool) $row['notified']]
        + (raya_mail_is_live() ? [] : ['sandbox' => true]) + (is_array($answer) ? $answer : []);
}

/** The answer a guest already got for this same request, if there was one. */
function raya_answered_before(string $requestId)
{
    $db = raya_db();
    if ($db === null) {
        return null;
    }
    try {
        return raya_row($db, 'SELECT * FROM requests WHERE request_id = ?', [$requestId]);
    } catch (PDOException $e) {
        raya_log('-', 'storage: ' . $e->getMessage());
        return null;
    }
}

/**
 * Store, tell, answer.
 *
 * $request: request (id), type, lang, page, contact, day, title (one line for
 *   the list and the subject), rows ([[label, value], …] in Bulgarian for the
 *   staff), details, answer (extra fields for the guest's page), automatic
 * $mail: function (reference, sentAt) => [form, subject, text, html, fields]
 */
function raya_submit(array $request, callable $mail)
{
    $db = raya_db();
    $before = raya_answered_before($request['request']);
    if ($before !== null) {
        raya_respond(200, raya_answer($before) + ['duplicate' => true]);
    }
    $now = time();
    $prefix = $request['type'] === 'wedding' ? 'RG-WD-' : 'RG-';
    $automatic = !empty($request['automatic']);
    if ($db !== null) {
        try {
            if (!raya_within_limit($db, 'send', RAYA_PER_HOUR, 3600)) {
                raya_respond(429, ['ok' => false, 'error' => 'rate-limited']);
            }
            $db->prepare('DELETE FROM requests WHERE created_at < ?')->execute([$now - RAYA_KEEP_DAYS * 86400]);
            if ($automatic) {
                if ((int) raya_row($db, "SELECT COUNT(*) n FROM requests WHERE status = 'spam' AND created_at > ?", [$now - 86400])['n'] >= RAYA_SPAM_PER_DAY) {
                    raya_respond(429, ['ok' => false, 'error' => 'rate-limited']);
                }
            }
        } catch (PDOException $e) {
            raya_log('-', 'storage: ' . $e->getMessage());
            $db = null;
        }
    }

    $reference = raya_reference($prefix);
    $stored = false;
    $message = null;
    $compose = function (string $reference) use ($mail, $request) {
        $sentAt = raya_now()->format('d.m.Y H:i');
        return $mail($reference, $sentAt) + ['reference' => $reference, 'sentAt' => $sentAt] + $request['contact'];
    };
    for ($attempt = 0; $db !== null && $attempt < 4 && !$stored; $attempt++) {
        $message = $compose($reference);
        try {
            $db->prepare('INSERT INTO requests (request_id, reference, type, status, lang, page, name, phone, email, day, title, summary, details, answer, mail, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')->execute([
                $request['request'], $reference, $request['type'], $automatic ? 'spam' : 'new', $request['lang'], $request['page'],
                $request['contact']['name'], $request['contact']['phone'], $request['contact']['email'], $request['day'], $request['title'],
                json_encode($request['rows'], JSON_UNESCAPED_UNICODE), json_encode($request['details'], JSON_UNESCAPED_UNICODE),
                json_encode((object) ($request['answer'] ?? []), JSON_UNESCAPED_UNICODE), json_encode($message, JSON_UNESCAPED_UNICODE), $now, $now,
            ]);
            $stored = true;
        } catch (PDOException $e) {
            // The same request twice at once: the other one is already in.
            $before = raya_answered_before($request['request']);
            if ($before !== null) {
                raya_respond(200, raya_answer($before) + ['duplicate' => true]);
            }
            if (strpos($e->getMessage(), 'reference') === false) {
                raya_log($reference, 'storage: ' . $e->getMessage());
                break;
            }
            $reference = raya_reference($prefix);
        }
    }

    // It looks like a robot's: it waits in the list for a person to look at,
    // and nobody is alerted. If it was a guest after all, 'notified' => false
    // makes the page ask them to call and mention the number.
    if ($automatic) {
        raya_respond($stored ? 200 : 502, $stored
            ? ['ok' => true, 'reference' => $reference, 'stored' => true, 'notified' => false]
            : ['ok' => false, 'error' => 'send-failed']);
    }
    if ($message === null) {
        $message = $compose($reference);
    }
    list($told, $how) = raya_notify($message);
    if ($stored) {
        try {
            // The ready message is kept only until it has gone.
            $db->prepare('UPDATE requests SET notified = ?, attempts = attempts + 1, mail = ? WHERE reference = ?')
                ->execute([$told ? 1 : 0, $told ? '' : json_encode($message, JSON_UNESCAPED_UNICODE), $reference]);
        } catch (PDOException $e) {
            raya_log($reference, 'storage: ' . $e->getMessage());
        }
    }
    if (!$told && !$stored) {
        raya_respond(502, ['ok' => false, 'error' => 'send-failed']);
    }
    raya_log($reference, ($stored ? 'stored' : 'NOT stored') . ', ' . ($told ? 'told by ' . $how : 'NOT told'));
    http_response_code(200);
    echo json_encode(['ok' => true, 'reference' => $reference, 'stored' => $stored, 'notified' => $told]
        + (raya_mail_is_live() ? [] : ['sandbox' => true]) + ($request['answer'] ?? []), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $answered = function_exists('fastcgi_finish_request') && fastcgi_finish_request();
    raya_count_deed('request', $request['type'], [], 300);
    if ($answered && $told && $db !== null) {
        // The guest has the answer; now try again what did not go out before.
        raya_notify_waiting($db);
    }
    exit;
}

/** Sends what is stored but never reached the hotel's mailbox. */
function raya_notify_waiting(PDO $db, int $most = 2): int
{
    $sent = 0;
    try {
        $find = $db->prepare("SELECT reference, mail FROM requests WHERE notified = 0 AND status = 'new' AND mail <> '' AND attempts < 8 AND created_at BETWEEN ? AND ? ORDER BY id LIMIT " . $most);
        $find->execute([time() - 3 * 86400, time() - 60]);
        foreach ($find->fetchAll() as $row) {
            $db->prepare('UPDATE requests SET attempts = attempts + 1 WHERE reference = ?')->execute([$row['reference']]);
            $message = json_decode($row['mail'], true);
            if (is_array($message) && raya_notify($message)[0]) {
                $db->prepare("UPDATE requests SET notified = 1, mail = '' WHERE reference = ?")->execute([$row['reference']]);
                $sent++;
            }
        }
    } catch (PDOException $e) {
        raya_log('-', 'storage: ' . $e->getMessage());
    }
    return $sent;
}

/** What GET ?selftest answers: abilities of this server, no settings or data. */
function raya_selftest(): array
{
    $db = raya_db();
    return [
        'php' => PHP_VERSION,
        'curl' => function_exists('curl_init'),
        'storage' => $db !== null,
        'mail' => raya_mail_is_live() ? 'live' : 'sandbox',
        'smtp' => raya_mailer_config()['from_email'] !== '',
    ];
}
