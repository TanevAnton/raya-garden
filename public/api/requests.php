<?php
// The list of requests from the site, for the hotel's staff (/requests).
//
//   GET                       the requests, newest first   ?show=new|all|spam|every
//   GET ?visits=7|30|90|365   how many people came, where from and what they did
//   POST {action:'login',password}     opens a session for 16 hours
//   POST {action:'logout'}
//   POST {action:'update',id,status?,note?}
//   POST {action:'delete',id}          erases one guest's request for good
//
// The password is the shared one of the ordering system ('admin_password_hash'
// in raya-qr-config.php above the web root), unless raya-site-config.php there
// has a 'requests_password_hash' of its own. Neither is ever in the repository.
//
// The session cookie is "<expiry>.<signature>", signed with a secret that only
// this server knows together with the password's hash: a new password signs
// everybody out. Every change also needs the X-Raya-Staff header and an Origin
// that is this site, which a page elsewhere cannot send.
//
// ⚠ PHP 7.3 on the production host — see _lib/intake.php.

declare(strict_types=1);

define('RAYA_ENQUIRY', true);
require __DIR__ . '/_lib/intake.php';

const RAYA_STAFF_COOKIE = 'raya_requests';
const RAYA_STAFF_HOURS = 16;
const RAYA_LOGIN_TRIES = 10;        // wrong passwords from one connection …
const RAYA_LOGIN_WINDOW = 900;      // … in 15 minutes
const RAYA_STATUSES = ['new', 'contacted', 'confirmed', 'declined', 'spam'];

header('X-Robots-Tag: noindex, nofollow');

function raya_staff_hash(): string
{
    $own = raya_setting('requests_password_hash');
    if ($own !== '') {
        return $own;
    }
    foreach ([(string) getenv('RAYA_QR_CONFIG'), raya_above() . '/raya-qr-config.php', dirname(__DIR__, 2) . '/raya-qr-config.php'] as $path) {
        if ($path !== '' && is_readable($path)) {
            $config = include $path;
            return is_array($config) ? (string) ($config['admin_password_hash'] ?? '') : '';
        }
    }
    return '';
}

function raya_staff_signature(PDO $db, int $expires, string $hash): string
{
    return hash_hmac('sha256', $expires . '|' . $hash, raya_secret($db, 'staff'));
}

function raya_staff_cookie(string $value, int $expires)
{
    setcookie(RAYA_STAFF_COOKIE, $value, [
        'expires' => $expires, 'path' => '/api/requests.php', 'httponly' => true, 'samesite' => 'Strict',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
}

$db = raya_db();
if ($db === null) {
    raya_respond(503, ['ok' => false, 'error' => 'no-storage']);
}
$hash = raya_staff_hash();
if ($hash === '') {
    raya_respond(503, ['ok' => false, 'error' => 'no-password']);
}
$signedIn = preg_match('/^(\d{9,11})\.([0-9a-f]{64})$/', (string) ($_COOKIE[RAYA_STAFF_COOKIE] ?? ''), $m)
    && (int) $m[1] > time() && hash_equals(raya_staff_signature($db, (int) $m[1], $hash), $m[2]);

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    if (!$signedIn) {
        raya_respond(401, ['ok' => false, 'error' => 'sign-in']);
    }
    if (isset($_GET['visits'])) {
        $days = (int) $_GET['visits'];
        $report = raya_visits_report(in_array($days, [7, 30, 90, 365], true) ? $days : 30);
        raya_respond($report === null ? 503 : 200, $report === null ? ['ok' => false, 'error' => 'no-storage'] : ['ok' => true, 'visits' => $report]);
    }
    // Opening the list is also a good moment to send what got stuck.
    raya_notify_waiting($db);
    $show = (string) ($_GET['show'] ?? 'new');
    // 'every' is what the search looks through: the doubtful ones too, and further back.
    $where = ['new' => "status = 'new'", 'all' => "status <> 'spam'", 'spam' => "status = 'spam'", 'every' => '1'][$show] ?? "status = 'new'";
    $limit = $show === 'every' ? 2000 : 300;
    $rows = $db->query("SELECT id, reference, type, status, lang, name, phone, email, day, title, summary, details, note, notified, created_at, updated_at
        FROM requests WHERE $where ORDER BY created_at DESC LIMIT $limit")->fetchAll();
    foreach ($rows as &$row) {
        $row['id'] = (int) $row['id'];
        $row['notified'] = (bool) $row['notified'];
        $row['created_at'] = (int) $row['created_at'];
        $row['updated_at'] = (int) $row['updated_at'];
        $row['summary'] = json_decode($row['summary'], true) ?: [];
        $row['details'] = json_decode($row['details'], true) ?: new stdClass();
    }
    unset($row);
    $counts = ['new' => 0, 'spam' => 0];
    foreach ($db->query('SELECT status, COUNT(*) n FROM requests GROUP BY status')->fetchAll() as $c) {
        $counts[$c['status']] = (int) $c['n'];
    }
    // Whether the site's own mailbox, once it is set up, really takes the mail.
    $mailbox = raya_mailer_config()['from_email'];
    $note = raya_mail_note() + ['last' => '', 'failed' => ''];
    $tried = $note['last'] === 'smtp' || strpos($note['failed'], 'smtp: ') === 0;
    $mail = $mailbox !== '' && $tried ? ['from' => $mailbox, 'works' => $note['last'] === 'smtp', 'why' => $note['failed']] : null;
    raya_respond(200, ['ok' => true, 'requests' => $rows, 'counts' => $counts, 'sandbox' => !raya_mail_is_live(), 'mail' => $mail, 'keepDays' => RAYA_KEEP_DAYS]);
}

$input = raya_read(8 * 1024);
if (($_SERVER['HTTP_X_RAYA_STAFF'] ?? '') !== '1') {
    raya_respond(403, ['ok' => false, 'error' => 'origin']);
}
$action = $input['action'] ?? '';

if ($action === 'login') {
    if (!raya_within_limit($db, 'login', RAYA_LOGIN_TRIES, RAYA_LOGIN_WINDOW, false)) {
        raya_respond(429, ['ok' => false, 'error' => 'rate-limited']);
    }
    $password = $input['password'] ?? '';
    if (!is_string($password) || !password_verify($password, $hash)) {
        raya_within_limit($db, 'login', RAYA_LOGIN_TRIES, RAYA_LOGIN_WINDOW);
        raya_respond(401, ['ok' => false, 'error' => 'wrong-password']);
    }
    $expires = time() + RAYA_STAFF_HOURS * 3600;
    raya_staff_cookie($expires . '.' . raya_staff_signature($db, $expires, $hash), $expires);
    raya_respond(200, ['ok' => true]);
}
if ($action === 'logout') {
    raya_staff_cookie('', 1);
    raya_respond(200, ['ok' => true]);
}
if (!$signedIn) {
    raya_respond(401, ['ok' => false, 'error' => 'sign-in']);
}

$id = raya_number($input['id'] ?? null, 1, PHP_INT_MAX);
if ($id === null) {
    raya_respond(400, ['ok' => false, 'error' => 'bad-request']);
}
if ($action === 'delete') {
    $db->prepare('DELETE FROM requests WHERE id = ?')->execute([$id]);
    raya_respond(200, ['ok' => true]);
}
if ($action === 'update') {
    $set = [];
    $values = [];
    if (isset($input['status'])) {
        if (!in_array($input['status'], RAYA_STATUSES, true)) {
            raya_respond(400, ['ok' => false, 'error' => 'bad-request']);
        }
        $set[] = 'status = ?';
        $values[] = $input['status'];
    }
    if (isset($input['note'])) {
        $set[] = 'note = ?';
        $values[] = raya_text($input['note'], 1000);
    }
    if (!$set) {
        raya_respond(400, ['ok' => false, 'error' => 'bad-request']);
    }
    $change = $db->prepare('UPDATE requests SET ' . implode(', ', $set) . ', updated_at = ? WHERE id = ?');
    $change->execute(array_merge($values, [time(), $id]));
    raya_respond($change->rowCount() ? 200 : 404, ['ok' => $change->rowCount() > 0]);
}
raya_respond(400, ['ok' => false, 'error' => 'bad-request']);
