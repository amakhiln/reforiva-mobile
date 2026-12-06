import { SessionProvider } from "@/auth/SessionProvider";
import { AppGate } from "@/ui/shell/AppGate";

export default function Root() {
  return (
    <SessionProvider>
      <AppGate />
    </SessionProvider>
  );
}
