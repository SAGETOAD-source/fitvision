"use client";

import React, { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";

const MOVES = {
  squat: "Squat", pushup: "Push-up", situp: "Sit-up", pullup: "Pull-up",
  jumpingjack: "Jumping jack", latpulldown: "Lat pulldown",
} as const;
type Move = keyof typeof MOVES;
type Exercise = { exercise: Move; sets: number; reps: number };
type Partner = { id: number; role: "coach" | "trainee"; display_name: string };
type Plan = { id: number; relationship_id: number; title: string; scheduled_date: string; exercises: Exercise[]; completed: boolean };
type Checkin = { id: number; relationship_id: number; plan_id?: number | null; exercise: Move; reps: number; planned_reps?: number | null; difficulty?: string | number | null; note?: string | null; source: "tracked" | "manual"; created_at: string };
type Workspace = { coach_enabled: boolean; relationships: Partner[]; plans: Plan[]; checkins: Checkin[] };
type Message = { id: number; mine: boolean; text: string; created_at: string };
type Draft = { relationship_id: number; plan_id?: number; exercise: Move; reps: number; planned_reps?: number; source: "tracked" | "manual"; note?: string };
const HANDOFF = "fitvision.coach-checkin";
const QUEUE = "fitvision.coach-checkins";
type Receipt = { ownerId: number; planId: number | null; exercise: Move; reps: number };
const input = "min-w-0 w-full rounded-md border border-current/30 bg-transparent px-3 py-2.5 outline-offset-4 focus-visible:outline focus-visible:outline-2";
const button = "inline-flex min-h-11 items-center justify-center rounded-md border border-current/30 px-4 py-2 text-sm font-semibold outline-offset-4 hover:bg-current/5 focus-visible:outline disabled:opacity-45";
const primary = button + " bg-[#ead27e] text-[#171610] hover:bg-[#ffeaa4]";
const subtle = "text-sm leading-relaxed text-stone-600 dark:text-stone-300";

class RequestError extends Error {
  constructor(readonly status: number) { super("Coach request failed"); }
}
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const result = await fetch(`/api/community${path}`, {
    credentials: "same-origin", cache: "no-store", ...init,
    headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
  });
  if (!result.ok) throw new RequestError(result.status);
  if (result.status === 204) return undefined as T;
  return result.json() as Promise<T>;
}
const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });
const isMove = (value: unknown): value is Move => typeof value === "string" && Object.prototype.hasOwnProperty.call(MOVES, value);
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const currentWeek = () => {
  const start = new Date();
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return [dateKey(start), dateKey(end)] as const;
};

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="min-w-0 space-y-4 border-t border-current/20 py-5">
    <h2 className="text-lg font-semibold tracking-tight">{title}</h2>{children}
  </section>;
}
function Field({ title, children }: { title: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-1 text-sm font-medium">{title}{children}</label>;
}
function MoveSelect({ value, change, name = "exercise" }: { value?: Move; change?: (value: Move) => void; name?: string }) {
  return <select name={name} className={input} value={value} onChange={change ? e => { if (isMove(e.target.value)) change(e.target.value); } : undefined}>
    {Object.entries(MOVES).map(([key, title]) => <option className="text-black" key={key} value={key}>{title}</option>)}
  </select>;
}
function SignIn() {
  return <Card title="Sign in to your workspace">
    <p className={subtle}>Your plans, messages, and check-ins are only available to the people in your coach pairing.</p>
    <Link className={primary} href="/login?next=%2Fcoach">Sign in</Link>
  </Card>;
}
export default function CoachPage() {
  const { user, isLoading } = useAuth();
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-[#f5f0e7] text-[#292620] dark:bg-[#161614] dark:text-[#f5eedf]">
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-8 sm:pt-16">
      <header className="mb-8 max-w-xl space-y-3">
        <Link className="text-sm font-semibold underline underline-offset-4" href="/">FitVision</Link>
        <p className="font-mono text-xs uppercase tracking-[.2em]">Private training workspace</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Coach workspace</h1>
        <p className={subtle}>Make a plan, compare notes, and check in when you train. Nothing is shared until you choose to send it.</p>
      </header>
      {isLoading ? <p role="status">Checking your sign-in…</p> : user ? <CoachWorkspace key={user.id} ownerId={user.id} /> : <SignIn />}
    </div>
  </main>;
}

function CoachWorkspace({ ownerId }: { ownerId: number }) {
  const [data, setData] = useState<Workspace | null>(null);
  const [problem, setProblem] = useState("");
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [selectedId, select] = useState<number>();
  const [closedPairings, setClosedPairings] = useState(() => new Set<number>());
  const [code, setCode] = useState("");
  const [revoke, setRevoke] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [receiptIndex, setReceiptIndex] = useState<number>();
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const consumed = useRef(false);
  const closeUnavailablePairing = useCallback((id: number) => {
    // A chat denial invalidates this pairing's cached workspace data as well.
    // Keep the denial scoped to this account, even if an older request completes later.
    setClosedPairings(current => current.has(id) ? current : new Set(current).add(id));
    setDraft(current => current?.relationship_id === id ? undefined : current);
    setReceiptIndex(undefined);
    setRevoke(false);
    setNotice("This pairing is no longer available.");
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void api<Workspace>("/me", { signal: controller.signal }).then(fresh => {
      if (controller.signal.aborted) return;
      setData(fresh);
      if (consumed.current) return;
      consumed.current = true;
      try {
        const raw = window.sessionStorage.getItem(QUEUE) ?? window.sessionStorage.getItem(HANDOFF);
        if (!raw) return;
        const parsed: unknown = JSON.parse(raw);
        const pending = (Array.isArray(parsed) ? parsed : [parsed]).slice(0, 6).flatMap(saved => {
          if (!saved || typeof saved !== "object" || saved.ownerId !== ownerId || !isMove(saved.exercise) ||
              !Number.isInteger(saved.reps) || saved.reps < 1 || saved.reps > 20000 ||
              !(saved.planId === null || Number.isInteger(saved.planId))) return [];
          const plan = fresh.plans.find(item => item.id === saved.planId);
          if (saved.planId !== null && (!plan ||
              !plan.exercises.some(item => item.exercise === saved.exercise) ||
              !fresh.relationships.some(item => item.id === plan.relationship_id && item.role === "trainee"))) return [];
          return [{ ownerId, planId: saved.planId, exercise: saved.exercise, reps: saved.reps } as Receipt];
        });
        setReceipts(pending);
        const plan = fresh.plans.find(item => item.id === pending[0]?.planId);
        if (plan) select(plan.relationship_id);
      } catch { /* Storage can be unavailable; manual reporting still works. */ }
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof RequestError && error.status === 401) setExpired(true);
      else setProblem("Could not load your workspace.");
    });
    return () => controller.abort();
  }, [retry, ownerId]);
  async function action(work: () => Promise<unknown>, onSuccess?: () => void) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setProblem("");
    setNotice("");
    try {
      await work();
      onSuccess?.();
      try { setData(await api<Workspace>("/me")); }
      catch (error) {
        if (error instanceof RequestError && error.status === 401) setExpired(true);
        else setProblem("Your action was saved, but the workspace didn’t refresh. Use Refresh workspace.");
      }
    } catch (error) {
      if (error instanceof RequestError && error.status === 401) setExpired(true);
      else if (error instanceof RequestError && error.status === 429) setProblem("Too many requests. Wait a moment before trying again.");
      else if (error instanceof RequestError && error.status === 403) setProblem("This pairing may no longer be active. Refresh your workspace.");
      else if (error instanceof RequestError && error.status >= 400 && error.status < 500) setProblem("FitVision rejected this change. Check your details and try again.");
      else setProblem("Could not confirm the change. Refresh before trying again.");
    } finally { busyRef.current = false; setBusy(false); }
  }
  const submit = (e: FormEvent<HTMLFormElement>, run: (form: FormData) => void) => {
    e.preventDefault();
    run(new FormData(e.currentTarget));
  };
  if (expired) return <SignIn />;
  if (!data) return problem ? <Card title="Workspace unavailable"><p role="alert">{problem}</p>
    <button className={button} type="button" onClick={() => { setProblem(""); setRetry(value => value + 1); }}>Try again</button></Card> : <p role="status">Opening your workspace…</p>;
  const activePairings = data.relationships.filter(item => !closedPairings.has(item.id));
  const partner = activePairings.find(item => item.id === selectedId) ?? activePairings[0];
  const plans = data.plans.filter(plan => plan.relationship_id === partner?.id).sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
  const [from, to] = currentWeek();
  const weekly = plans.filter(plan => plan.scheduled_date >= from && plan.scheduled_date < to);
  const today = dateKey(new Date());
  const pendingPlans = partner?.role === "trainee" ? plans.filter(plan => !plan.completed) : [];
  const nextPlan = pendingPlans.find(plan => plan.scheduled_date >= today) ?? pendingPlans.at(-1);
  const currentDraft = draft?.relationship_id === partner?.id ? draft : undefined;
  function changePartner(id: number) { select(id); setDraft(undefined); setReceiptIndex(undefined); setRevoke(false); setNotice(""); }
  function refreshWorkspace() { setProblem(""); setRetry(value => value + 1); }
  return <>
    <div className="mb-3 flex flex-wrap items-center gap-3">
      <button className={button} type="button" disabled={busy} onClick={refreshWorkspace}>Refresh workspace</button>
      <div role="status" className={subtle}>{busy ? "Saving…" : notice}</div>
    </div>
    {problem && <p role="alert" className="mb-4 rounded-md border border-amber-500/50 p-3">{problem}</p>}
    <div className="grid gap-x-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <aside>
        <Card title="Pair with someone">
          {!data.coach_enabled ? <form className="space-y-3" onSubmit={e => submit(e, f => void action(() => api("/coach/enable", post({ display_name: String(f.get("display_name")).trim() })), () => setNotice("Coach mode enabled.")))}>
            <p className={subtle}>Enable coach mode to invite a trainee. This does not make a public profile.</p>
            <Field title="Coach display name"><input name="display_name" className={input} required maxLength={60} /></Field>
            <button className={button} disabled={busy}>Enable coach mode</button>
          </form> : <>
            <p className={subtle}>Give this code only to the person you want to coach. You share an assigned plan and private messages after they accept.</p>
            <button className={button} type="button" disabled={busy} onClick={() => void action(async () => {
              const result = await api<{ code: string }>("/coach/invites", post({}));
              setCode(result.code);
            })}>{code ? "Make another invite code" : "Make invite code"}</button>
            {code && <p role="status" className="break-all font-mono text-lg font-semibold">{code}</p>}
          </>}
          <form className="space-y-3 border-t border-current/20 pt-4" onSubmit={e => submit(e, f => {
            const form = e.currentTarget;
            void action(() => api("/coach/accept", post({ code: String(f.get("code")).trim(), display_name: String(f.get("display_name")).trim() })), () => { form.reset(); setNotice("Pairing accepted."); });
          })}>
            <Field title="Coach’s invite code"><input name="code" className={input} autoComplete="off" required maxLength={100} /></Field>
            <Field title="Your display name"><input name="display_name" className={input} required maxLength={60} /></Field>
            <label className="flex items-start gap-2 text-sm"><input name="consent" type="checkbox" required className="mt-1" />I agree to share this name and use a private workspace with this coach. My workout results are only sent after I confirm a check-in.</label>
            <button className={button} disabled={busy}>Accept invite</button>
          </form>
        </Card>
        <Card title="Your pairings">
          {!partner ? <p className={subtle}>No active pairings yet. Make an invite code or accept one from your coach.</p> : <>
            <Field title="Active pairing"><select name="relationship_id" className={input} value={partner.id} onChange={e => changePartner(Number(e.target.value))}>
              {activePairings.map(item => <option key={item.id} value={item.id} className="text-black">{item.display_name} · {item.role === "coach" ? "your trainee" : "your coach"}</option>)}
            </select></Field>
            {!revoke ? <button className={button} type="button" onClick={() => setRevoke(true)}>End pairing</button> : <div className="space-y-2">
              <p className={subtle}>End pairing with {partner.display_name}? You will no longer be able to use this shared workspace.</p>
              <div className="flex flex-wrap gap-2"><button className={button} type="button" disabled={busy} onClick={() => setRevoke(false)}>Keep pairing</button>
              <button className={button} type="button" disabled={busy} onClick={() => void action(() => api(`/relationships/${partner.id}`, { method: "DELETE" }), () => { setRevoke(false); setDraft(undefined); select(undefined); setNotice("Pairing ended."); })}>Confirm end pairing</button></div>
            </div>}
          </>}
        </Card>
      </aside>
      <div className="min-w-0">
        {!partner ? <Card title="Training plans"><p className={subtle}>Paired plans, check-ins, and chat appear here after an invite is accepted.</p></Card> : <>
          {nextPlan && <section aria-labelledby="next-coach-workout" className="mb-5 space-y-3 rounded-xl border border-current/20 p-4 sm:p-5">
            <p className="font-mono text-xs uppercase tracking-widest">{nextPlan.scheduled_date === today ? "Today’s workout" : nextPlan.scheduled_date > today ? "Next assigned workout" : "Outstanding workout"}</p>
            <h2 id="next-coach-workout" className="text-2xl font-semibold break-words">{nextPlan.title}</h2>
            <p className={subtle}>{nextPlan.exercises.length} exercises · {nextPlan.scheduled_date}</p>
            {nextPlan.exercises.some(move => move.exercise === "pullup" || move.exercise === "latpulldown") &&
              <p className={subtle}>Equipment: {[
                nextPlan.exercises.some(move => move.exercise === "pullup") ? "pull-up bar" : "",
                nextPlan.exercises.some(move => move.exercise === "latpulldown") ? "cable machine" : "",
              ].filter(Boolean).join(" and ")}. If you don’t have it, ask your coach for a swap.</p>}
            <Link className={primary} href={`/workout?coachPlan=${nextPlan.id}`}>Start assigned workout</Link>
          </section>}
          <Card title="Training plans">
            <p className={subtle}><strong>{weekly.filter(item => item.completed).length} of {weekly.length}</strong> planned sessions completed this week (Monday–Sunday).</p>
            {partner.role === "coach" && <PlanForm key={partner.id} busy={busy} add={(payload, reset) => void action(() => api("/plans", post({ relationship_id: partner.id, ...payload })), () => { reset(); setNotice("Plan assigned."); })} />}
            {!plans.length && <p className={subtle}>No plans have been assigned.</p>}
            <ul className="space-y-3">
              {plans.map(plan => <li key={plan.id} className="space-y-2 rounded-md border border-current/20 p-3">
                <p className="font-semibold [overflow-wrap:anywhere]">{plan.title} <span className={subtle}>· {plan.scheduled_date} · {plan.completed ? "Completed" : "Planned"}</span></p>
                <ul className="space-y-2">{plan.exercises.map((move, index) => <li key={index} className="flex flex-wrap items-center justify-between gap-2">
                  <span className={subtle}>{MOVES[move.exercise] ?? move.exercise} · {move.sets} × {move.reps}</span>
                  {partner.role === "trainee" && isMove(move.exercise) && <Link className={button} href={`/workout?exercise=${move.exercise}&coachPlan=${plan.id}`}>Start {MOVES[move.exercise]}</Link>}
                </li>)}</ul>
              </li>)}
            </ul>
          </Card>
          <Card title="Private check-ins">
            {partner.role === "trainee" && <>
              {!currentDraft && receipts.some(receipt => receipt.planId === null || plans.some(plan => plan.id === receipt.planId)) && <div className="space-y-2 rounded-md border border-current/20 p-3">
                <p className={subtle}>Tracker counts on this device. Select a result to preview before sharing it with {partner.display_name}.</p>
                {receipts.map((receipt, index) => {
                  const plan = plans.find(item => item.id === receipt.planId);
                  if (receipt.planId !== null && !plan) return null;
                  const move = plan?.exercises.find(item => item.exercise === receipt.exercise);
                  return <button className={button + " mr-2"} type="button" key={index} disabled={busy} onClick={() => {
                    setReceiptIndex(index);
                    setDraft({ relationship_id: partner.id, exercise: receipt.exercise, reps: receipt.reps, source: "tracked",
                      ...(plan && move ? { plan_id: plan.id, planned_reps: move.sets * move.reps } : {}) });
                  }}>Preview {MOVES[receipt.exercise]} · {receipt.reps} reps</button>;
                })}
              </div>}
              <CheckinForm key={partner.id} busy={busy} partner={partner} plans={plans} draft={currentDraft} preview={next => { setReceiptIndex(undefined); setDraft(next); }} send={payload => void action(() => api("/checkins", post(payload)), () => {
                if (receiptIndex !== undefined) {
                  const remaining = receipts.filter((_, index) => index !== receiptIndex);
                  setReceipts(remaining);
                  try {
                    window.sessionStorage.setItem(QUEUE, JSON.stringify(remaining));
                    window.sessionStorage.removeItem(HANDOFF);
                  } catch { /* In-memory queue remains valid. */ }
                }
                setReceiptIndex(undefined);
                setDraft(undefined);
                setNotice("Check-in sent.");
              })} />
            </>}
            {!data.checkins.some(item => item.relationship_id === partner.id) && <p className={subtle}>No check-ins shared yet.</p>}
            <ul className="space-y-2">
              {data.checkins.filter(item => item.relationship_id === partner.id).map(item => <li key={item.id} className="rounded-md border border-current/20 p-3">
                <p className="font-semibold">{MOVES[item.exercise] ?? item.exercise} · {item.reps} reps <span className={subtle}>· {item.source === "tracked" ? "Tracker count" : "Manually entered"}</span></p>
                {item.planned_reps != null && <p className={subtle}>Planned: {item.planned_reps} reps</p>}
                {item.note && <p className="whitespace-pre-wrap break-words text-sm">{item.note}</p>}
                <time className={subtle} dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time>
              </li>)}
            </ul>
          </Card>
          <Chat key={partner.id} partner={partner} onExpired={() => setExpired(true)} onUnavailable={closeUnavailablePairing} />
        </>}
      </div>
    </div>
  </>;
}

function PlanForm({ busy, add }: { busy: boolean; add: (payload: { title: string; scheduled_date: string; exercises: Exercise[] }, reset: () => void) => void }) {
  const freshRow = (): Exercise => ({ exercise: "squat", sets: 3, reps: 10 });
  const [exercises, setExercises] = useState<Exercise[]>([freshRow()]);
  const duplicate = new Set(exercises.map(row => row.exercise)).size !== exercises.length;
  function update(index: number, patch: Partial<Exercise>) {
    setExercises(items => items.map((row, i) => i === index ? { ...row, ...patch } : row));
  }
  return <form className="space-y-3 rounded-md border border-current/20 p-3" onSubmit={e => {
    e.preventDefault();
    if (duplicate) return;
    const form = e.currentTarget;
    const values = new FormData(form);
    const title = String(values.get("title")).trim();
    if (!title) return;
    add({ title, scheduled_date: String(values.get("scheduled_date")), exercises }, () => { form.reset(); setExercises([freshRow()]); });
  }}>
    <h3 className="font-semibold">Assign a plan</h3>
    <div className="grid gap-2 sm:grid-cols-2">
      <Field title="Plan title"><input name="title" className={input} required maxLength={100} /></Field>
      <Field title="Scheduled date"><input name="scheduled_date" className={input} type="date" required defaultValue={dateKey(new Date())} /></Field>
    </div>
    {exercises.map((row, i) => <fieldset key={i} className="space-y-2">
      <legend className={subtle}>Exercise {i + 1}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="col-span-2 sm:col-span-1"><Field title="Exercise"><MoveSelect name={`exercise-${i}`} value={row.exercise} change={exercise => update(i, { exercise })} /></Field></div>
        <Field title="Sets"><input name={`sets-${i}`} type="number" min={1} max={20} required className={input} value={row.sets || ""} onChange={e => update(i, { sets: Number(e.target.value) })} /></Field>
        <Field title="Reps per set"><input name={`reps-${i}`} type="number" min={1} max={300} required className={input} value={row.reps || ""} onChange={e => update(i, { reps: Number(e.target.value) })} /></Field>
      </div>
      {exercises.length > 1 && <button type="button" className={button} onClick={() => setExercises(rows => rows.filter((_, idx) => i !== idx))}>Remove exercise {i + 1}</button>}
    </fieldset>)}
    {duplicate && <p role="status" className={subtle}>Choose each exercise once and use sets for repeats.</p>}
    <div className="flex flex-wrap gap-2">
      <button className={button} type="button" disabled={busy || exercises.length >= Object.keys(MOVES).length} onClick={() => setExercises(rows => [...rows, { ...freshRow(), exercise: (Object.keys(MOVES) as Move[]).find(move => !rows.some(row => row.exercise === move)) ?? "squat" }])}>Add exercise</button>
      <button className={primary} disabled={busy || duplicate}>Assign plan</button>
    </div>
  </form>;
}

function CheckinForm({ busy, partner, plans, draft, preview, send }: {
  busy: boolean; partner: Partner; plans: Plan[]; draft?: Draft; preview: (draft?: Draft) => void; send: (draft: Draft) => void;
}) {
  const [planId, setPlanId] = useState("");
  const plan = plans.find(item => String(item.id) === planId);
  if (draft) return <form className="space-y-3 rounded-md border border-current/20 p-3" onSubmit={e => {
    e.preventDefault();
    const note = String(new FormData(e.currentTarget).get("note")).trim();
    send({ ...draft, ...(note ? { note } : {}) });
  }}>
    <h3 className="font-semibold">Preview for {partner.display_name}</h3>
    <p>{MOVES[draft.exercise]} · {draft.reps} reps · {draft.source === "tracked" ? "Counted by FitVision" : "Manually entered"}</p>
    {draft.planned_reps != null && <p className={subtle}>Planned for this exercise: {draft.planned_reps} reps</p>}
    <p className={subtle}>Only this count and the note below are shared with this coach. No camera footage is sent.</p>
    <Field title="Optional note"><textarea name="note" className={input} rows={2} maxLength={500} defaultValue={draft.note} /></Field>
    <div className="flex flex-wrap gap-2"><button className={button} type="button" disabled={busy} onClick={() => preview(undefined)}>Cancel preview</button>
    <button className={primary} disabled={busy}>Send check-in</button></div>
  </form>;
  return <form className="space-y-3" onSubmit={e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const exercise = form.get("exercise");
    const reps = Number(form.get("reps"));
    if (!isMove(exercise) || !Number.isInteger(reps) || reps < 0) return;
    const planned = plan?.exercises.find(move => move.exercise === exercise);
    preview({ relationship_id: partner.id, exercise, reps, source: "manual", ...(plan && planned ? { plan_id: plan.id, planned_reps: planned.sets * planned.reps } : {}) });
  }}>
    <p className={subtle}>Send a tracker count after a workout, or enter the count yourself below.</p>
    <Field title="Related plan (optional)"><select name="plan_id" className={input} value={planId} onChange={e => setPlanId(e.target.value)}>
      <option value="" className="text-black">No assigned plan</option>{plans.map(item => <option className="text-black" key={item.id} value={item.id}>{item.title}</option>)}
    </select></Field>
    <div className="grid grid-cols-2 gap-2">
      <Field title="Exercise">{plan ? <select name="exercise" className={input}>{plan.exercises.map(item => <option key={item.exercise} className="text-black" value={item.exercise}>{MOVES[item.exercise]}</option>)}</select> : <MoveSelect />}</Field>
      <Field title="Reps completed"><input className={input} name="reps" type="number" required min={0} max={5000} /></Field>
    </div>
    <button className={button} disabled={busy}>Preview manual check-in</button>
  </form>;
}

function Chat({ partner, onExpired, onUnavailable }: {
  partner: Partner;
  onExpired: () => void;
  onUnavailable: (id: number) => void;
}) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [problem, setProblem] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const requestId = useRef(0);
  const [refresh, setRefresh] = useState(0);
  const expired = useRef(onExpired);
  const path = `/relationships/${partner.id}/messages`;
  useEffect(() => {
    let pending: AbortController | undefined;
    async function read() {
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      const id = ++requestId.current;
      try {
        const result = await api<{ messages: Message[] }>(path, { signal: controller.signal });
        if (controller.signal.aborted || id !== requestId.current) return;
        setProblem("");
        setMessages(result.messages);
      } catch (error) {
        if (controller.signal.aborted || id !== requestId.current) return;
        if (error instanceof RequestError && error.status === 401) expired.current();
        else if (error instanceof RequestError && (error.status === 404 || error.status === 403)) onUnavailable(partner.id);
        else setProblem("Messages could not refresh.");
      }
    }
    void read();
    const timer = window.setInterval(() => { if (!document.hidden && !sendingRef.current) void read(); }, 15000);
    return () => { pending?.abort(); window.clearInterval(timer); };
  }, [path, partner.id, refresh, onUnavailable]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setProblem("");
    ++requestId.current;
    try {
      await api(path, post({ text: clean }));
      setText("");
      setRefresh(value => value + 1);
    } catch (error) {
      if (error instanceof RequestError && error.status === 401) expired.current();
      else if (error instanceof RequestError && error.status === 404) onUnavailable(partner.id);
      else setProblem("Could not confirm your message. Refresh before sending it again.");
    } finally { sendingRef.current = false; setSending(false); }
  }
  return <Card title={`Chat with ${partner.display_name}`}>
    <p className={subtle}>Private to this pairing. Messages refresh here; no notifications are sent.</p>
    {problem && <p role="alert">{problem}</p>}
    {messages === null && !problem && <p role="status">Loading messages…</p>}
    {messages?.length === 0 && <p className={subtle}>No messages yet.</p>}
    <ol className="max-h-80 space-y-2 overflow-auto" aria-label="Messages">
      {messages?.map(message => <li key={message.id} className="rounded-md border border-current/20 p-3">
        <p className="text-xs font-semibold">{message.mine ? "You" : partner.display_name} · <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time></p>
        <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm">{message.text}</p>
      </li>)}
    </ol>
    <form className="space-y-2" onSubmit={send}>
      <Field title="Message"><textarea rows={2} name="text" className={input} maxLength={1000} required value={text} onChange={e => setText(e.target.value)} disabled={sending} /></Field>
      <div className="flex flex-wrap gap-2"><button className={primary} disabled={sending || !text.trim()}>{sending ? "Sending…" : "Send message"}</button>
      <button className={button} type="button" disabled={sending} onClick={() => setRefresh(value => value + 1)}>Refresh messages</button></div>
    </form>
  </Card>;
}
