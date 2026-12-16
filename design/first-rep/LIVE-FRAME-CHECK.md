# First Rep: live frame check

The First Rep path (`/workout?exercise=squat&setup=1`) keeps its explicit **Start camera** gate. After permission, it uses the same local MediaPipe stream and shipped squat classifier for a live preview. The video and overlays use contain sizing on this path so the user can see the actual camera frame.

- **Checking frame:** require the squat's required landmarks, a head landmark and at least one visible heel/toe inside the image, with sufficient landmark visibility. Require the shipped upright classification and both knee signals at or above 150° across at least four fresh samples and 360ms. Previews cannot feed the rep counter or open the workout timer.
- **Ready → Start set:** only the Start set button enables counting and records the segment start time. An invalid or stale observation removes readiness. Exit frame check closes the camera and leaves no workout to save. This entry step is not applied to other exercises or ordinary routine start.
- **Tracking loss:** for squats, stop feeding the counter at the first unusable observation, and discard the partial cycle, pending classification, confirmed classification and angle extrema without changing completed reps. A short grace period limits flashing prompts. A hidden tab, camera mute, or 650ms without a fresh camera frame also interrupts a cycle. A held upright baseline is required before new squat motion can count. Non-squat counters are unchanged; they do not use squat's upright logic.
- **Recovery:** keep the original segment timestamp and completed reps across interruption and reconnect. The user can reposition or finish the set; there is no mandatory exercise beyond the check.

These thresholds describe one conservative product behavior, not a claim of optimal framing, accuracy, medical form assessment or compatibility with every device. Slow cameras, occlusion, lighting and nonstandard viewpoints can delay or block readiness. Detection is in-browser; no footage, extracted landmark trace or benchmark recording is included in this change. Deterministic tests use synthetic frame values, not photos of users. Physical-phone testing with a variety of people and camera angles remains needed.

## Readiness verification follow-up

Independent browser tests ran the pinned pose model and squat classifier against an existing recording. Chromium's native fake camera passed the consent and readiness checks: no camera call before Start camera, preview withheld counting, and an eligible upright pose reached Ready. The original canvas-capture sequence stopped on a transitional pose that the classifier labeled upright but whose knee readings were below the baseline requirement. A held upright sample met the existing requirement in frame diagnostics. We clarified the instructions to pause in the upright position instead of relaxing the guard.

The native-camera fixture is still a recording, not a physical camera test. The browser-level interruption-and-resume sequence was not established by the readiness probe; the deterministic engine tests cover that branch. Software-rendered inference is noisy and is not a device performance benchmark.
