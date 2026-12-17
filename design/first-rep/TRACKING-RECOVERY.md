# Soft reveal and recovery example

## Motion
Native IntersectionObserver and Web Animations are scoped to the privacy and exercise-library headings. One 350 ms transition moves 8 px and clears a 2 px blur. Layout, text and controls are present before hydration. Headings already visible on load, reduced-motion users and browsers without these APIs skip the effect. No scroll hijacking, hidden sections, animation library or extra media.

## Recovery example
The landing panel is an illustration that the visitor controls. It doesn't use the visitor's camera. Counts shown come from a verified run, not a model-accuracy claim.

The browser used the actual FitVision model, with a local virtual camera fed an existing squat recording from this repo. The model counted a rep, then the test held that standing frame, emitted sustained blank frames, and restored the same held frame. The normal framing cue appeared and cleared. The count was 1 before, during, and after the interruption. The sanitized evidence is in `tracking-recovery-evidence.json`; no original footage or landmarks are included. The UI also clears the prior form assessment when the pose is lost so it does not compete with the recovery cue.

A separate trial used a different, abrupt simulated cut and produced an extra count before the framing cue appeared. This is not a guarantee for fast scene cuts, interruptions during unfinished reps, or real phones. No tracking thresholds were changed. No camera permission, additional media request, or autoplay is involved in the example.


## Reproduce locally

Run the production frontend on loopback. Use an existing Chromium executable and Playwright in your local tooling; this does not add a dependency to the app. Convert the authorized repository fixture without copying it into public assets:

```sh
ffmpeg -i raw_videos/squat.mp4 -an -t 19 -vf "scale=540:720,fps=15" \
  -c:v libvpx-vp9 -crf 29 -b:v 0 -deadline realtime -cpu-used 6 /tmp/fit-fixture.webm
EXPECT_CLEAR_CUE=1 CHROMIUM_BIN=/path/to/chromium node \
  design/first-rep/verify-tracking-recovery.cjs http://127.0.0.1:3483 \
  /tmp/fit-fixture.webm /tmp/fit-recovery-result.json "$(git rev-parse HEAD)"
```

A slower 0.45× fixture compensates for a software-rendered test browser; the run is not a latency benchmark. The script only records application states and timestamps, not camera frames.
