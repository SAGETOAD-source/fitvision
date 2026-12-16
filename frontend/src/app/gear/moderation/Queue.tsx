"use client";

import React, { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useOptionalAuth } from "@/components/auth/AuthProvider";
import { checkoutDestination, REPORT_REASONS, type ReportReason } from "../gearData";
import styles from "../gear.module.css";

type Report = {
  id: number; listing_id: number; title: string; merchant_url: string; seller_name: string;
  reason: ReportReason; note?: string | null; status: "pending" | "dismissed" | "hidden";
  created_at: string; held?: boolean; moderation_held?: boolean; listing_available?: boolean; available?: boolean;
};
type Result = { state: "busy" | "denied" | "expired" | "error" } | { state: "ready"; reports: Report[] };
type Decision = { kind: "hide" | "restore"; id: number };

const endpoint = "/api/gear/moderation";
const timestamp = (iso: string) => Number.isNaN(Date.parse(iso)) ? "Time unavailable" : new Date(iso).toLocaleString();

export default function Queue() {
  const { user, isLoading } = useOptionalAuth();
  return <div className={styles.shell}>
    <header className={styles.hero}>
      <p className={styles.kicker}>FITVISION <span aria-hidden="true">/</span> FIELD SUPPLY</p>
      <h1>Gear review queue<span>.</span></h1>
      <p>Private review of reported gear listings.</p>
      <Link className={styles.textLink} href="/gear">Back to gear catalogue</Link>
    </header>
    {isLoading ? <p className={styles.queue} role="status">Checking your sign-in…</p>
      : user ? <StaffQueue key={user.id} /> : <SignIn />}
  </div>;
}
function SignIn() {
  return <div className={styles.queue}><Link className={styles.textLink} href="/login?next=%2Fgear%2Fmoderation">Sign in to review gear reports</Link></div>;
}

function StaffQueue() {
  const [result, setResult] = useState<Result>({ state: "busy" });
  const [reload, setReload] = useState(0);
  const [view, setView] = useState<"pending" | "hidden" | "dismissed">("pending");
  const [offset, setOffset] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState<Decision>();
  const mutationPending = useRef(false);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const query = new URLSearchParams();
        if (view !== "pending") query.set("status", view);
        if (offset) query.set("offset", String(offset));
        const response = await fetch(query.size ? `${endpoint}?${query}` : endpoint, { cache: "no-store", credentials: "same-origin", signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response.status === 401) { setResult({ state: "expired" }); return; }
        if (response.status === 403 || response.status === 404) { setResult({ state: "denied" }); return; }
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (data?.can_moderate !== true) { setResult({ state: "denied" }); return; }
        if (!Array.isArray(data.reports)) throw new Error();
        setResult({ state: "ready", reports: data.reports as Report[] });
      } catch {
        if (!controller.signal.aborted) setResult({ state: "error" });
      }
    }
    void load();
    return () => controller.abort();
  }, [reload, view, offset]);
  useEffect(() => { if (decision) confirmButton.current?.focus(); }, [decision]);

  function refresh() {
    setDecision(undefined);
    setResult({ state: "busy" });
    setReload(value => value + 1);
  }

  async function mutate(report: Report, action: "dismiss" | "hide" | "restore", note: string) {
    if (mutationPending.current || result.state !== "ready") return;
    if (action === "hide" && (decision?.kind !== "hide" || decision.id !== report.id)) return;
    if (action === "restore" && (decision?.kind !== "restore" || decision.id !== report.id)) return;
    mutationPending.current = true;
    setBusy(true);
    setNotice("");
    setError("");
    const path = action === "restore" ? `/listings/${report.listing_id}/restore` : `/reports/${report.id}/resolve`;
    try {
      const response = await fetch(endpoint + path, {
        method: "POST", cache: "no-store", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(action !== "restore" ? { action } : {}), ...(note ? { note } : {}) }),
      });
      if (response.status === 401 || response.status === 403) {
        setDecision(undefined);
        setResult({ state: response.status === 401 ? "expired" : "denied" });
        return;
      }
      if (!response.ok) {
        if (response.status === 409 || response.status === 404) { refresh(); setError("This report or listing changed. Review the refreshed queue."); return; }
        if (response.status === 429) { setError("Too many changes. Wait before trying again."); return; }
        throw new Error();
      }
      setNotice(action === "hide" ? "Listing hidden from public view." : action === "restore" ? "Moderation hold removed. Seller visibility settings are unchanged." : "Report dismissed.");
      refresh();
    } catch {
      setError("Could not confirm the change. Refresh before retrying.");
    } finally {
      setBusy(false);
      mutationPending.current = false;
    }
  }
  if (result.state === "expired") return <SignIn />;
  if (result.state === "denied") return <p className={styles.queue} role="status">This page is restricted to authorized FitVision moderators.</p>;
  if (result.state === "error") return <div className={styles.queue}>
    <p role="alert">Could not load the review queue.</p>
    <button className={styles.control} type="button" onClick={refresh}>Retry</button>
  </div>;
  if (result.state === "busy") return <p className={styles.queue} role="status">Loading review queue…</p>;
  if (result.state !== "ready") return null;

  function selectView(next: "pending" | "hidden" | "dismissed") {
    if (next === view || busy) return;
    setView(next);
    setOffset(0);
    setDecision(undefined);
    setError("");
    setResult({ state: "busy" });
  }
  function movePage(delta: number) {
    setOffset(value => Math.max(0, value + delta));
    setDecision(undefined);
    setResult({ state: "busy" });
  }
  const reports = result.reports;
  return <section className={styles.queue} aria-labelledby="moderation-reports">
    <div className={styles.toolbar}>
      <h2 id="moderation-reports" ref={reviewHeading} tabIndex={-1}>Reports · {view === "pending" ? "Pending" : view === "hidden" ? "Hidden decisions" : "Dismissed decisions"}</h2>
      <button className={styles.control} type="button" disabled={busy} onClick={() => { setError(""); refresh(); }}>Refresh reports</button>
    </div>
    <div role="status">{busy ? "Saving review decision…" : notice}</div>
    {error && <p role="alert">{error}</p>}
    <div className={styles.actions} role="group" aria-label="Report status">
      <button type="button" className={styles.control} aria-pressed={view === "pending"} onClick={() => selectView("pending")}>Pending</button>
      <button type="button" className={styles.control} aria-pressed={view === "hidden"} onClick={() => selectView("hidden")}>Hidden decisions</button>
      <button type="button" className={styles.control} aria-pressed={view === "dismissed"} onClick={() => selectView("dismissed")}>Dismissed decisions</button>
    </div>
    <p className={styles.sellerName}>Reported domains are text only. This queue does not load merchant pages or previews.</p>
    {reports.length === 0 && <p className={styles.empty}>No gear reports found.</p>}
    <ol>
      {reports.map((report, index) => {
        const merchant = checkoutDestination(report.merchant_url);
        const held = report.held === true || report.moderation_held === true;
        const hasListing = report.listing_available !== false && report.available !== false;
        const canRestore = held && hasListing && !reports.slice(0, index).some(item => (
          item.listing_id === report.listing_id && (item.held === true || item.moderation_held === true) && item.listing_available !== false && item.available !== false
        ));
        const selected = decision?.id === report.id ? decision : undefined;
        const reason = Object.prototype.hasOwnProperty.call(REPORT_REASONS, report.reason) ? REPORT_REASONS[report.reason] : "Unspecified reason";
        function onSubmit(event: FormEvent<HTMLFormElement>) {
          event.preventDefault();
          const note = String(new FormData(event.currentTarget).get("note") ?? "").trim();
          if (selected) void mutate(report, selected.kind, note);
          else if (report.status === "pending") void mutate(report, "dismiss", note);
        }
        return <li className={styles.queueItem} key={report.id}>
          <div className={styles.managerHead}>
            <h3>{report.title}</h3>
            <span className={styles.kicker}>{held ? "On moderation hold" : report.status}</span>
          </div>
          <p>{reason} · {report.seller_name}</p>
          <p className={styles.sellerName}>Merchant domain: <span className={styles.queueDomain}>{merchant?.hostname ?? "Unavailable or invalid"}</span></p>
          <time className={styles.sellerName} dateTime={report.created_at}>{timestamp(report.created_at)}</time>
          {report.note && <p className={styles.queueNote}>{report.note}</p>}
          {(report.status === "pending" || canRestore) && <form onSubmit={onSubmit} className={styles.queueActions} aria-label={`Review report ${report.id}`}>
            <label>Optional staff note<textarea name="note" maxLength={500} rows={2} disabled={busy} /></label>
            {selected ? <>
              <p role="status">{selected.kind === "hide"
                ? "Hide this listing from the public catalogue? This keeps the seller’s settings intact."
                : "Remove the moderation hold? The listing will return to the catalogue only if the seller has it published."}</p>
              <div className={styles.actions}>
                <button ref={confirmButton} className={styles.primary} type="submit" disabled={busy}>{selected.kind === "hide" ? "Confirm hide" : "Confirm restore"}</button>
                <button className={styles.control} type="button" disabled={busy} onClick={() => { setDecision(undefined); reviewHeading.current?.focus(); }}>Cancel decision</button>
              </div>
            </> : <div className={styles.actions}>
              {report.status === "pending" && <button className={styles.control} type="submit" disabled={busy}>Dismiss report</button>}
              {report.status === "pending" && !held && hasListing && <button className={styles.control} type="button" disabled={busy} onClick={() => setDecision({ kind: "hide", id: report.id })}>Hide listing</button>}
              {canRestore && <button className={styles.control} type="button" disabled={busy} onClick={() => setDecision({ kind: "restore", id: report.id })}>Restore listing</button>}
            </div>}
          </form>}
        </li>;
      })}
    </ol>
    {(offset > 0 || reports.length >= 25) && <div className={styles.actions} aria-label="Report pages">
      <button className={styles.control} type="button" disabled={offset === 0 || busy} onClick={() => movePage(-25)}>Previous page</button>
      <button className={styles.control} type="button" disabled={reports.length < 25 || offset >= 10000 || busy} onClick={() => movePage(25)}>Next page</button>
    </div>}
  </section>;
}
