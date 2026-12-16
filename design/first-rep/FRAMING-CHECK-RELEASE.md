# Live squat framing: review checklist

The guest "Try one squat" route is an intentional two-step camera flow. **Start camera** means permission to preview; **Start set** means begin the count. The browser uses its existing pose and squat classifier. This does not verify a perfect stance, diagnose form, or infer that an occluded/unseen rep was bad.

## Release test

1. Open the homepage, tap **Try one squat**, and decline the camera once. Retry, or leave the setup without asking for camera again.
2. Allow the camera. Frame so knees or ankles are initially outside view. The ready state should not light up. Show enough of both legs and stand tall; **Start set** should become available and the first count should still be zero.
3. Do one complete squat. Start a second squat, get to the down phase, then step out. The count should hold at one. Return upright, allow the pose to settle, and check that standing does not add a rep. A clean subsequent squat should add exactly one.
4. Pause the camera, switch app/tab, or temporarily disconnect it after a partial movement. Verify that the same movement cannot complete across the gap. Stop the workout and confirm the camera indicator turns off.
5. Repeat on actual iPhone Safari and Android Chrome, portrait and landscape, with both side and slight three-quarter positioning and less-than-ideal light. Verify that the non-squat paths still start without a squat-specific cue. Note the devices and exact observations rather than claiming a general accuracy rate.

## Scope

Browser camera-fixture tests exercise the local model and UI but are not evidence of behavior across phone hardware, live privacy prompts, or all forms and camera angles. Counting can only react to tracking loss once the camera or model reports unusable input; an apparently valid but wrong pose estimate is still possible. Do not ship or advertise this change as physically tested until a person completes the real-device checklist.
