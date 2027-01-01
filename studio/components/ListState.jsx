// What the team sees while the list of the website is on its way, or when it
// cannot be read. The changes already made stay within reach below it.
import { Button, Card, Flex, Spinner, Stack, Text } from "@sanity/ui";

export function ListState({ failed, retry }) {
  if (!failed)
    return (
      <Card padding={4} border radius={2}>
        <Flex gap={3} align="center">
          <Spinner muted />
          <Text size={1} muted>
            Взимам списъка от сайта…
          </Text>
        </Flex>
      </Card>
    );
  return (
    <Card padding={4} border radius={2} tone="caution">
      <Stack space={4}>
        <Text size={1}>
          Списъкът се взима от сайта, а той не отговаря. Проверете връзката с интернет и опитайте пак. Вече направените
          промени са запазени и са изброени отдолу.
        </Text>
        <Flex>
          <Button text="Опитай пак" mode="ghost" onClick={retry} />
        </Flex>
      </Stack>
    </Card>
  );
}
