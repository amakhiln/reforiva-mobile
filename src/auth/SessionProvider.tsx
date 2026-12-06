import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getSupabase } from "@/data/client";

type Value = { session: Session | null; loading: boolean; signOut(): Promise<void> };
const Ctx = createContext<Value>({ session: null, loading: true, signOut: async () => {} });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getSupabase().auth;
    let live = true;
    auth.getSession().then(
      ({ data }) => live && (setSession(data.session), setLoading(false)),
      () => live && (setSession(null), setLoading(false)),
    );
    const { data } = auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<Value>(
    () => ({ session, loading, signOut: async () => void (await getSupabase().auth.signOut()) }),
    [session, loading],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);
