<?php
// How many people come to the site, what brings them, and what they do next.
// Counted here, for every guest: Google and Meta only see those who accept
// cookies. Nothing is stored in the guest's browser and nobody else is told.
//
// Kept: sums per day (../raya-enquiries/visits.sqlite, above the web root).
//   totals: day, what, name, source, campaign, n
//     what      visit, page, language, device, yes/no (to cookies), search (the
//               room engine opened), call, viber, mail, request, booking, value
//     name      the page, the language, the device or the kind of request
//     source    what brought this visit: google, google-ads, meta-ads, direct …
// For the running day only: one line per visitor, so that three taps on the
//   phone number are one call, and a request can be put down to the ad that
//   brought the guest. The line is a fingerprint of address and browser, made
//   with a key that is thrown away with the line when the day is over.
// For 90 days: a code made from the number of each booking, because Clock shows
//   the same confirmation again whenever the phone opens the page anew.
//
// A fault in here must never cost a guest their request: everything is caught,
// and nothing waits long.
//
// ⚠ PHP 7.3 on the production host — see intake.php, which this file needs.

declare(strict_types=1);

if (!defined('RAYA_ENQUIRY')) {
    http_response_code(404);
    exit;
}

const RAYA_VISIT_ENDS = 1800;         // half an hour without a page is a new visit
const RAYA_VISITS_KEEP_DAYS = 760;    // 25 months
const RAYA_BOOKED_KEEP_DAYS = 90;
const RAYA_VISITORS_PER_DAY = 20000;  // more than that is not guests
const RAYA_PAGES_PER_VISITOR = 300;
const RAYA_VISIT_ROBOTS = '/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|externalagent|monitor|pingdom|gtmetrix|curl|wget|python|java\/|phantom|scrapy|okhttp|go-http/i';

/** The counts, or null when this server cannot keep them. */
function raya_visits_db(int $waitMs = 2000)
{
    static $db = false;
    if ($db !== false) {
        return $db;
    }
    $db = null;
    // The folder and its protection are made together with the list of requests.
    if (raya_db() === null) {
        return null;
    }
    try {
        $pdo = new PDO('sqlite:' . raya_data_dir() . '/visits.sqlite', null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $pdo->exec('PRAGMA busy_timeout = ' . $waitMs);
        $pdo->exec('PRAGMA secure_delete = ON');
        if ((int) $pdo->query('PRAGMA user_version')->fetchColumn() < 1) {
            $pdo->exec("BEGIN IMMEDIATE;
                CREATE TABLE IF NOT EXISTS totals (
                    day TEXT NOT NULL,
                    what TEXT NOT NULL,
                    name TEXT NOT NULL DEFAULT '',
                    source TEXT NOT NULL DEFAULT '',
                    campaign TEXT NOT NULL DEFAULT '',
                    n INTEGER NOT NULL DEFAULT 0,
                    PRIMARY KEY (day, what, name, source, campaign)
                );
                CREATE TABLE IF NOT EXISTS visitors (
                    who TEXT PRIMARY KEY,
                    source TEXT NOT NULL,
                    campaign TEXT NOT NULL,
                    last INTEGER NOT NULL,
                    pages INTEGER NOT NULL DEFAULT 0,
                    done TEXT NOT NULL DEFAULT ''
                );
                CREATE TABLE IF NOT EXISTS keys (day TEXT PRIMARY KEY, value TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS booked (code TEXT PRIMARY KEY, day TEXT NOT NULL);
                PRAGMA user_version = 1;
                COMMIT");
        }
        $db = $pdo;
    } catch (Throwable $e) {
        raya_log('-', 'visits: ' . $e->getMessage());
    }
    return $db;
}

/**
 * What brought the guest, as [source, campaign]. $from is the host of the page
 * that held the link, $tags are the utm_… words of our own ads and links, $ad
 * is 'google' or 'facebook' when their click mark was in the address (the mark
 * itself, which names one person's click, is never sent here).
 */
function raya_visit_source(string $from, array $tags, string $ad): array
{
    $word = function (string $name) use ($tags): string {
        return strtolower(raya_line($tags[$name] ?? '', 40));
    };
    $source = preg_replace('/^www\.|\.com$/', '', $word('source'));
    $medium = $word('medium');
    $campaign = raya_line($tags['campaign'] ?? '', 60);
    // An app on an Android phone gives its own name instead of a page.
    $apps = ['com.google.android.googlequicksearchbox' => 'google.com', 'com.facebook.katana' => 'facebook.com', 'com.instagram.android' => 'instagram.com', 'com.openai.chatgpt' => 'chatgpt.com'];
    $from = strtolower($from);
    $from = $apps[$from] ?? (strpos($from, 'com.google.android.') === 0 ? '' : $from);
    if (!preg_match('/^(?=.{3,80}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/', $from)) {
        $from = '';
    }
    $paid = $ad === 'google' || preg_match('/^(paid.*|cpc|ppc|cpm|cpv|ads?|display|banner|video|retargeting)$/', $medium) === 1;
    $meta = preg_match('/^(facebook|fb|instagram|ig|meta|messenger|an|th|threads)$/', $source) === 1;
    if ($paid && $meta) {
        return ['meta-ads', $campaign];
    }
    if ($paid && ($ad === 'google' || $source === 'google' || $source === 'youtube')) {
        return ['google-ads', $campaign];
    }
    if ($paid && preg_match('/^(chatgpt|openai)$/', $source)) {
        return ['chatgpt-ads', $campaign];
    }
    if ($source === 'google-maps' || ($source === 'google' && preg_match('/^(maps|profile|business|gbp|gmb|local)$/', $medium))) {
        return ['maps', $campaign];
    }
    // No tags of ours: the page with the link says it.
    $known = [
        'google' => '/(^|\.)google\.[a-z.]{2,6}$/', 'search' => '/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org|yandex\.[a-z]+|qwant\.com|startpage\.com|search\.brave\.com)$/',
        'instagram' => '/(^|\.)instagram\.com$/', 'facebook' => '/(^|\.)(facebook\.com|messenger\.com|fb\.(com|me))$/',
        'chatgpt' => '/(^|\.)(chatgpt\.com|openai\.com)$/',
    ];
    if ($from !== '') {
        foreach ($known as $name => $pattern) {
            if (preg_match($pattern, $from)) {
                return [$name, $campaign];
            }
        }
    }
    if ($source !== '') {
        $same = ['fb' => 'facebook', 'ig' => 'instagram', 'chatgpt' => 'chatgpt', 'openai' => 'chatgpt'];
        $name = $same[$source] ?? (preg_replace('/[^\p{L}\p{N} ._-]+/u', '', $source) ?: 'direct');
        return [$name, $campaign];
    }
    if ($from === '' && $ad === 'facebook') {
        return ['facebook', $campaign];
    }
    return [$from !== '' ? preg_replace('/^(www|m|l|lm)\./', '', $from) : 'direct', $campaign];
}

/** One more of this, today. */
function raya_add(PDO $db, string $what, string $name = '', string $source = '', string $campaign = '', int $n = 1)
{
    $at = [raya_now()->format('Y-m-d'), $what, $name, $source, $campaign];
    $more = $db->prepare('UPDATE totals SET n = n + ? WHERE day = ? AND what = ? AND name = ? AND source = ? AND campaign = ?');
    $more->execute(array_merge([$n], $at));
    if ($more->rowCount() === 0) {
        $db->prepare('INSERT INTO totals (day, what, name, source, campaign, n) VALUES (?, ?, ?, ?, ?, ?)')->execute(array_merge($at, [$n]));
    }
}

/** This visitor for today, as the fingerprint described at the top. */
function raya_visitor(PDO $db): string
{
    $today = raya_now()->format('Y-m-d');
    $key = raya_row($db, 'SELECT value FROM keys WHERE day = ?', [$today]);
    if ($key === null) {
        // A new day: yesterday's visitors and the key to them are erased.
        $db->exec('DELETE FROM visitors');
        $db->exec('DELETE FROM keys');
        foreach (['totals' => RAYA_VISITS_KEEP_DAYS, 'booked' => RAYA_BOOKED_KEEP_DAYS] as $table => $days) {
            $db->prepare("DELETE FROM $table WHERE day < ?")->execute([raya_now()->modify("-$days days")->format('Y-m-d')]);
        }
        $key = ['value' => bin2hex(random_bytes(32))];
        $db->prepare('INSERT INTO keys (day, value) VALUES (?, ?)')->execute([$today, $key['value']]);
    }
    $of = implode('|', [(string) ($_SERVER['REMOTE_ADDR'] ?? ''), (string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), (string) ($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '')]);
    return substr(hash_hmac('sha256', $of, $key['value']), 0, 32);
}

/** Does $work in one go; a fault is written down and the guest notices nothing. */
function raya_count_safely(callable $work, int $waitMs = 2000)
{
    if (preg_match(RAYA_VISIT_ROBOTS, (string) ($_SERVER['HTTP_USER_AGENT'] ?? '')) || ($_SERVER['HTTP_USER_AGENT'] ?? '') === '') {
        return;
    }
    $db = raya_visits_db($waitMs);
    if ($db === null) {
        return;
    }
    try {
        $db->exec('BEGIN IMMEDIATE');
        $work($db, raya_visitor($db));
        $db->exec('COMMIT');
    } catch (Throwable $e) {
        raya_log('-', 'visits: ' . $e->getMessage());
        try {
            $db->exec('ROLLBACK');
        } catch (Throwable $e) {
            // Nothing was begun.
        }
    }
}

/** A page was opened. $page: path, lang, from, tags, ad, agreed (true, false, null) */
function raya_count_page(array $page)
{
    raya_count_safely(function (PDO $db, string $who) use ($page) {
        $now = time();
        $known = raya_row($db, 'SELECT * FROM visitors WHERE who = ?', [$who]);
        list($source, $campaign) = raya_visit_source($page['from'], $page['tags'], $page['ad']);
        $came = $source !== 'direct' || $campaign !== '';
        $new = $known === null || $known['last'] < $now - RAYA_VISIT_ENDS
            || ($came && ($known['source'] !== $source || $known['campaign'] !== $campaign));
        if ($known === null && (int) raya_row($db, 'SELECT COUNT(*) n FROM visitors')['n'] >= RAYA_VISITORS_PER_DAY) {
            return;
        }
        if ($known !== null && $known['pages'] >= RAYA_PAGES_PER_VISITOR) {
            return;
        }
        if ($new) {
            raya_add($db, 'visit', '', $source, $campaign);
            raya_add($db, 'language', $page['lang']);
            raya_add($db, 'device', raya_device());
        }
        $done = $new ? [] : raya_done($known);
        if ($page['agreed'] !== null) {
            $done = raya_answered($db, $done, $page['agreed']);
        }
        raya_add($db, 'page', $page['path']);
        $db->prepare('REPLACE INTO visitors (who, source, campaign, last, pages, done) VALUES (?, ?, ?, ?, ?, ?)')->execute([
            $who, $new ? $source : $known['source'], $new ? $campaign : $known['campaign'], $now, ($known['pages'] ?? 0) + 1, implode(',', $done),
        ]);
    });
}

/** True the first time this booking is heard of. */
function raya_booked_now(PDO $db, string $number): bool
{
    $code = substr(hash_hmac('sha256', $number, raya_secret(raya_db(), 'booking')), 0, 32);
    $add = $db->prepare('INSERT OR IGNORE INTO booked (code, day) VALUES (?, ?)');
    $add->execute([$code, raya_now()->format('Y-m-d')]);
    return $add->rowCount() > 0;
}

/**
 * Something a visitor did: call, viber, mail, search, request (with its kind),
 * booking ($more: number, and value in euro), or the answer about cookies.
 * A request counts each time, a booking by its number, the rest once a visit.
 */
function raya_count_deed(string $what, string $name = '', array $more = [], int $waitMs = 2000)
{
    raya_count_safely(function (PDO $db, string $who) use ($what, $name, $more) {
        // Without a page before it (a blocker, or midnight in between) it is
        // still a call or a request; only what brought the guest is unknown.
        $known = raya_row($db, 'SELECT * FROM visitors WHERE who = ?', [$who]);
        $source = $known['source'] ?? 'direct';
        $campaign = $known['campaign'] ?? '';
        $done = raya_done($known);
        if ($what === 'yes' || $what === 'no') {
            $done = raya_answered($db, $done, $what === 'yes');
        } elseif ($what === 'request') {
            raya_add($db, 'request', $name, $source, $campaign);
        } elseif (($more['number'] ?? '') !== '' ? raya_booked_now($db, $more['number']) : !in_array($what, $done, true)) {
            $done = array_values(array_unique(array_merge($done, [$what])));
            raya_add($db, $what, $name, $source, $campaign);
            if (($more['value'] ?? 0) > 0) {
                raya_add($db, 'value', '', $source, $campaign, $more['value']);
            }
        }
        if ($known !== null) {
            $db->prepare('UPDATE visitors SET done = ?, last = ? WHERE who = ?')->execute([implode(',', $done), time(), $who]);
        } elseif ($what !== 'request') {
            $db->prepare('INSERT INTO visitors (who, source, campaign, last, pages, done) VALUES (?, ?, ?, ?, 0, ?)')->execute([$who, $source, $campaign, time(), implode(',', $done)]);
        }
    }, $waitMs);
}

/** What this visit has been counted for already. */
function raya_done($visitor): array
{
    return $visitor === null || $visitor['done'] === '' ? [] : explode(',', $visitor['done']);
}

/** The guest's answer about cookies, the last one of the visit. */
function raya_answered(PDO $db, array $done, bool $yes): array
{
    $now = $yes ? 'yes' : 'no';
    $other = $yes ? 'no' : 'yes';
    if (in_array($now, $done, true)) {
        return $done;
    }
    if (in_array($other, $done, true)) {
        raya_add($db, $other, '', '', '', -1);
    }
    raya_add($db, $now);
    return array_merge(array_values(array_diff($done, [$other])), [$now]);
}

function raya_device(): string
{
    $agent = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
    if (preg_match('/ipad|tablet|playbook|silk|android(?!.*mobi)/i', $agent)) {
        return 'tablet';
    }
    return preg_match('/mobi|iphone|ipod|android/i', $agent) ? 'phone' : 'computer';
}

/** The last $days days for the staff's screen, and the same stretch before. */
function raya_visits_report(int $days)
{
    $db = raya_visits_db();
    if ($db === null) {
        return null;
    }
    $today = raya_now();
    $from = $today->modify('-' . ($days - 1) . ' days')->format('Y-m-d');
    $before = $today->modify('-' . (2 * $days - 1) . ' days')->format('Y-m-d');
    $sum = function (string $sql, array $values) use ($db): array {
        $find = $db->prepare($sql);
        $find->execute($values);
        return $find->fetchAll();
    };
    $deeds = function (string $since, string $until) use ($sum): array {
        $all = ['visit' => 0, 'page' => 0, 'call' => 0, 'viber' => 0, 'mail' => 0, 'search' => 0, 'request' => 0, 'booking' => 0, 'value' => 0, 'yes' => 0, 'no' => 0];
        foreach ($sum('SELECT what, SUM(n) n FROM totals WHERE day BETWEEN ? AND ? GROUP BY what', [$since, $until]) as $row) {
            if (isset($all[$row['what']])) {
                $all[$row['what']] = (int) $row['n'];
            }
        }
        return $all;
    };
    $byDay = [];
    foreach ($sum("SELECT day, SUM(n) n FROM totals WHERE what = 'visit' AND day >= ? GROUP BY day", [$from]) as $row) {
        $byDay[$row['day']] = (int) $row['n'];
    }
    $line = [];
    for ($i = $days - 1; $i >= 0; $i--) {
        $day = $today->modify('-' . $i . ' days')->format('Y-m-d');
        $line[] = [$day, $byDay[$day] ?? 0];
    }
    $sources = [];
    foreach ($sum("SELECT source, campaign, what, SUM(n) n FROM totals WHERE what IN ('visit','call','viber','mail','search','request','booking','value') AND day >= ? GROUP BY source, campaign, what", [$from]) as $row) {
        $key = $row['source'] . "\n" . $row['campaign'];
        $sources[$key] = $sources[$key] ?? ['source' => $row['source'], 'campaign' => $row['campaign'], 'visit' => 0, 'call' => 0, 'viber' => 0, 'mail' => 0, 'search' => 0, 'request' => 0, 'booking' => 0, 'value' => 0];
        $sources[$key][$row['what']] = (int) $row['n'];
    }
    usort($sources, function ($a, $b) {
        return $b['visit'] <=> $a['visit'] ?: $b['request'] <=> $a['request'] ?: strcmp($a['source'] . $a['campaign'], $b['source'] . $b['campaign']);
    });
    $by = function (string $what, int $limit) use ($sum, $from): array {
        $list = [];
        foreach ($sum('SELECT name, SUM(n) n FROM totals WHERE what = ? AND day >= ? GROUP BY name ORDER BY n DESC, name LIMIT ' . $limit, [$what, $from]) as $row) {
            $list[] = [$row['name'], (int) $row['n']];
        }
        return $list;
    };
    $since = raya_row($db, 'SELECT MIN(day) d FROM totals');
    return [
        'since' => (string) ($since['d'] ?? ''),
        // Whether the stretch before was counted from its first day.
        'comparable' => !empty($since['d']) && $since['d'] <= $before,
        'from' => $from,
        'now' => $deeds($from, $today->format('Y-m-d')),
        'before' => $deeds($before, $today->modify('-' . $days . ' days')->format('Y-m-d')),
        'line' => $line,
        'sources' => array_slice($sources, 0, 40),
        'pages' => $by('page', 15),
        'calls' => $by('call', 15),
        'languages' => $by('language', 3),
        'devices' => $by('device', 3),
        'requests' => $by('request', 10),
    ];
}
