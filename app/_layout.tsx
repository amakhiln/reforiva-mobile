import * as SplashScreen from "expo-splash-screen";
import { SessionProvider } from "@/auth/SessionProvider";
import { AppGate } from "@/ui/shell/AppGate";

// Keep the native splash up until LaunchSplash has drawn the same mark under it and takes over.
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  return (
    <SessionProvider>
      <AppGate />
    </SessionProvider>
  );
}
