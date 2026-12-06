import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import type { SetValues } from "@/data/sets";
import { RIR_CHOICES, rirLabel, toggleRir } from "@/lib/rir";
import type { SetLog } from "@/lib/types";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

type Props = {
  setNumber: number;
  log?: SetLog;
  timed: boolean;
  timedUnit: "sec" | "min";
  placeholder: { load: number | null; reps: number | null };
  onLog: (values: SetValues) => Promise<void>;
  onEditLogged: (values: SetValues) => Promise<void>;
  onUnlog: () => Promise<void>;
  onRir: (rir: number | null) => Promise<void>;
};

const toStr = (n: number | null | undefined) => (n == null ? "" : String(n));
const toNum = (s: string): number | null => {
  const t = s.trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export function SetRow({ setNumber, log, timed, timedUnit, placeholder, onLog, onEditLogged, onUnlog, onRir }: Props) {
  const { colors } = useTheme();
  const divisor = timedUnit === "min" ? 60 : 1;
  const [load, setLoad] = useState(toStr(log?.load_kg));
  const [reps, setReps] = useState(toStr(log?.reps));
  const [dur, setDur] = useState(toStr(log?.duration_sec != null ? log.duration_sec / divisor : null));
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const busyRef = useRef(false); // a second tap in the same frame must not slip past the state

  // When the saved row changes underneath, show it (derived from props, no effect).
  const signature = `${log?.id}|${log?.load_kg}|${log?.reps}|${log?.duration_sec}|${divisor}`;
  const [seen, setSeen] = useState(signature);
  if (signature !== seen) {
    setSeen(signature);
    setLoad(toStr(log?.load_kg));
    setReps(toStr(log?.reps));
    setDur(toStr(log?.duration_sec != null ? log.duration_sec / divisor : null));
  }

  const logged = Boolean(log);

  function current(): SetValues | null {
    if (timed) {
      const d = toNum(dur) ?? placeholder.reps;
      return d == null ? null : { load: null, reps: null, duration: Math.round(d * divisor) };
    }
    const r = toNum(reps) ?? placeholder.reps;
    return r == null ? null : { load: toNum(load) ?? placeholder.load, reps: Math.round(r), duration: null };
  }

  async function guarded(run: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFailed(null);
    try {
      await run();
    } catch (e) {
      // the typed numbers stay in the fields; tapping the tick again retries
      setFailed(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function toggle() {
    if (logged) return guarded(onUnlog);
    const v = current();
    if (!v) {
      setInvalid(true);
      setTimeout(() => setInvalid(false), 900);
      return;
    }
    setInvalid(false);
    return guarded(() => onLog(v));
  }

  async function blurSave() {
    if (!logged || busyRef.current) return;
    const v = current();
    if (!v) return;
    const changed = v.load !== (log?.load_kg ?? null) || v.reps !== (log?.reps ?? null) || v.duration !== (log?.duration_sec ?? null);
    if (changed) await guarded(() => onEditLogged(v));
  }

  const field = {
    flex: 1,
    minWidth: 0,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: invalid ? colors.danger : "transparent",
    backgroundColor: colors.surface2,
    color: colors.text,
    textAlign: "center" as const,
    fontSize: 20,
    fontWeight: "600" as const,
  };

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: logged ? colors.accent : colors.surface2 }}>
          <Text weight="600" size={14} style={{ color: logged ? colors.accentInk : colors.muted }}>{setNumber}</Text>
        </View>
        {timed ? (
          <TextInput
            keyboardType="decimal-pad"
            accessibilityLabel={`Set ${setNumber} duration in ${timedUnit === "min" ? "minutes" : "seconds"}`}
            placeholder={toStr(placeholder.reps) || (timedUnit === "min" ? "min" : "sec")}
            placeholderTextColor={colors.muted}
            value={dur}
            onChangeText={setDur}
            onBlur={() => void blurSave()}
            style={field}
          />
        ) : (
          <>
            <TextInput
              keyboardType="decimal-pad"
              accessibilityLabel={`Set ${setNumber} load in kilograms`}
              placeholder={toStr(placeholder.load) || "kg"}
              placeholderTextColor={colors.muted}
              value={load}
              onChangeText={setLoad}
              onBlur={() => void blurSave()}
              style={field}
            />
            <TextInput
              keyboardType="number-pad"
              accessibilityLabel={`Set ${setNumber} reps`}
              placeholder={toStr(placeholder.reps) || "reps"}
              placeholderTextColor={colors.muted}
              value={reps}
              onChangeText={setReps}
              onBlur={() => void blurSave()}
              style={field}
            />
          </>
        )}
        <Pressable
          onPress={() => void toggle()}
          accessibilityRole="button"
          accessibilityLabel={logged ? `Undo set ${setNumber}` : `Log set ${setNumber}`}
          accessibilityState={{ selected: logged, busy }}
          style={{ width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: logged ? colors.accent : colors.surface2 }}
        >
          {busy ? <ActivityIndicator color={logged ? colors.accentInk : colors.muted} /> : <Text weight="700" size={20} style={{ color: logged ? colors.accentInk : colors.muted }}>✓</Text>}
        </Pressable>
      </View>
      {failed && (
        <Text tone="danger" size={13} accessibilityRole="alert" style={{ paddingLeft: 44 }}>
          Couldn’t save: {failed}. Your numbers are still here; tap ✓ to try again.
        </Text>
      )}
      {logged && !timed && (
        <View accessibilityLabel={`Set ${setNumber} reps in reserve`} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 44 }}>
          <Text tone="muted" size={12} weight="600" maxFontSizeMultiplier={1.3}>RIR</Text>
          {RIR_CHOICES.map((r) => {
            const on = log?.rir === r;
            return (
              <Pressable
                key={r}
                onPress={() => void onRir(toggleRir(log?.rir ?? null, r))}
                accessibilityRole="button"
                accessibilityLabel={`${r === RIR_CHOICES[RIR_CHOICES.length - 1] ? "4 or more" : r} reps in reserve`}
                accessibilityState={{ selected: on }}
                style={{ flex: 1, minWidth: 0, height: 40, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: on ? colors.accent : colors.surface2 }}
              >
                <Text weight="600" size={14} maxFontSizeMultiplier={1.3} style={{ color: on ? colors.accentInk : colors.muted }}>{rirLabel(r)}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
