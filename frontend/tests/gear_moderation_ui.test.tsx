import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import GearCatalogue from "@/app/gear/GearCatalogue";
import Queue from "@/app/gear/moderation/Queue";

const auth = vi.hoisted(() => ({ user: { id: 1 } as { id: number } | null, isLoading: false }));
vi.mock("@/components/auth/AuthProvider", () => ({ useOptionalAuth: () => auth }));
const merchant = "https://untrusted.example.org/path?secret=not-for-display";
const listing = { id: 7, title: "Training mat", seller_name: "Trail shop", description: "Mat listing", category: "mats", currency: "INR", price_minor: 50000, merchant_url: merchant };
const report = { id: 18, listing_id: 7, title: listing.title, seller_name: listing.seller_name, merchant_url: merchant, reason: "unsafe_link", note: "Not the expected page", status: "pending", created_at: "2026-12-17T00:00:00Z", held: false };

beforeEach(() => { auth.user = { id: 1 }; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("gear reports and staff review", () => {
  it("does not open a report for guests; offers sign-in instead", async () => {
    auth.user = null;
    const fetcher = vi.fn(async () => Response.json({ listings: [listing] }));
    vi.stubGlobal("fetch", fetcher);
    render(<GearCatalogue />);
    expect(await screen.findByRole("link", { name: "Sign in to report listing" })).toHaveAttribute("href", "/login?next=%2Fgear");
    expect(fetcher.mock.calls).toHaveLength(1);
  });

  it("submits only after a buyer picks a reason and explicitly sends, with no seller enrollment when closed", async () => {
    const fetcher = vi.fn(async (path: string, _init?: RequestInit) => {
      if (path.endsWith("/seller")) return Response.json({ enabled: false, enrollment_open: false, listings: [] });
      if (path.endsWith("/reports")) return Response.json({ status: "received" }, { status: 201 });
      return Response.json({ listings: [listing] });
    });
    vi.stubGlobal("fetch", fetcher);
    render(<GearCatalogue />);
    fireEvent.click(await screen.findByRole("button", { name: "Report listing: Training mat" }));
    const form = within(screen.getByRole("form", { name: "Report Training mat" }));
    expect(form.getByLabelText("Optional note")).toHaveAttribute("maxlength", "500");
    fireEvent.change(form.getByLabelText("Reason"), { target: { value: "unsafe_link" } });
    fireEvent.change(form.getByLabelText("Optional note"), { target: { value: "Suspicious redirect" } });
    expect(fetcher.mock.calls.filter(([path]) => path.endsWith("/reports"))).toHaveLength(0);
    expect(screen.getByText("New seller registration is currently closed.")).toBeInTheDocument();
    fireEvent.click(form.getByRole("button", { name: "Send report" }));
    expect(await screen.findByText("Report received. Thanks for letting us know.")).toBeInTheDocument();
    const call = fetcher.mock.calls.find(([path]) => path.endsWith("/reports"));
    expect(call?.[0]).toBe("/api/gear/listings/7/reports");
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ reason: "unsafe_link", note: "Suspicious redirect" });
  });

  it.each([403, 200])("does not render reports without explicit staff permission (%s)", async status => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ can_moderate: false, reports: [report] }, { status })));
    render(<Queue />);
    expect(await screen.findByText("This page is restricted to authorized FitVision moderators.")).toBeInTheDocument();
    expect(screen.queryByText(report.note)).not.toBeInTheDocument();
    expect(screen.queryByText("untrusted.example.org")).not.toBeInTheDocument();
  });

  it("shows only merchant hostname text and requires separate confirmation to hide and restore", async () => {
    let held = false;
    const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
      if (path.endsWith("/resolve")) held = true;
      if (path.endsWith("/restore")) held = false;
      return Response.json({ can_moderate: true, reports: [{ ...report, status: held ? "hidden" : "pending", held }] });
    });
    vi.stubGlobal("fetch", fetcher);
    render(<Queue />);
    expect(await screen.findByText("untrusted.example.org")).toBeInTheDocument();
    expect(screen.queryByText(/not-for-display/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(["/gear"]);
    expect(fetcher.mock.calls.every(([path]) => path.startsWith("/api/gear/moderation"))).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Hide listing" }));
    expect(fetcher.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Confirm hide" }));
    expect(await screen.findByText("Listing hidden from public view.")).toBeInTheDocument();
    expect(JSON.parse(String(fetcher.mock.calls.find(([path]) => path.endsWith("/resolve"))?.[1]?.body))).toEqual({ action: "hide" });
    fireEvent.click(screen.getByRole("button", { name: "Restore listing" }));
    expect(fetcher.mock.calls.filter(([path]) => path.endsWith("/restore"))).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Confirm restore" }));
    await waitFor(() => expect(fetcher.mock.calls.find(([path]) => path === "/api/gear/moderation/listings/7/restore")).toBeTruthy());
    expect(await screen.findByText(/Moderation hold removed/)).toBeInTheDocument();
  });
});
