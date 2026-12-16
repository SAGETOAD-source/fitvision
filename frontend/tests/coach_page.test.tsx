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
});
