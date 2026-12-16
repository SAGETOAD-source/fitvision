"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useOptionalAuth } from "@/components/auth/AuthProvider";
import {
  CATEGORIES, CURRENCIES, REPORT_REASONS, checkoutDestination, formatPrice, parsePriceMinor,
  type Category, type Currency, type Listing, type ListingInput, type Seller, type SellerListing, type ReportReason,
} from "./gearData";
import styles from "./gear.module.css";

const ENDPOINT = "/api/gear";
const PAGE_SIZE = 12;

async function gearRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(ENDPOINT + path, {
    ...options,
    ...(options?.body ? { headers: { "Content-Type": "application/json" } } : {}),
    cache: "no-store",
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) throw new Error("Please sign in again to manage your listings.");
    if (response.status === 429) throw new Error("Too many changes. Wait a moment, then try again.");
    throw new Error(typeof data?.detail === "string" && data.detail.length < 280
      ? data.detail
      : response.status === 422
        ? "Check the listing fields, price and HTTPS merchant link."
        : "The gear catalogue isn’t available right now. Try again.");
  }
  if (!data) throw new Error("Unable to load the gear catalogue. Try again.");
  return data as T;
}

function ListingTile({ listing, canReport, authLoading }: { listing: Listing; canReport: boolean; authLoading: boolean }) {
  const merchant = checkoutDestination(listing.merchant_url);
  return (
    <article className={styles.tile}>
      <p className={styles.kicker}>{CATEGORIES[listing.category]} <span aria-hidden="true">/</span> Seller listed</p>
      <div>
        <h3>{listing.title}</h3>
        <p className={styles.sellerName}>{listing.seller_name}</p>
      </div>
      <p className={styles.description}>{listing.description}</p>
      <p className={styles.price}>{formatPrice(listing.price_minor, listing.currency)} <small>{listing.currency}</small></p>
      {merchant ? (
        <a className={styles.destination} href={merchant.href} target="_blank" rel="noopener noreferrer">
          <span>Open seller site <span aria-hidden="true">↗</span></span>
          <small>{merchant.hostname} · opens in a new tab</small>
        </a>
      ) : <p className={styles.sellerName}>Seller link unavailable.</p>}
      {!authLoading && (canReport ? <ReportListing listing={listing} /> : <Link className={styles.textLink} href="/login?next=%2Fgear">Sign in to report listing</Link>)}
    </article>
  );
}

function ReportListing({ listing }: { listing: Listing }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const reason = useRef<HTMLSelectElement>(null);
  const pending = useRef(false);

  useEffect(() => { if (open) reason.current?.focus(); }, [open]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const values = new FormData(event.currentTarget);
    const selected = String(values.get("reason"));
    if (!Object.prototype.hasOwnProperty.call(REPORT_REASONS, selected)) return;
    const note = String(values.get("note") ?? "").trim();
    setError("");
    setBusy(true);
    pending.current = true;
    try {
      const response = await fetch(`/api/gear/listings/${listing.id}/reports`, {
        method: "POST", cache: "no-store", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: selected as ReportReason, ...(note ? { note } : {}) }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || body?.status !== "received") {
        if (response.status === 401) throw new Error("Sign in again before reporting.");
        if (response.status === 429) throw new Error("Too many reports. Wait before trying again.");
        if (response.status === 404) throw new Error("This listing is no longer available.");
        throw new Error("Could not confirm your report. Please try again.");
      }
      setOpen(false);
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not confirm your report.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <div className={styles.report}>
    <button className={styles.control} type="button" ref={toggle} aria-expanded={open} aria-controls={`listing-report-${listing.id}`}
      aria-label={`Report listing: ${listing.title}`} disabled={busy || sent} onClick={() => { setError(""); setOpen(value => !value); }}>Report listing</button>
    <div id={`listing-report-${listing.id}`} hidden={!open}>
      {open && <form aria-label={`Report ${listing.title}`} onSubmit={send} className={styles.reportForm}>
        <p className={styles.sellerName}>FitVision reviews this privately. The seller does not receive your report. Leave out payment details and passwords.</p>
        <label>Reason<select name="reason" ref={reason} defaultValue="" required>
          <option disabled value="">Choose a reason</option>
          {Object.entries(REPORT_REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Optional note<textarea name="note" maxLength={500} rows={3} placeholder="What should FitVision review?" /></label>
        {error && <p role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Sending…" : "Send report"}</button>
          <button type="button" className={styles.control} disabled={busy} onClick={() => { setOpen(false); toggle.current?.focus(); }}>Cancel report</button>
        </div>
      </form>}
    </div>
    <div role="status">{sent ? "Report received. Thanks for letting us know." : ""}</div>
  </div>;
}

function ListingForm({ item, busy, onSave, onCancel }: {
  item?: SellerListing;
  busy: boolean;
  onSave: (values: ListingInput) => void;
  onCancel?: () => void;
}) {
  const [validation, setValidation] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const price = parsePriceMinor(String(fields.get("price") ?? ""));
    if (price === null) {
      setValidation("Enter a price between 0.01 and 1,000,000.00 with at most two decimal places.");
      return;
    }
    const merchant = String(fields.get("merchant_url") ?? "").trim();
    if (!checkoutDestination(merchant)) {
      setValidation("Enter a public HTTPS merchant URL without credentials or a custom port.");
      return;
    }
    setValidation("");
    onSave({
      title: String(fields.get("title")).trim(),
      category: String(fields.get("category")) as Category,
      description: String(fields.get("description")).trim(),
      price_minor: price,
      currency: String(fields.get("currency")) as Currency,
      merchant_url: merchant,
    });
  }
  return (
    <form className={styles.form} onSubmit={submit} aria-label={item ? "Edit listing" : "New listing"}>
      <label>Title<input name="title" autoComplete="off" required minLength={2} maxLength={100} defaultValue={item?.title} /></label>
      <label>Category<select name="category" defaultValue={item?.category ?? "accessories"}>
        {Object.entries(CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label className={styles.full}>Description<textarea name="description" required minLength={8} maxLength={600} rows={3} defaultValue={item?.description} /></label>
      <label>Price<input name="price" inputMode="decimal" required maxLength={10} placeholder="499.00" defaultValue={item ? (item.price_minor / 100).toFixed(2) : undefined} /></label>
      <label>Currency<select name="currency" defaultValue={item?.currency ?? "INR"}>
        {CURRENCIES.map(currency => <option key={currency}>{currency}</option>)}
      </select></label>
      <label className={styles.full}>Merchant page or checkout URL
        <input name="merchant_url" type="url" required maxLength={500} placeholder="https://your-store.com/product" autoComplete="off" defaultValue={item?.merchant_url} />
        <small>Must use HTTPS. Buyers go to this site to purchase; FitVision never takes payment.</small>
      </label>
      {validation && <p className={styles.full} role="alert">{validation}</p>}
      <div className={styles.full + " " + styles.actions}>
        <button className={styles.primary} type="submit" disabled={busy}>{busy ? "Saving…" : item ? "Save changes" : "Publish listing"}</button>
        {onCancel && <button className={styles.control} type="button" onClick={onCancel} disabled={busy}>Cancel</button>}
      </div>
    </form>
  );
}

function SellerDashboard({ onCatalogueChange }: { onCatalogueChange: () => void }) {
  const { user, isLoading } = useOptionalAuth();
  const userId = user?.id ?? null;
  const [seller, setSeller] = useState<{ id: number; value: Seller } | null>(null);
  const [error, setError] = useState<{ id: number; message: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<number | "create" | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (userId === null) return;
    const controller = new AbortController();
    gearRequest<Seller>("/seller", { signal: controller.signal }).then(
      value => { if (!controller.signal.aborted) setSeller({ id: userId, value }); },
      e => { if (!controller.signal.aborted) setError({ id: userId, message: e.message }); },
    );
    return () => controller.abort();
  }, [userId, revision]);

  const account = seller?.id === userId ? seller.value : null;
  const accountError = error?.id === userId ? error.message : null;

  async function mutate(path: string, method: string, payload: unknown, success: string, listId?: number) {
    if (busy || userId === null) return;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      const changed = await gearRequest<Seller | SellerListing | undefined>(path, {
        method,
        ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
      });
      if (changed && "enabled" in changed) {
        setSeller({ id: userId, value: changed });
      } else {
        setSeller(current => {
          if (!current || current.id !== userId) return current;
          const remaining = current.value.listings.filter(item => item.id !== (listId ?? changed?.id));
          const listings = changed ? [changed, ...remaining].sort((a, b) => b.id - a.id) : remaining;
          return { ...current, value: { ...current.value, listings } };
        });
      }
      setEditing(null);
      setRemoving(null);
      setNotice(success);
      onCatalogueChange();
    } catch (e) {
      setError({ id: userId, message: e instanceof Error ? e.message : "Unable to save. Try again." });
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <p role="status">Checking your sign-in…</p>;
  if (userId === null) return <p><Link className={styles.textLink} href="/login?next=%2Fgear">Sign in to publish gear</Link> with your FitVision account.</p>;
  if (!account) return accountError
    ? <div role="alert"><p>{accountError}</p><button type="button" className={styles.control} onClick={() => { setError(null); setRevision(n => n + 1); }}>Try again</button></div>
    : <p role="status">Loading your seller dashboard…</p>;

  if (!account.enabled && account.enrollment_open === false) return <p>New seller registration is currently closed.</p>;

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const display_name = String(new FormData(event.currentTarget).get("display_name")).trim();
    void mutate("/seller", "POST", { display_name }, account?.enabled ? "Seller name updated." : "Seller profile created.");
  }
  return (
    <div>
      {accountError && <p className={styles.feedback} role="alert">{accountError}</p>}
      <p className={styles.feedback} role="status">{notice}</p>
      <form className={styles.accountForm} key={account.display_name ?? "new"} onSubmit={saveName} aria-label="Seller profile">
        <label>Public seller name<input name="display_name" required minLength={2} maxLength={64} defaultValue={account.display_name ?? ""} /></label>
        <button className={styles.control} type="submit" disabled={busy}>{account.enabled ? "Update seller name" : "Enable seller profile"}</button>
      </form>
      <p className={styles.sellerName}>This name appears publicly with your listings. Your FitVision email is not shown.</p>
      {account.enabled && (
        <div className={styles.manager}>
          <div className={styles.managerHead}>
            <h3>Your listings</h3>
            <p>{account.listings.length} / 20</p>
          </div>
          {account.listings.length === 0 && <p className={styles.sellerName}>You haven’t published any gear yet.</p>}
          {editing === "create" ? <ListingForm busy={busy} onCancel={() => setEditing(null)}
            onSave={values => void mutate("/seller/listings", "POST", values, "Listing published.")} />
            : <button type="button" className={styles.primary} disabled={busy || account.listings.length >= 20}
                onClick={() => { setEditing("create"); setRemoving(null); }}>New listing</button>}
          <ul className={styles.inventory}>
            {account.listings.map(item => {
              const path = `/seller/listings/${item.id}`;
              return (
                <li key={item.id}>
                  <div className={styles.managerHead}>
                    <strong>{item.title}</strong>
                    <span className={styles.kicker}>{item.moderation_held ? "Hidden by FitVision review" : item.active ? "Published" : "Hidden"}</span>
                  </div>
                  {editing === item.id ? <ListingForm key={item.id} item={item} busy={busy} onCancel={() => setEditing(null)}
                    onSave={values => void mutate(path, "PATCH", values, "Listing updated.", item.id)} /> : (
                    <div className={styles.actions}>
                      <button className={styles.control} type="button" disabled={busy} onClick={() => { setEditing(item.id); setRemoving(null); }}>Edit <span className="sr-only">{item.title}</span></button>
                      <button className={styles.control} type="button" disabled={busy || !!item.moderation_held}
                        onClick={() => void mutate(path, "PATCH", { active: !item.active }, item.active ? "Listing hidden." : "Listing published.", item.id)}>
                        {item.active ? "Hide" : "Publish"} <span className="sr-only">{item.title}</span>
                      </button>
                      <button className={styles.control} type="button" disabled={busy} onClick={() => setRemoving(item.id)}>Remove <span className="sr-only">{item.title}</span></button>
                    </div>
                  )}
                  {removing === item.id && (
                    <div className={styles.remove}>
                      <p>Remove this listing permanently?</p>
                      <div className={styles.actions}>
                        <button className={styles.control} type="button" disabled={busy} onClick={() => void mutate(path, "DELETE", undefined, "Listing removed.", item.id)}>Confirm removal</button>
                        <button className={styles.control} type="button" disabled={busy} onClick={() => setRemoving(null)}>Keep listing</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function GearCatalogue() {
  const { user, isLoading } = useOptionalAuth();
  const [category, setCategory] = useState<Category | "">("");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; listings?: Listing[]; error?: string } | null>(null);
  const key = `${category}:${page}:${revision}`;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(PAGE_SIZE * page) });
    if (category) query.set("category", category);
    gearRequest<{ listings: Listing[] }>(`?${query}`, { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setResult({ key, listings: data.listings }); },
      e => { if (!controller.signal.aborted) setResult({ key, error: e.message }); },
    );
    return () => controller.abort();
  }, [category, page, key]);

  const current = result?.key === key ? result : null;
  const listings = current?.listings ?? [];
  function refresh() { setRevision(i => i + 1); }
  return (
    <div className={styles.shell}>
      <header className={styles.hero}>
        <p className={styles.kicker}>FITVISION <span aria-hidden="true">/</span> FIELD SUPPLY</p>
        <h1>Gear catalogue<span>.</span></h1>
        <p>Training equipment listed by independent sellers.</p>
        <a href="#seller-dashboard" className={styles.textLink}>Manage or publish listings <span aria-hidden="true">↓</span></a>
      </header>
      <aside className={styles.disclaimer} aria-label="Seller and payment information">
        <strong>Seller-listed, not verified.</strong> Prices and stock can change. Purchases, delivery and returns happen on the seller’s own site. FitVision does not take payment.
      </aside>
      <section aria-labelledby="gear-listings-title">
        <div className={styles.toolbar}>
          <h2 id="gear-listings-title">Available listings</h2>
          <label>Category<select value={category} onChange={e => { setCategory(e.target.value as Category | ""); setPage(0); }}>
            <option value="">All gear</option>
            {Object.entries(CATEGORIES).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
          </select></label>
        </div>
        {current === null ? <div className={styles.empty} role="status">Loading listed gear…</div>
          : current.error ? <div className={styles.empty} role="alert"><p>{current.error}</p><button type="button" className={styles.control} onClick={refresh}>Try again</button></div>
          : listings.length ? <div className={styles.grid}>{listings.map(listing => <ListingTile listing={listing} key={`${user?.id ?? "guest"}:${listing.id}`} canReport={!!user} authLoading={isLoading} />)}</div>
          : <div className={styles.empty}><strong>{category || page ? "No listings found here." : "Nothing on the shelf yet."}</strong>
              <p>{category || page ? "Choose another category or go back a page." : "Listings will appear here when an independent seller publishes their gear."}</p>
            </div>}
        {(page > 0 || listings.length === PAGE_SIZE) && (
          <nav className={styles.pagination} aria-label="Gear catalogue pages">
            <button className={styles.control} type="button" disabled={page === 0 || !current} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page + 1}</span>
            <button className={styles.control} type="button" disabled={listings.length < PAGE_SIZE || page >= 833} onClick={() => setPage(p => p + 1)}>Next</button>
          </nav>
        )}
      </section>
      <details className={styles.seller} id="seller-dashboard" open>
        <summary>Seller dashboard<span>ACCOUNT / MARKETPLACE</span></summary>
        <SellerDashboard key={user?.id ?? "guest"} onCatalogueChange={refresh} />
      </details>
    </div>
  );
}
