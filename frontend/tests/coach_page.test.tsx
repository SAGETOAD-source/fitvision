import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CoachPage from "@/app/coach/page";

const session = vi.hoisted(() => ({ user: { id: 1 }, isLoading: false }));
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => session }));
const fetchMock = vi.fn();
const snapshot = {
  coach_enabled: false, relationships: [{ id: 3, role: "trainee", display_name: "Coach K" }],
  plans: [{ id: 7, relationship_id: 3, title: "First session", scheduled_date: "2026-12-17",
    exercises: [{ exercise: "squat", sets: 2, reps: 8 }], completed: false }], checkins: [],
};
const json = (value: unknown) => new Response(JSON.stringify(value), { status: 200 });
const sent = (suffix: string) => fetchMock.mock.calls.filter(([path, init]) => String(path).endsWith(suffix) && init?.method === "POST");
beforeEach(() => {
  session.user = { id: 1 };
  window.sessionStorage.clear();
  fetchMock.mockImplementation(async (path: string) => path.endsWith("/me") ? json(snapshot) : path.endsWith("/messages") ? json({ messages: [] }) : json({}));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); fetchMock.mockReset(); });

describe("private coach workspace", () => {
  it("offers sign-in without a workspace request when signed out", () => {
    session.user = null as unknown as { id: number };
    render(<CoachPage />);
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?next=%2Fcoach");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not show a receipt left in the tab by another account", async () => {
    window.sessionStorage.setItem("fitvision.coach-checkins", JSON.stringify([
      { ownerId: 77, planId: null, exercise: "squat", reps: 9 },
    ]));
    render(<CoachPage />);
    await screen.findByRole("heading", { name: "Training plans" });
    expect(screen.queryByRole("button", { name: "Preview Squat · 9 reps" })).not.toBeInTheDocument();
    expect(sent("/checkins")).toHaveLength(0);
  });

  it("requires an explicit send from a tracked preview and retains other receipts", async () => {
    window.sessionStorage.setItem("fitvision.coach-checkins", JSON.stringify([
      { ownerId:1, planId: 7, exercise: "squat", reps: 9 }, { ownerId:1, planId: null, exercise: "pushup", reps: 4 },
    ]));
    render(<CoachPage />);
    const start = await screen.findByRole("link", { name: "Start Squat" });
    expect(start).toHaveAttribute("href", "/workout?exercise=squat&coachPlan=7");
    expect(sent("/checkins")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Preview Squat · 9 reps" }));
    expect(screen.getByText(/Counted by FitVision/)).toBeInTheDocument();
    expect(sent("/checkins")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Send check-in" }));
    await waitFor(() => expect(sent("/checkins")).toHaveLength(1));
    expect(JSON.parse(sent("/checkins")[0][1].body)).toEqual({
      relationship_id: 3, plan_id: 7, exercise: "squat", reps: 9, planned_reps: 16, source: "tracked",
    });
    expect(await screen.findByRole("button", { name: "Preview Push-up · 4 reps" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Preview Squat · 9 reps" })).not.toBeInTheDocument();
  });

  it("labels self-entered reps as manual and requires an explicit chat send", async () => {
    render(<CoachPage />);
    fireEvent.change(await screen.findByLabelText("Reps completed"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Preview manual check-in" }));
    expect(screen.getByText(/Manually entered/)).toBeInTheDocument();
    expect(sent("/checkins")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Send check-in" }));
    await waitFor(() => expect(sent("/checkins")).toHaveLength(1));
    expect(JSON.parse(sent("/checkins")[0][1].body).source).toBe("manual");
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Session done" } });
    expect(sent("/messages")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(sent("/messages")).toHaveLength(1));
    expect(JSON.parse(sent("/messages")[0][1].body)).toEqual({ text: "Session done" });
  });

  it("requires pairing consent before offering a join and a second action before revoke", async () => {
    render(<CoachPage />);
    fireEvent.change(await screen.findByLabelText("Coach’s invite code"), { target: { value: "ABC123" } });
    fireEvent.change(screen.getByLabelText("Your display name"), { target: { value: "Trainee" } });
    expect(screen.getByRole("checkbox")).toBeRequired();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Accept invite" }));
    await waitFor(() => expect(sent("/coach/accept")).toHaveLength(1));
    expect(JSON.parse(sent("/coach/accept")[0][1].body)).toEqual({ code: "ABC123", display_name: "Trainee" });
    fireEvent.click(screen.getByRole("button", { name: "End pairing" }));
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Confirm end pairing" }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([path, init]) => path === "/api/community/relationships/3" && init?.method === "DELETE")).toBe(true));
  });

  it("sends the scheduled plan with sets/reps using the selected pairing", async () => {
    fetchMock.mockImplementation(async (path: string) => path.endsWith("/me") ? json({
      ...snapshot, coach_enabled: true, relationships: [{ id: 3, display_name: "Trainee", role: "coach" }],
    }) : path.endsWith("/messages") ? json({ messages: [] }) : json({}));
    render(<CoachPage />);
    fireEvent.change(await screen.findByLabelText("Plan title"), { target: { value: "Practice" } });
    fireEvent.change(screen.getByLabelText("Scheduled date"), { target: { value: "2026-12-17" } });
    fireEvent.click(screen.getByRole("button", { name: "Assign plan" }));
    await waitFor(() => expect(sent("/plans")).toHaveLength(1));
    expect(JSON.parse(sent("/plans")[0][1].body)).toEqual({ relationship_id: 3, title: "Practice", scheduled_date: "2026-12-17", exercises: [{ exercise: "squat", sets: 3, reps: 10 }] });
  });
  it("does not consume a tracked receipt when a canceled preview is followed by a manual check-in", async () => {
    const tracked = [{ ownerId: 1, planId: 7, exercise: "squat", reps: 9 }];
    window.sessionStorage.setItem("fitvision.coach-checkins", JSON.stringify(tracked));
    render(<CoachPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Preview Squat · 9 reps" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel preview" }));
    fireEvent.change(screen.getByLabelText("Reps completed"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Preview manual check-in" }));
    fireEvent.click(screen.getByRole("button", { name: "Send check-in" }));
    await waitFor(() => expect(sent("/checkins")).toHaveLength(1));
    expect(JSON.parse(sent("/checkins")[0][1].body).source).toBe("manual");
    await screen.findByText("Check-in sent.");
    expect(screen.getByRole("button", { name: "Preview Squat · 9 reps" })).toBeInTheDocument();
    expect(JSON.parse(window.sessionStorage.getItem("fitvision.coach-checkins") ?? "[]")).toEqual(tracked);
  });

  it.each(["refresh", "send"])("removes cached data and composer if a chat %s confirms revocation", async action => {
    let revoked = false;
    fetchMock.mockImplementation(async (path: string) => {
      if (path.endsWith("/me")) return json(snapshot);
      if (path.endsWith("/messages")) return revoked
        ? new Response(JSON.stringify({ detail: "Active relationship not found" }), { status: 404 })
        : json({ messages: [{ id: 8, mine: false, text: "Private training note", created_at: "2026-12-17T12:00:00Z" }] });
      return json({});
    });
    render(<CoachPage />);
    await screen.findByText("Private training note");
    if (action === "send") fireEvent.change(screen.getByLabelText("Message"), { target: { value: "A new message" } });
    revoked = true;
    fireEvent.click(screen.getByRole("button", { name: action === "send" ? "Send message" : "Refresh messages" }));
    await waitFor(() => expect(screen.queryByText("Private training note")).not.toBeInTheDocument());
    expect(screen.queryByLabelText("Message")).not.toBeInTheDocument();
    expect(screen.queryByText(/First session/)).not.toBeInTheDocument();
    expect(screen.getByText("This pairing is no longer available.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Refresh workspace" }));
    await waitFor(() => expect(fetchMock.mock.calls.filter(([path]) => path.endsWith("/me"))).toHaveLength(2));
    expect(screen.queryByText("Private training note")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Message")).not.toBeInTheDocument();
  });

  it("does not treat a temporary message failure as a revoked pairing", async () => {
    let unavailable = false;
    fetchMock.mockImplementation(async (path: string) => {
      if (path.endsWith("/me")) return json(snapshot);
      if (path.endsWith("/messages")) return unavailable
        ? new Response(null, { status: 503 })
        : json({ messages: [{ id: 8, mine: false, text: "Existing message", created_at: "2026-12-17T12:00:00Z" }] });
      return json({});
    });
    render(<CoachPage />);
    await screen.findByText("Existing message");
    unavailable = true;
    fireEvent.click(screen.getByRole("button", { name: "Refresh messages" }));
    await screen.findByText("Messages could not refresh.");
    expect(screen.getByLabelText("Message")).toBeInTheDocument();
    expect(screen.getByText("Existing message")).toBeInTheDocument();
  });

});
