# Glimmer Toolbar · SVG & motion study

A polished, original B1 Visual Coding benchmark with six functional vector actions in a small browser task manager. All content is synthetic and the solution uses plain HTML, CSS and JavaScript. No framework, network service, build package, paid asset, or remote font is required.

## Run

Extract the package and start a static server from its root with Python 3:

    python -m http.server 8000

Open http://localhost:8000/solution/ in a modern browser. No build is necessary. Keep the input and solution directories together; icons and synthetic task data are fetched from input/motion-spec.json using a relative URL. Opening the HTML directly with file:// may prevent local JSON loading.

## Explore

- Select a task. Save records synthetic task state on this device; if storage is unavailable the snapshot remains in session memory and the status explains the limitation.
- Search opens a live title/project filter; Escape closes it. Favorite and Complete update the selected task. Filter hides completed tasks. Sync simulates a local event and does not connect to a server.
- Native buttons support mouse/touch and Tab, Enter or Space. The amber ring denotes keyboard focus. Violet denotes active actions and mint denotes completion. Disable actions previews all six disabled controls.
- Reduce motion respects the manual setting OR the operating system preference, preserving state and feedback. The inspector lists action, effect duration and recent actions. Reset demo removes this demo's storage key and returns to the original four synthetic tasks.

## Structure

- brief.md: original, realistic simulated commission and one in-scope refinement.
- input/motion-spec.json: canonical original vector geometry, timings, state rules, palette and synthetic task fixture.
- input/reference-board.svg: original 24-state design board. input/reference-board.png is its raster design preview, not a browser capture. python input/generate_reference.py regenerates the SVG.
- solution/index.html, style.css, app.js: complete reference implementation.
- rubric.md: 20 objective binary criteria, plus the six-action trigger/result matrix.
- SOURCES-LICENSE.md: provenance and limited permission for buyer/authorized evaluations.
- tests/: dependency-free semantic/static tests plus optional actual browser validation and recording.
- evidence/: actual logs, machine-readable results, and validation limitations.
- MANIFEST.sha256: file hashes excluding the manifest itself.

## Verification

The offline tests require only Node.js and Python 3:

    node tests/verify_logic.mjs
    python tests/verify_spec.py
    python tests/verify_http.py

These execute the actual production JS in an isolated DOM and timer harness and independently validate SVG count, reference fidelity, timing tokens and contrast. They do not establish actual CSS paint, touch input, or browser animation events.

Real Chromium QA uses Python Playwright and an installed Chromium executable (QA tools only, not webpage dependencies):

    python -m playwright install chromium
    python tests/verify_browser.py

Set CHROMIUM_BIN to a compatible existing browser binary, if needed. The browser runner serves the project at a temporary local port, tests mouse/keyboard/touch for each action, measures animation-start event CSS durations, and captures desktop/focus/active/disabled/mobile screenshots if the environment supports them. GLIMMER_TEST_URL may point to the buyer-approved deployment for a real browser test instead. No unrelated remote requests are expected.

### Real screen recording

For a short actual WebM demonstration, install the official Playwright video encoder as directed by Playwright, then:

    python tests/record_browser.py

This runs a real browser and records Save, Favorite, Complete, Filter, Search, and Sync at a readable pace (typically 10–18 seconds depending on load). It writes evidence/toolbar-motion.webm only after an actual capture succeeds. Alternatively record a normal browser using your own screen recorder: open the running page, select the default task, invoke those six actions once each, and hold for a second on the final feedback. Do not pass the original SVG reference off as a screenshot or substitute a fabricated recording.

**Verified result:** 58/58 actual Chromium browser checks passed on Ubuntu 24.04; 51/51 isolated behavior checks, 19/19 static checks and 4/4 HTTP checks passed. The complete real 11.32-second WebM demo, screenshots, and machine-readable results are in evidence/. See evidence/QA-NOTES.md for details and limitations.

Live demo: https://hannshark.github.io/glimmer-toolbar-visual-coding/solution/
