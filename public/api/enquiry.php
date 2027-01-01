<?php
// The site's forms, except the wedding planner (wedding-enquiry.php):
//
//   table     a table in the restaurant or the garden
//   event     a wedding, company event or celebration
//   tasting   a visit to the winery in Yalovo
//   callback  „Да ви се обадим ли?“ beside the wedding planner
//   stay      rooms for a group
//   contact   a message
//
// POST JSON; see README-requests.md for the fields. Everything is checked
// here again: dates, the time in Bulgaria, how many people a place seats.
// What the guest gets back is a number and the words "we have your request".
// None of these requests is a confirmed reservation: that takes a person.
//
// ⚠ PHP 7.3 on the production host — see _lib/intake.php.

declare(strict_types=1);

define('RAYA_ENQUIRY', true);
require __DIR__ . '/_lib/intake.php';

// The same numbers as on the pages (site/src/sections.js); a test compares them.
const RAYA_SEATS = ['restaurant' => 150, 'garden' => 120, 'conference' => 80];
const RAYA_PLACES = ['restaurant' => 'Ресторант', 'garden' => 'Лятна градина', 'conference' => 'Конферентна зала'];
const RAYA_KINDS = ['wedding' => 'Сватба', 'corporate' => 'Фирмено събитие', 'birthday' => 'Празник'];
const RAYA_EXTRAS = ['stay' => 'настаняване', 'tasting' => 'дегустация на вино', 'music' => 'музикална програма'];
const RAYA_TOPICS = ['hotel' => 'Хотел', 'events' => 'Сватба или събитие', 'restaurant' => 'Ресторант', 'lake' => 'Езеро', 'other' => 'Друго'];
const RAYA_ROOMS = ['Двойна стая', 'Двойна стая с балкон', 'Апартамент с балкон'];
const RAYA_LANGUAGES = ['bg' => 'български', 'en' => 'английски', 'ro' => 'румънски'];
const RAYA_OPENS = '07:00';         // no orders in the middle of the night
const RAYA_CLOSES = '23:00';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && isset($_GET['selftest'])) {
    raya_respond(200, ['ok' => true, 'selftest' => raya_selftest()]);
}

$input = raya_read(16 * 1024);
$type = $input['type'] ?? '';
$d = is_array($input['details'] ?? null) ? $input['details'] : [];
$errors = [];
$now = raya_now();
$today = $now->format('Y-m-d');

/** A date the guest picked: real, not past, at most $days ahead. */
$day = function (string $field, bool $required, int $days) use ($d, $now, $today, &$errors): string {
    $raw = $d[$field] ?? '';
    if ($raw === '' && !$required) {
        return '';
    }
    $value = raya_day($raw);
    if ($value === '') {
        $errors['details.' . $field] = 'invalid';
    } elseif ($value < $today) {
        $errors['details.' . $field] = 'past';
    } elseif ($value > $now->modify('+' . $days . ' days')->format('Y-m-d')) {
        $errors['details.' . $field] = 'too-far';
    }
    return $value;
};
$people = function (int $n): string {
    return $n . ($n === 1 ? ' гост' : ' гости');
};

$contact = raya_contact($input, $errors, $type !== 'contact');
$rows = [];
$details = [];
$about = '';
$free = '';

switch ($type) {
    case 'table':
        $place = in_array($d['place'] ?? '', ['restaurant', 'garden'], true) ? $d['place'] : '';
        if ($place === '') {
            $errors['details.place'] = 'invalid';
        }
        $about = $day('day', true, 366);
        $hour = is_string($d['hour'] ?? null) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $d['hour']) ? $d['hour'] : '';
        if ($hour === '' || $hour < RAYA_OPENS || $hour >= RAYA_CLOSES) {
            $errors['details.hour'] = 'closed';
        } elseif ($about === $today && $hour <= $now->format('H:i')) {
            $errors['details.hour'] = 'past';
        }
        $guests = raya_number($d['guests'] ?? null, 1, RAYA_SEATS[$place] ?? 150);
        if ($guests === null) {
            $errors['details.guests'] = 'range';
        }
        $free = raya_text($d['wish'] ?? '', 1000);
        $details = ['place' => $place, 'day' => $about, 'hour' => $hour, 'guests' => $guests, 'wish' => $free];
        if (!$errors) {
            $title = 'Маса за ' . $guests . ', ' . raya_day_bg($about) . ', ' . $hour;
            $rows = [['Място', RAYA_PLACES[$place]], ['Дата', raya_day_bg($about)], ['Час', $hour], ['Гости', (string) $guests]];
        }
        break;

    case 'event':
        $kind = isset(RAYA_KINDS[$d['kind'] ?? '']) ? $d['kind'] : '';
        if ($kind === '') {
            $errors['details.kind'] = 'invalid';
        }
        $about = $day('day', false, 1830);
        $place = $d['place'] ?? '';
        // The select on the page is called "room".
        if ($place !== '' && (!isset(RAYA_PLACES[$place]) || ($place === 'conference' && $kind !== 'corporate'))) {
            $errors['details.room'] = 'invalid';
            $place = '';
        }
        $guests = null;
        if (($d['guests'] ?? null) !== null && $d['guests'] !== '') {
            $guests = raya_number($d['guests'], 1, $place !== '' ? RAYA_SEATS[$place] : 150);
            if ($guests === null) {
                $errors['details.guests'] = 'range';
            }
        }
        $extras = array_values(array_intersect(array_keys(RAYA_EXTRAS), is_array($d['extras'] ?? null) ? $d['extras'] : []));
        $menu = raya_line($d['menu'] ?? '', 200);
        $free = raya_text($d['wish'] ?? '', 1000);
        $details = ['kind' => $kind, 'day' => $about, 'guests' => $guests, 'place' => $place, 'extras' => $extras, 'menu' => $menu, 'wish' => $free];
        if (!$errors) {
            $title = RAYA_KINDS[$kind] . ($about !== '' ? ', ' . raya_day_bg($about) : ', без избрана дата') . ($guests ? ', ' . $people($guests) : '');
            $rows = [['Повод', RAYA_KINDS[$kind]], ['Дата', $about !== '' ? raya_day_bg($about) : 'още не е избрана']];
            $rows[] = ['Гости', $guests ? (string) $guests : 'не са посочени'];
            $rows[] = ['Място', $place !== '' ? RAYA_PLACES[$place] : 'още не е избрано'];
            if ($menu !== '') {
                $rows[] = ['Меню', $menu];
            }
            if ($extras) {
                $rows[] = ['Интересува се и от', implode(', ', array_map(function ($x) {
                    return RAYA_EXTRAS[$x];
                }, $extras))];
            }
        }
        break;

    case 'tasting':
        $kind = in_array($d['kind'] ?? '', ['tasting', 'dinner'], true) ? $d['kind'] : '';
        if ($kind === '') {
            $errors['details.kind'] = 'invalid';
        }
        $about = $day('day', true, 366);
        $guests = raya_number($d['guests'] ?? null, $kind === 'dinner' ? 10 : 1, $kind === 'dinner' ? 20 : 60);
        if ($guests === null) {
            $errors['details.guests'] = 'range';
        }
        $free = raya_text($d['wish'] ?? '', 1000);
        $details = ['kind' => $kind, 'day' => $about, 'guests' => $guests, 'wish' => $free];
        if (!$errors) {
            $what = $kind === 'dinner' ? 'Вечеря във винарната' : 'Дегустация в Ялово';
            $title = $what . ', ' . raya_day_bg($about) . ', ' . $people($guests);
            $rows = [['Посещение', $what], ['Дата', raya_day_bg($about)], ['Гости', (string) $guests]];
        }
        break;

    case 'callback':
        $when = raya_line($d['when'] ?? '', 80);
        $about = raya_day($d['day'] ?? '');
        $period = raya_line($d['period'] ?? '', 120);
        $guests = raya_number($d['guests'] ?? null, 1, 2000);
        $details = ['when' => $when, 'day' => $about, 'period' => $period, 'guests' => $guests];
        $free = $when;
        if (!$errors) {
            $title = 'Обратно обаждане за сватба' . ($when !== '' ? ', ' . $when : '');
            $rows = [['Кога да се обадим', $when !== '' ? $when : 'не е посочено'], ['От страница', 'Сватбен калкулатор']];
            if ($about !== '' || $period !== '') {
                $rows[] = ['Дата на сватбата', $about !== '' ? raya_day_bg($about) : $period];
            }
            if ($guests !== null) {
                $rows[] = ['Гости', (string) $guests];
            }
        }
        break;

    case 'stay':
        $about = $day('from', true, 1096);
        $to = $day('to', true, 1186);
        if ($about !== '' && $to !== '' && ($to <= $about || (new DateTimeImmutable($about))->diff(new DateTimeImmutable($to))->days > 90)) {
            $errors['details.to'] = 'range';
        }
        $adults = raya_number($d['adults'] ?? null, 1, 120);
        $children = raya_number($d['children'] ?? 0, 0, 60);
        if ($adults === null) {
            $errors['details.adults'] = 'range';
        }
        if ($children === null) {
            $errors['details.children'] = 'range';
        }
        $room = raya_number($d['room'] ?? 0, 0, count(RAYA_ROOMS) - 1);
        $free = raya_text($d['wish'] ?? '', 1000);
        $details = ['from' => $about, 'to' => $to, 'adults' => $adults, 'children' => $children, 'room' => $room, 'wish' => $free];
        if (!$errors) {
            $nights = (new DateTimeImmutable($about))->diff(new DateTimeImmutable($to))->days;
            $title = 'Стаи за група, от ' . raya_day_bg($about) . ', ' . $people($adults + $children);
            $rows = [['Настаняване', raya_day_bg($about)], ['Напускане', raya_day_bg($to)], ['Нощувки', (string) $nights], ['Възрастни', (string) $adults], ['Деца', (string) $children]];
            if ($room !== null) {
                $rows[] = ['Разгледана стая', RAYA_ROOMS[$room]];
            }
        }
        break;

    case 'contact':
        $topic = isset(RAYA_TOPICS[$d['topic'] ?? '']) ? $d['topic'] : 'other';
        $free = raya_text($d['message'] ?? '', 2000);
        if ($free === '') {
            $errors['details.body'] = 'required';
        }
        if ($contact['phone'] === '' && $contact['email'] === '') {
            $errors['contact.phone'] = 'phone-or-email';
        }
        $details = ['topic' => $topic, 'message' => $free];
        if (!$errors) {
            $title = 'Съобщение: ' . RAYA_TOPICS[$topic];
            $rows = [['Тема', RAYA_TOPICS[$topic]], ['Съобщение', $free]];
        }
        break;

    default:
        raya_respond(400, ['ok' => false, 'error' => 'unknown-type']);
}
if ($errors) {
    raya_respond(422, ['ok' => false, 'error' => 'validation', 'fields' => $errors]);
}
if ($free !== '' && !in_array($type, ['contact', 'callback'], true)) {
    $rows[] = ['Пожелания', $free];
}

$lang = raya_language($input);
$page = raya_page($input);
raya_submit([
    'request' => raya_request_id($input), 'type' => $type, 'lang' => $lang, 'page' => $page, 'contact' => $contact,
    'day' => $about, 'title' => $title, 'rows' => $rows, 'details' => $details,
    'automatic' => raya_looks_automatic($input, $free . ' ' . $contact['name']),
], function (string $reference, string $sentAt) use ($type, $title, $rows, $contact, $lang, $page) {
    $all = array_merge(
        [['Номер', $reference], ['Получена', $sentAt . ' ч.']],
        [['Име', $contact['name']]],
        $contact['phone'] !== '' ? [['Телефон', $contact['phone']]] : [],
        $contact['email'] !== '' ? [['Имейл', $contact['email']]] : [],
        $rows,
        [['Език на госта', RAYA_LANGUAGES[$lang]]],
        $page !== '' ? [['Страница', 'rayagarden.bg' . $page]] : [],
        $type === 'contact' ? [] : [['Важно', 'Това е заявка. Гостът знае, че още не е потвърдена, и чака да му отговорите.']]
    );
    return [
        'form' => 'contact',
        'subject' => $title . ' | ' . $contact['name'],
        'text' => raya_rows_text($all),
        'html' => raya_rows_html($title, $all),
        'fields' => ['type' => $type, 'page' => $page, 'lang' => $lang],
    ];
});
