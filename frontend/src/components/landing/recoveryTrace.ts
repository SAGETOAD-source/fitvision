/**
 * Public-safe projection of the browser recovery fixture.
 * The raw camera stream and pose geometry are not part of this landing asset.
 * See design/first-rep/TRACKING-RECOVERY.md for the scope.
 */
export const recoveryTrace = {
  sourceRevision: "25c5a1410e1fec2ecf7312b01599cb315e11187e",
  stages: [
    { status: "active", reps: 1 },
    { status: "body_not_visible", reps: 1 },
    { status: "active", reps: 1 },
  ],
} as const;
