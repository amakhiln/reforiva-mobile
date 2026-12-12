import { useCallback, useEffect, useRef, useState } from "react";
import { announceSetup } from "@/auth/setupStatus";
import { deleteAnswers, endForMinor, flagProfile, loadSetup, saveSetup, syncProfile } from "@/data/intake";
import {
  AUTO_ADVANCE, STEPS, afterEdit, cleanAnswers, firstUnanswered, isMinor, isSensitive, nextStep, resumeStep, savedStatus, stepError, valueOf, viaMood, visibleSteps,
  type Answers, type IntakeStatus, type StepId,
} from "@/lib/intake";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
const TYPED: (keyof Answers)[] = ["name", "birth_year", "height_cm", "weight_kg", "injury_note", "allergy_note", "dislikes"];
const OPTIONAL: Partial<Record<StepId, (keyof Answers)[]>> = { name: ["name"], sex: ["sex", "height_cm", "weight_kg"], body: ["height_cm", "weight_kg"], look: ["look"] };
const KEY: Partial<Record<StepId, keyof Answers>> = { sex: "sex", goal: "goal", experience: "experience", minutes: "session_minutes", diet: "diet", meals: "meals", cuisine: "cuisine" };

/** The setup flow: what is on screen, what the user chose, and every save. Answers come only from taps and typed fields. */
export function useSetup(userId: string | null, year: number, leave: () => void) {
  const [phase, setPhase] = useState<"loading" | "error" | "ready">("loading");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<IntakeStatus | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState<StepId>("hello");
  const [returnTo, setReturnTo] = useState<StepId | null>(null); // set while an earlier answer is being changed
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [minor, setMinor] = useState(false);
  const [nod, setNod] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd"); // which way the next question slides in
  const hasProfile = useRef(false);
  const saved = useRef<Answers>({}); // what is kept if a question is left half filled
  const saving = useRef(false);

  const load = useCallback(() => {
    setPhase("loading");
    loadSetup().then(
      (s) => {
        hasProfile.current = s.hasProfile;
        saved.current = s.answers;
        setStatus(s.status);
        setAnswers(s.answers);
        // someone who has not started sees the hello screen, even if their nutrition profile already fills some answers
        setStep(s.status && (s.status === "completed" || s.step !== "hello") ? resumeStep({ status: s.status, step: s.step, answers: s.answers }, year) : "hello");
        setPhase("ready");
      },
      (e: unknown) => (setError(msg(e)), setPhase("error")),
    );
  }, [year]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function save(next: { status: IntakeStatus; step: StepId; answers: Answers }) {
    await saveSetup(userId, saved.current, next);
    setStatus(next.status);
    saved.current = next.answers;
    announceSetup({ status: next.status });
  }

  async function run(what: () => Promise<void>) {
    if (saving.current) return; // a second tap while saving does nothing
    saving.current = true;
    setBusy(true);
    setNotice(null);
    try {
      await what();
    } catch (e) {
      setNotice(`Couldn’t save: ${msg(e)}`);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function go(to: StepId, back: StepId | null = null) {
    const order = Object.keys(STEPS);
    setDir(order.indexOf(to) < order.indexOf(step) ? "back" : "fwd");
    setProblem(null);
    setNod(0);
    setStep(to);
    setReturnTo(back);
  }

  /** Asks an earlier question again, remembering where the user was. */
  function edit(s: StepId) {
    if (saving.current) return;
    setAnswers(saved.current);
    go(s, returnTo ?? step);
  }

  const aMinor = (a: Answers) => a.birth_year !== undefined && a.birth_year >= 1930 && a.birth_year <= year && isMinor(a.birth_year, year);

  async function minorEnd() {
    await endForMinor(userId, saved.current);
    saved.current = {};
    announceSetup({ status: "skipped" });
    setStatus("skipped");
    setAnswers({});
    setMinor(true);
  }

  /** After setup every change counts at once, but a nutrition profile the user deleted only comes back with body details. */
  async function passOn(a: Answers, at: StepId) {
    if (!userId) return;
    if (status === "completed" && (hasProfile.current || at === "sex" || at === "body")) hasProfile.current = (await syncProfile(userId, a)) || hasProfile.current;
    else if (at === "health" && a.see_professional) await flagProfile(userId);
  }

  const advance = (from: Answers) =>
    run(async () => {
      const a = cleanAnswers(from);
      if (aMinor(a)) return minorEnd();
      const err = stepError(step, a, year);
      if (err) return setProblem(err);
      const next = returnTo ? afterEdit(step, returnTo, a, year) : { step: nextStep(step, a), returnTo: null };
      await passOn(a, step);
      await save({ status: savedStatus(status, "continue"), step: next.returnTo ?? next.step, answers: a });
      setAnswers(a);
      go(next.step, next.returnTo);
    });

  function change(patch: Answers) {
    setProblem(null);
    // Via nods at a tapped choice, the same for every answer, and never on a personal question.
    if (!isSensitive(step) && Object.keys(patch).some((k) => !TYPED.includes(k as keyof Answers))) setNod((n) => n + 1);
    // a new training goal brings its own eating goal again
    const merged = { ...answers, ...patch, ...(patch.goal && patch.goal !== answers.goal ? { eating_goal: undefined } : {}) };
    setAnswers(merged);
    if (AUTO_ADVANCE.includes(step) && KEY[step]! in patch) void advance(merged);
  }

  const skip = () => {
    const cleared = { ...answers };
    for (const key of OPTIONAL[step] ?? []) delete cleared[key];
    void advance(cleared);
  };

  const finish = () =>
    run(async () => {
      const a = cleanAnswers(answers);
      const gap = firstUnanswered(a, year);
      if (gap) return go(gap, "review");
      if (userId) hasProfile.current = (await syncProfile(userId, a)) || hasProfile.current;
      await save({ status: savedStatus(status, "finish"), step: "done", answers: a });
      go("done");
    });

  const later = () =>
    run(async () => {
      // after setup, each answer has already been saved; leaving changes nothing
      if (status !== "completed") {
        const a = cleanAnswers(answers);
        // a half-filled or invalid question is not kept, and nothing about a minor is
        const keep = aMinor(a) ? {} : stepError(step, a, year) ? saved.current : a;
        await save({ status: savedStatus(status, "later"), step: aMinor(a) ? "hello" : (returnTo ?? step), answers: keep });
      }
      leave();
    });

  const remove = () =>
    run(async () => {
      await deleteAnswers(userId, saved.current);
      saved.current = {};
      announceSetup({ status: "skipped" });
      setAnswers({});
      leave();
    });

  const steps = visibleSteps(answers).filter((s) => !["hello", "review", "done"].includes(s));
  const position = steps.indexOf(step) + 1;
  const mood = viaMood(step, { busy, invalid: problem !== null, newSection: false });
  const title = step === "done" && answers.name ? `You’re all set, ${answers.name}` : STEPS[step].title;

  return { dir, phase, error, retry: load, status, answers, step, returnTo, problem, notice, busy, minor, nod, mood, title, position, total: steps.length, isQuestion: position > 0, change, advance, skip, edit, finish, later, remove, valueOf };
}
