# Glimmer Toolbar · Product commission
**Track:** B1 Visual Coding · SVG & Animation · Medium complexity

This original synthetic product brief is not a transcript of a real client or an existing brand.

I am prototyping a browser task manager called Glimmer. Six icon actions should feel responsive without demanding attention. I need a working example, not just an icon gallery. Think of a quiet evening workspace: deep slate, restrained violet accents, warm off-white type, and softly lit action states.

## Round one · Core commission
- Design six original SVG icons: Save, Search, Favorite, Sync, Complete, and Filter. Use a 24-unit viewBox, consistent rounded strokes, and an original visual reference board with default, keyboard focus, active, and disabled states for each icon.
- Place the toolbar above a synthetic task list. Save stores the current local demo state; Search reveals a live search field; Favorite toggles the selected task's priority flag; Sync performs a clearly labeled local simulation only; Complete toggles the selected task's completion; Filter toggles visibility of completed tasks.
- Each icon needs a distinct subtle response: save confirmation, search focus, star pop, sync rotation, completion tick, and filter slider shift. Durations are specified in input/motion-spec.json (200–350 ms). Toggle actions remain visibly active after motion completes; command actions return to idle.
- Use native, labeled buttons. Pointer, touch, Tab, Enter, and Space must work. Keyboard focus is visible; disabled actions cannot mutate state or announce false success. Display last action, effective motion time and state description in an accessible feedback panel.

## Round two · In-scope refinement
Add two preview switches: Disable actions and Reduce motion. Honor the system motion preference even if the manual switch is off. Reduced motion removes ornamental animation while preserving all functionality, state, and feedback. Rapid repeated triggers must not leave stuck animations or accumulating timers. Disabling actions during motion cancels its decorative feedback safely.

On small screens the toolbar may wrap into two rows. Every action target must be at least 44×44 CSS px, with no horizontal overflow and all task functions reachable. The visual reference specifies state hierarchy and icon art, not a pixel-perfect layout. Keep the demo local and dependency-free.

Deliver the source inputs, complete runnable implementation, startup instructions, objective rubric, and reproducible evidence.
