# The Field Test landing

## Decision
Use the work itself as the visual. The earlier hero made visitors parse a fitness headline and a photograph before reaching the movement evidence. In the field-test draft the first poster already shows the authentic recorded count. Inspecting each stage moves within the same recording, so the action has an observable purpose.

- One warm paper surface, one dark instrument, one muted-red primary action. The original athletic campaign imagery survives in the movement library instead of competing with the proof.
- Static first paint with a 12 KB local WebP poster, no automatic media request, no automatic camera request.
- “Watch one rep” plays the recording. The three stage buttons jump to checkpoints and pause for inspection. Closing restores focus. Reduced motion still has the full static surface and explicitly initiated playback.
- Guest entry uses the separate pre-camera setup. The next chapter illustrates framing and explains the difference between local video and saved workout summaries.
- Removed the landing-page marquee, oversized slogan and global scroll reveals; no new dependency, DB, model or animation library.

## Evidence behind the direction
Kisu's public [project index](https://github.com/QuantumSenpai/portfolio/blob/f050104447c4b947b64bb4e61e21641a94d85830/components/work.tsx) starts with the outcome and lets visitors open proof on demand. The [motion map](https://github.com/QuantumSenpai/portfolio/blob/f050104447c4b947b64bb4e61e21641a94d85830/docs/PORTFOLIO-MOTION.md) describes intentional motion boundaries. The [FraudLens decision stage](https://github.com/QuantumSenpai/fraudlens/blob/main/frontend/components/decision-stage.tsx) uses distinct states with an observable result. Kisu's current portrait/accordion deployment is different from the earlier illustrated folder/weather-vane iterations retained in the repo. None of the reference's images, animations, or branding are copied here.

Camera counting and local video processing are not unique on their own. The customer-facing difference this design aims to make is that visitors can inspect a working outcome before camera permission or account creation. The [rep provenance](README.md) distinguishes a genuine count event from the illustrative pose visualization, not a model-accuracy claim.
