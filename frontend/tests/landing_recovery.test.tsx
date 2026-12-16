import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import RecoveryReadout from "../src/components/landing/RecoveryReadout";
import { recoveryTrace } from "../src/components/landing/recoveryTrace";

describe("recorded recovery readout", () => {
  it("reflects the three states of the verified fixture without inventing a rep", () => {
    const [counted, lost, returned] = recoveryTrace.stages;
    expect(counted.status).toBe("active");
    expect(lost.status).toBe("body_not_visible");
    expect(returned.status).toBe("active");
    expect(counted.reps).toBeGreaterThan(0);
    expect(lost.reps).toBe(counted.reps);
    expect(returned.reps).toBe(counted.reps);
  });

  it("shows the framing cue only during tracking loss and does not mount a camera or video", () => {
    const { container } = render(<RecoveryReadout />);
    const summary = screen.getByText("What if you step out of frame?").closest("summary")!;
    fireEvent.click(summary);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Full body in frame.");
    fireEvent.click(screen.getByRole("button", { name: "Tracking lost" }));
    expect(status).toHaveTextContent("Step back");
    expect(within(status).getByText(String(recoveryTrace.stages[0].reps).padStart(2, "0"))).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Back in frame" }));
    expect(status).toHaveTextContent("Tracking is back.");
    expect(within(status).getByText(String(recoveryTrace.stages[0].reps).padStart(2, "0"))).toBeVisible();
    expect(container.querySelector("video, canvas, iframe")).toBeNull();
  });
});
