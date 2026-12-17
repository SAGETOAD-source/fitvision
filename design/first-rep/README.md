# FitVision first-rep preview

Scope: make the first real interaction visible on the existing homepage, not redesign the training app, upgrade dependencies, change authentication, or add a server model.

- The primary action opens `/workout?exercise=squat&setup=1`. The guest sees framing guidance before any camera request. Existing direct exercise cards and routines retain their defaults. Workout entry skips the route curtain; other pages keep their existing transition.
- “Watch one rep” mounts the silent, local tracking replay only after activation. It leaves the camera off. The visible player has playback controls, a close action, and a loading-failure message.
- Form feedback is displayed only when the exercise actually produced an assessment; a count alone is not a form judgment.
- Main content is keyboard-focusable on the workout and other navigable pages.

## Replay provenance

The published video is an anonymized visualization, not a camera recording used as marketing footage. It shows projected points and replayed count from the existing `raw_videos/squat.mp4` fixture at source revision `0c5559e1af8c0643052b8213e4f8f393b636e74e`, without displaying any original frames, voice, background, or face. The input was sampled at 15 fps. Those frames went through the shipped MediaPipe model, FitVision squat config, Random Forest evaluator and TypeScript RepCounter. In the selected 7.53–10.67 s interval, the original run went from 2 to 3 on a single logged completion event at 10.00 s. The clip shows this interval on a zero-based count (0 → 1). It includes short stills before and after the sequence so the status is readable. The animation is illustrative of the recorded measurements; it does not establish real-world accuracy.

Static replay is not the live app, and browser automation does not replace physical Android/iOS camera testing.
