import type { IntakeStatus } from "@/lib/intake";

type Listener = (row: { status: IntakeStatus }) => void;
const listeners = new Set<Listener>();

/** Setup tells the app gate its new status as soon as it is saved, so leaving setup is not judged by the status read before it. */
export function announceSetup(row: { status: IntakeStatus }) {
  listeners.forEach((l) => l(row));
}

export function onSetupAnnounced(l: Listener): () => void {
  listeners.add(l);
  return () => void listeners.delete(l);
}
