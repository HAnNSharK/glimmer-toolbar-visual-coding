# Evaluation rubric · Glimmer Toolbar (20 points)

Score each criterion 1 only when all requirements in its row are independently observed, otherwise 0. Use the original brief, reference-board.svg, motion-spec.json, and executable implementation. Compare actual browser states, not source filenames alone. The 24-state reference defines the icon forms and visual hierarchy, not fixed pixel coordinates.

| ID | Dimension | Award 1 point if... |
|---|---|---|
| V1 | Visual | A cohesive dark-slate surface, restrained violet accents, warm off-white type, and mint completion feedback match the reference hierarchy, with clear task/toolbar/inspector separation. |
| V2 | Visual | Six distinct original SVG glyphs use a 24×24 viewBox, uniform rounded strokes and aligned, labeled action controls. No bitmap substitute is used for runtime icons. |
| V3 | Visual | Each icon's default, amber keyboard-focus, active, and muted disabled appearance is distinguishable; favorite fill and mint completion remain readable. |
| V4 | Visual | A 1440×900 viewport shows a balanced desktop workspace with no control overlap and legible task/inspector hierarchy. |
| V5 | Visual | At 390×844 the layout stacks, action toolbar wraps, there is no horizontal overflow, and every action is at least 44×44 CSS px. |
| V6 | Visual/accessibility | The primary text/normal action contrast ≥4.5:1, active text ≥4.5:1, and visible focus ring ≥3:1 relative to its adjacent dark surface. |
| F1 | Function | Save writes a local synthetic snapshot; reloading restores saved completion/favorite and selection. Reset removes only this demo's saved state. |
| F2 | Function | Search opens and focuses the input, filters titles/projects, clears or closes, and disables selection-dependent actions for zero results. |
| F3 | Function | Favorite toggles only the selected task's flag and persists its on/off appearance after motion ends. |
| F4 | Function | Sync visibly performs a labeled local simulation that increments once per activation, returns to idle, and makes no server request. |
| F5 | Function | Complete toggles selected task completion, updates the open count, and retains the appropriate aria-pressed/visual state. |
| F6 | Function | Filter toggles completed-task visibility and maintains a valid visible selection. |
| F7 | Function | Every icon works with pointer, native keyboard Tab/Enter or Space, and touch where an appropriate browser context is available. Names are accessible and meaningful. |
| F8 | Function | All six native buttons disable through the preview switch. Disabled triggers cannot mutate state or log activation, and in-flight decoration is canceled. |
| F9 | Function | Rapid repeat activation never leaves stuck animation/busy states, stale timer effects, incorrect toggle state, or unbounded recent-event history. |
| F10 | Function | Manual or OS reduced motion yields zero ornamental animation, while maintaining action effects, state feedback and accessible focus. |
| Q1 | Quantitative | All six distinct CSS animation names match the source motion spec; computed normal durations are within 200–350 ms and match each token. |
| Q2 | Quantitative | Actual browser animation starts then clears after its interval, no residual busy/animating state; reduced mode starts no ornamental motion. |
| Q3 | Quantitative | The complete local application runs without external dependencies, unrelated remote requests, console errors, or exposed real personal data. |
| Q4 | Quantitative | Original source/data and reproducible reference are accompanied by startup instructions, explicit rights/provenance, independently executable tests and honestly labeled verification evidence. |

## Trigger/result matrix
Reset the synthetic demo before each independent activation. Repeat this matrix with mouse, keyboard (Tab/focus + Enter, with at least one Space activation), and mobile touch.

| Action | Observable result | Resulting semantic state | Nominal motion |
|---|---|---|---|
| Save | A locally stored snapshot containing the original selected task is created. | Command returns idle. | 260 ms, arrow nudge + glow |
| Search | Search field opens and receives input focus. | Search pressed. | 240 ms lens scale |
| Favorite | Review motion tokens becomes starred. | Favorite pressed. | 280 ms star pop |
| Sync | Live signal states “Simulated local sync #1 ... No network used.” | Command returns idle. | 320 ms rotation |
| Complete | Review motion tokens becomes complete; open count becomes two. | Complete pressed. | 260 ms check draw |
| Filter | Archive sprint notes is hidden; three tasks remain. | Filter pressed. | 240 ms knob shift |

For repetition, activate Sync three times rapidly and verify count three and clean idle. Toggle a favorite twice to verify parity. Switch Disable actions mid-motion and check six disabled controls plus zero active animation classes. Test both the manual motion switch and an OS/browser context configured for reduced motion.
