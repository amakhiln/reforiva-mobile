import { useRouter } from "expo-router";
import { useState } from "react";
import { useSession } from "@/auth/SessionProvider";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

export function MoreScreen() {
  const router = useRouter();
  const { session, signOut } = useSession();
  const [busy, setBusy] = useState(false);
  return (
    <Screen>
      <Text size={26} weight="600" accessibilityRole="header">More</Text>
      <Card>
        <Text tone="muted" size={13}>Signed in as</Text>
        <Text>{session?.user.email ?? ""}</Text>
      </Card>
      <Button
        kind="quiet"
        label="Sign out"
        busy={busy}
        onPress={() => {
          setBusy(true);
          void signOut().finally(() => setBusy(false));
        }}
      />
      <Button kind="quiet" label="My details" onPress={() => router.push("/welcome")} />
      <Button kind="quiet" label="Delete account" onPress={() => router.push("/more/delete-account")} />
    </Screen>
  );
}
