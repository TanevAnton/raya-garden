// "Текстове на сайта": choose a page, press a text, write the new one. Only what
// was changed is kept: an entry per text, and in it only the changed languages.
import { useMemo, useState } from "react";
import { insert, set, setIfMissing, unset } from "sanity";
import { Badge, Box, Button, Card, Flex, Select, Stack, Switch, Text, TextArea, TextInput } from "@sanity/ui";
import { ListState } from "./ListState.jsx";
import { count, pageUrl, same, useSiteList } from "./siteList.js";

const languages = [
  ["bg", "Български"],
  ["en", "Английски"],
  ["ro", "Румънски"],
];
const most = 60; // results of a search shown at once
const oneLine = (text) => text.replace(/\s*\n\s*/g, " ");
const tooLong = (now, before) => now.trim().length > before.length * 1.35 + 8;

function Language({ name, before, now, onChange, readOnly }) {
  // While someone is writing, the field shows what they write, also nothing at
  // all. An empty field that is left gets the text of the website back.
  const [draft, setDraft] = useState(null);
  const shown = draft ?? now ?? before;
  const changed = now !== undefined && !same(now, before);
  return (
    <Stack space={2}>
      <Flex gap={2} align="center">
        <Text as="label" size={1} weight="medium">
          {name}
        </Text>
        {changed && (
          <Badge tone="primary" fontSize={0}>
            променен
          </Badge>
        )}
      </Flex>
      <TextArea
        aria-label={name}
        fontSize={2}
        rows={Math.min(8, Math.max(1, Math.ceil(shown.length / 62)))}
        value={shown}
        readOnly={readOnly}
        onChange={(event) => {
          const text = oneLine(event.currentTarget.value);
          setDraft(text);
          onChange(text.trim() && !same(text, before) ? text : undefined);
        }}
        onBlur={() => setDraft(null)}
      />
      {changed && (
        <Text size={1} muted>
          Преди: {before}
        </Text>
      )}
      {changed && tooLong(now, before) && (
        <Card padding={3} radius={2} tone="caution">
          <Text size={1}>По-дълъг е от досегашния. След „Publish“ вижте и на телефон дали се събира.</Text>
        </Card>
      )}
    </Stack>
  );
}

function OneText({ text, entry, open, onOpen, change, restore, readOnly, page }) {
  const now = Object.fromEntries(languages.map(([key]) => [key, entry?.[key]]));
  const changed = languages.some(([key]) => now[key] !== undefined && !same(now[key], text[key]));
  const onlyBulgarian = now.bg !== undefined && !same(now.bg, text.bg) && now.en === undefined && now.ro === undefined;
  if (!open)
    return (
      <Card radius={2} border overflow="hidden">
        <Card as="button" type="button" padding={3} tone={changed ? "primary" : "default"} onClick={onOpen} style={{ textAlign: "left", width: "100%" }}>
          <Stack space={3}>
            <Flex gap={2} align="center">
              <Box flex={1}>
                <Text size={1} muted>
                  {page ? `${page} · ` : ""}
                  {text.kind}
                </Text>
              </Box>
              {changed && (
                <Badge tone="primary" fontSize={0}>
                  променен
                </Badge>
              )}
            </Flex>
            <Text size={2}>{now.bg ?? text.bg}</Text>
          </Stack>
        </Card>
      </Card>
    );
  return (
    <Card padding={4} radius={2} border tone="transparent">
      <Stack space={4}>
        <Flex gap={2} align="center">
          <Box flex={1}>
            <Text size={1} muted>
              {page ? `${page} · ` : ""}
              {text.kind}
            </Text>
          </Box>
          {changed && !readOnly && <Button text="Върни стария текст" mode="bleed" tone="critical" fontSize={1} padding={2} onClick={restore} />}
          <Button text="Готово" mode="ghost" fontSize={1} padding={2} onClick={onOpen} />
        </Flex>
        {text.inside && (
          <Text size={1} muted>
            Част е от: „{text.inside}“
          </Text>
        )}
        {text.also && (
          <Text size={1} muted>
            Стои и на: {text.also.join(", ")}. Сменя се навсякъде.
          </Text>
        )}
        {languages.map(([key, name]) => (
          <Language key={key} name={name} before={text[key]} now={now[key]} readOnly={readOnly} onChange={(value) => change(key, value)} />
        ))}
        {onlyBulgarian && (
          <Card padding={3} radius={2} tone="caution">
            <Text size={1}>Английският и румънският са останали старите. Ако смисълът вече е друг, сменете и тях.</Text>
          </Card>
        )}
      </Stack>
    </Card>
  );
}

export function TextsInput(props) {
  const { onChange, readOnly, renderDefault } = props;
  const value = useMemo(() => (props.value || []).filter((x) => x?.id), [props.value]);
  const { pages, failed, retry } = useSiteList("texts");
  const [chosen, choose] = useState("home");
  const [words, setWords] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [open, setOpen] = useState("");
  const entries = useMemo(() => new Map(value.map((x) => [x.id, x])), [value]);
  const known = useMemo(() => new Set((pages || []).flatMap((p) => p.texts.map((t) => t.id))), [pages]);

  if (!pages)
    return (
      <Stack space={4}>
        <ListState failed={failed} retry={retry} />
        {failed && value.length > 0 && renderDefault(props)}
      </Stack>
    );

  const write = (text, language, next) => {
    const entry = entries.get(text.id);
    if (next === undefined) {
      if (!entry || entry[language] === undefined) return;
      const others = languages.some(([key]) => key !== language && entry[key] !== undefined);
      onChange(unset(others ? [{ _key: entry._key }, language] : [{ _key: entry._key }]));
    } else if (entry) onChange(set(next, [{ _key: entry._key }, language]));
    else onChange([setIfMissing([]), insert([{ _type: "siteText", _key: text.id, id: text.id, [language]: next }], "after", [-1])]);
  };
  const remove = (entry) => onChange(unset([{ _key: entry._key }]));

  const wanted = words.trim().toLowerCase();
  const everywhere = Boolean(wanted) || onlyChanged;
  const page = pages.find((p) => p.key === chosen) || pages[0];
  const fits = (text) => {
    const entry = entries.get(text.id);
    if (onlyChanged && !entry) return false;
    return !wanted || languages.some(([key]) => text[key].toLowerCase().includes(wanted) || entry?.[key]?.toLowerCase().includes(wanted));
  };
  const seen = new Set();
  const found = (everywhere ? pages : [page]).flatMap((p) =>
    p.texts.filter((text) => !seen.has(text.id) && fits(text) && seen.add(text.id)).map((text) => ({ text, page: p }))
  );
  const gone = value.filter((entry) => !known.has(entry.id));
  let heading;

  return (
    <Stack space={4}>
      <Card padding={4} radius={2} border>
        <Stack space={4}>
          <Flex gap={3} wrap="wrap">
            <Box flex={1} style={{ minWidth: 200 }}>
              <Select
                aria-label="Страница"
                fontSize={2}
                value={page.key}
                disabled={everywhere}
                onChange={(event) => {
                  choose(event.currentTarget.value);
                  setOpen("");
                }}
              >
                {pages.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Box>
            <Box flex={1} style={{ minWidth: 200 }}>
              <TextInput
                aria-label="Търсене във всички страници"
                placeholder="Търси във всички страници"
                fontSize={2}
                value={words}
                clearButton={Boolean(words)}
                onClear={() => setWords("")}
                onChange={(event) => setWords(event.currentTarget.value)}
              />
            </Box>
          </Flex>
          <Flex gap={3} align="center" wrap="wrap">
            <Flex as="label" gap={2} align="center" flex={1}>
              <Switch checked={onlyChanged} onChange={(event) => setOnlyChanged(event.currentTarget.checked)} />
              <Text size={1}>Само променените ({value.length - gone.length})</Text>
            </Flex>
            {!everywhere && (
              <Text size={1}>
                <a href={pageUrl(page)} target="_blank" rel="noopener noreferrer">
                  Отвори страницата
                </a>
              </Text>
            )}
          </Flex>
        </Stack>
      </Card>

      {found.slice(0, everywhere ? most : undefined).map(({ text, page: from }) => {
        const title = !everywhere && text.under !== heading ? text.under : "";
        heading = text.under;
        return (
          <Stack key={text.id} space={3}>
            {title && (
              <Box paddingTop={3}>
                <Text size={1} weight="semibold" muted>
                  {title}
                </Text>
              </Box>
            )}
            <OneText
              text={text}
              page={everywhere ? from.name : ""}
              entry={entries.get(text.id)}
              open={open === text.id}
              onOpen={() => setOpen(open === text.id ? "" : text.id)}
              change={(language, next) => write(text, language, next)}
              restore={() => remove(entries.get(text.id))}
              readOnly={readOnly}
            />
          </Stack>
        );
      })}
      {everywhere && !found.length && (
        <Text size={1} muted>
          {wanted ? `Няма текст с „${words.trim()}“. Менюто, цените, офертите и събитията се сменят от другите раздели вляво.` : "Още няма променени текстове."}
        </Text>
      )}
      {everywhere && found.length > most && (
        <Text size={1} muted>
          Показани са първите {most} от {found.length}. Напишете още една дума.
        </Text>
      )}

      {gone.length > 0 && (
        <Card padding={4} radius={2} border tone="caution">
          <Stack space={4}>
            <Text size={1}>
              {count(gone.length, "променен текст вече не стои", "променени текста вече не стоят")} на сайта, защото мястото му е махнато или пренаписано в по-нова версия. Не се
              показва на гостите и може да се изтрие.
            </Text>
            {gone.map((entry) => (
              <Flex key={entry._key} gap={3} align="center">
                <Box flex={1}>
                  <Text size={1}>{entry.bg || entry.en || entry.ro}</Text>
                </Box>
                <Button text="Изтрий" mode="ghost" tone="critical" fontSize={1} padding={2} disabled={readOnly} onClick={() => remove(entry)} />
              </Flex>
            ))}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
