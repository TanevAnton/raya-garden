// "Снимки на сайта": the photographs of a page, as the guest sees them. Press
// "Смени" and choose another one; only the changed ones are kept here.
import { useEffect, useMemo, useState } from "react";
import { ArrayOfObjectsItem, useClient } from "sanity";
import { createImageUrlBuilder } from "@sanity/image-url";
import { Badge, Box, Button, Card, Flex, Grid, Select, Stack, Switch, Text } from "@sanity/ui";
import { ListState } from "./ListState.jsx";
import { count, pageUrl, siteAddress, useSiteList } from "./siteList.js";

const picture = { display: "block", width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 3 };

export function PhotosInput(props) {
  const { members, onItemAppend, onItemOpen, onItemRemove, path, readOnly, renderDefault } = props;
  const value = useMemo(() => (props.value || []).filter((x) => x?.id), [props.value]);
  const { pages, failed, retry } = useSiteList("photos");
  const client = useClient({ apiVersion: "2024-10-01" });
  const chosenOne = useMemo(() => {
    const builder = createImageUrlBuilder(client);
    return (image) => builder.image(image).width(600).height(450).fit("crop").url();
  }, [client]);
  const [chosen, choose] = useState("home");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [added, setAdded] = useState("");
  const entries = useMemo(() => new Map(value.map((x) => [x.id, x])), [value]);
  const rows = useMemo(() => new Map(members.filter((m) => m.kind === "item").map((m) => [m.key, m])), [members]);

  const openOne = (key) => onItemOpen([...path, { _key: key }]);

  // A photograph that was just chosen for a change opens at once.
  useEffect(() => {
    if (!added || !rows.has(added)) return;
    setAdded("");
    onItemOpen([...path, { _key: added }]);
  }, [added, rows, path, onItemOpen]);

  if (!pages)
    return (
      <Stack space={4}>
        <ListState failed={failed} retry={retry} />
        {failed && value.length > 0 && renderDefault(props)}
      </Stack>
    );

  const page = pages.find((p) => p.key === chosen) || pages[0];
  const known = new Set(pages.flatMap((p) => p.photos.map((x) => x.id)));
  const seen = new Set();
  const shown = onlyChanged
    ? pages.flatMap((p) => p.photos.filter((x) => entries.has(x.id) && !seen.has(x.id) && seen.add(x.id)).map((photo) => ({ photo, from: p.name })))
    : page.photos.map((photo) => ({ photo }));
  const gone = value.filter((entry) => !known.has(entry.id));
  const row = (entry) => {
    const member = rows.get(entry._key);
    return (
      member && (
        <ArrayOfObjectsItem
          member={member}
          renderAnnotation={props.renderAnnotation}
          renderBlock={props.renderBlock}
          renderField={props.renderField}
          renderInlineBlock={props.renderInlineBlock}
          renderInput={props.renderInput}
          renderItem={props.renderItem}
          renderPreview={props.renderPreview}
        />
      )
    );
  };

  return (
    <Stack space={4}>
      <Card padding={4} radius={2} border>
        <Stack space={4}>
          <Select aria-label="Страница" fontSize={2} value={page.key} disabled={onlyChanged} onChange={(event) => choose(event.currentTarget.value)}>
            {pages.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </Select>
          <Flex gap={3} align="center" wrap="wrap">
            <Flex as="label" gap={2} align="center" flex={1}>
              <Switch checked={onlyChanged} onChange={(event) => setOnlyChanged(event.currentTarget.checked)} />
              <Text size={1}>Само сменените ({value.length - gone.length})</Text>
            </Flex>
            {!onlyChanged && (
              <Text size={1}>
                <a href={pageUrl(page)} target="_blank" rel="noopener noreferrer">
                  Отвори страницата
                </a>
              </Text>
            )}
          </Flex>
        </Stack>
      </Card>

      {onlyChanged && !shown.length && (
        <Text size={1} muted>
          Още няма сменени снимки.
        </Text>
      )}
      <Grid columns={[1, 2, 2, 3]} gap={3}>
        {shown.map(({ photo, from }) => {
          const entry = entries.get(photo.id);
          return (
            <Card key={photo.id} padding={3} radius={2} border tone={entry ? "primary" : "default"}>
              <Stack space={3}>
                <img src={entry?.image?.asset ? chosenOne(entry.image) : siteAddress + photo.small} alt={photo.alt} loading="lazy" style={picture} />
                <Flex gap={2} align="center">
                  <Box flex={1}>
                    <Text size={1} muted>
                      {[from, photo.alt || photo.under].filter(Boolean).join(" · ")}
                    </Text>
                  </Box>
                  {entry && (
                    <Badge tone="primary" fontSize={0}>
                      {entry.image?.asset ? "сменена" : "без нова снимка"}
                    </Badge>
                  )}
                </Flex>
                {photo.also && (
                  <Text size={1} muted>
                    Стои и на: {photo.also.join(", ")}. Сменя се навсякъде.
                  </Text>
                )}
                {entry ? (
                  <Stack space={2}>
                    <Button text={entry.image?.asset ? "Отвори" : "Избери снимка"} mode="ghost" fontSize={1} padding={3} onClick={() => openOne(entry._key)} />
                    <Button text="Върни старата снимка" mode="bleed" tone="critical" fontSize={1} padding={2} disabled={readOnly} onClick={() => onItemRemove(entry._key)} />
                    {/* The standard row of the list stays out of sight: it brings the window that "Отвори" opens. */}
                    <div style={{ display: "none" }}>{row(entry)}</div>
                  </Stack>
                ) : (
                  <Button
                    text="Смени"
                    mode="ghost"
                    fontSize={1}
                    padding={3}
                    disabled={readOnly}
                    onClick={() => {
                      onItemAppend({ _type: "sitePhoto", _key: photo.id, id: photo.id });
                      setAdded(photo.id);
                    }}
                  />
                )}
              </Stack>
            </Card>
          );
        })}
      </Grid>

      {gone.length > 0 && (
        <Card padding={4} radius={2} border tone="caution">
          <Stack space={4}>
            <Text size={1}>
              {count(gone.length, "сменена снимка вече не стои", "сменени снимки вече не стоят")} на сайта, защото мястото ѝ е махнато в по-нова версия. Може да се изтрие.
            </Text>
            {gone.map((entry) => (
              <Stack key={entry._key} space={2}>
                {row(entry)}
                <Flex>
                  <Button text="Изтрий" mode="ghost" tone="critical" fontSize={1} padding={2} disabled={readOnly} onClick={() => onItemRemove(entry._key)} />
                </Flex>
              </Stack>
            ))}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
