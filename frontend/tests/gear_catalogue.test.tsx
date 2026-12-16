import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import GearCatalogue from "@/app/gear/GearCatalogue";
import type { SellerListing } from "@/app/gear/gearData";

const auth = vi.hoisted(() => ({ user: null as { id: number } | null, isLoading: false }));
vi.mock("@/components/auth/AuthProvider", () => ({ useOptionalAuth: () => auth }));

const listing: SellerListing = {
  id: 7,
  title: "Training mat",
  category: "mats",
  description: "A seller’s published listing.",
  currency: "INR",
  price_minor: 41950,
  merchant_url: "https://seller.example.com/mat",
  seller_name: "Trail shop",
  active: true,
};

afterEach(() => {
  auth.user = null;
  vi.unstubAllGlobals();
});

describe("gear catalogue and seller dashboard", () => {
  it("shows actual seller attribution and external navigation without fetching the merchant", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ listings: [listing] }));
    vi.stubGlobal("fetch", fetcher);
    render(<GearCatalogue />);
    expect(await screen.findByRole("heading", { name: "Training mat" })).toBeTruthy();
    expect(screen.getByText("Seller-listed, not verified.")).toBeTruthy();
    expect(screen.getByText("Trail shop")).toBeTruthy();
    const destination = screen.getByRole("link", { name: /Open seller site/i });
    expect(destination.getAttribute("href")).toBe(listing.merchant_url);
    expect(destination.getAttribute("rel")).toContain("noreferrer");
    expect(destination.textContent).toContain("seller.example.com");
    expect(fetcher.mock.calls.every(([url]) => url.startsWith("/api/gear?"))).toBe(true);
    expect(screen.getByRole("link", { name: "Sign in to publish gear" }).getAttribute("href")).toContain("?next=");
  });

  it("enrolls a signed-in seller, publishes real input and hides the listing", async () => {
    auth.user = { id: 17 };
    let enabled = false;
    let active: boolean | null = null;
    const calls: Array<{ path: string; method: string; body: Record<string, unknown> }> = [];
    vi.stubGlobal("fetch", vi.fn((path: string, options?: RequestInit) => {
      const method = options?.method ?? "GET";
      const body = options?.body ? JSON.parse(String(options.body)) : {};
      calls.push({ path, method, body });
      if (path.startsWith("/api/gear?")) {
        return Promise.resolve(Response.json({ listings: active ? [listing] : [] }));
      }
      if (path === "/api/gear/seller") {
        if (method === "POST") enabled = true;
        return Promise.resolve(Response.json({ enabled, display_name: enabled ? "Trail shop" : null, listings: [] }));
      }
      if (path === "/api/gear/seller/listings" && method === "POST") {
        active = true;
        return Promise.resolve(Response.json(listing, { status: 201 }));
      }
      if (path === "/api/gear/seller/listings/7" && method === "PATCH") {
        active = Boolean(body.active);
        return Promise.resolve(Response.json({ ...listing, active }));
      }
      throw new Error("Unexpected request");
    }));

    render(<GearCatalogue />);
    await screen.findByText("Nothing on the shelf yet.");
    const name = await screen.findByLabelText("Public seller name");
    fireEvent.change(name, { target: { value: "Trail shop" } });
    fireEvent.submit(screen.getByRole("form", { name: "Seller profile" }));
    await screen.findByText("Seller profile created.");
    fireEvent.click(screen.getByRole("button", { name: "New listing" }));
    const form = within(screen.getByRole("form", { name: "New listing" }));
    fireEvent.change(form.getByLabelText("Title"), { target: { value: "Training mat" } });
    fireEvent.change(form.getByLabelText("Category"), { target: { value: "mats" } });
    fireEvent.change(form.getByLabelText("Description"), { target: { value: "A seller’s published listing." } });
    fireEvent.change(form.getByLabelText("Price"), { target: { value: "419.50" } });
    fireEvent.change(form.getByLabelText(/Merchant page/), { target: { value: listing.merchant_url } });
    fireEvent.submit(screen.getByRole("form", { name: "New listing" }));

    await screen.findByRole("heading", { name: "Training mat" });
    expect(calls.find(call => call.method === "POST" && call.path.endsWith("listings"))?.body.price_minor).toBe(41950);
    fireEvent.click(screen.getByRole("button", { name: /Hide Training mat/i }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Training mat" })).toBeNull());
    expect(await screen.findByText("Listing hidden.")).toBeTruthy();
    expect(calls.find(call => call.method === "PATCH")?.body).toEqual({ active: false });
  });
});
