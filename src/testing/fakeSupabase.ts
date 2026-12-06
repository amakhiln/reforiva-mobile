/** A tiny stand-in for the Supabase client in tests. Every query-builder call returns the builder; awaiting it gives the
 *  canned { data, error } for that table. `calls` records what was asked, in order. */
type Reply = { data?: unknown; error?: { message: string; code?: string } | null };

export function fakeSupabase(tables: Record<string, Reply> = {}, rpcs: Record<string, Reply> = {}) {
  const calls: { table?: string; rpc?: string; op: string; args: unknown[] }[] = [];
  const builder = (table: string) => {
    const reply = () => ({ data: tables[table]?.data ?? null, error: tables[table]?.error ?? null });
    const b: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(reply()).then(ok, bad),
    };
    for (const op of ["select", "insert", "update", "upsert", "delete", "eq", "neq", "not", "gte", "lte", "lt", "gt", "in", "is", "order", "limit", "range", "maybeSingle", "single"]) {
      b[op] = (...args: unknown[]) => {
        calls.push({ table, op, args });
        return b;
      };
    }
    return b;
  };
  const client = {
    from: (table: string) => builder(table),
    rpc: (name: string, ...args: unknown[]) => {
      calls.push({ rpc: name, op: "rpc", args });
      return Promise.resolve({ data: rpcs[name]?.data ?? null, error: rpcs[name]?.error ?? null });
    },
    auth: {},
  };
  return { client, calls };
}
