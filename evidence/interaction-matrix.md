# Actual input and timing matrix

Github-hosted Chromium, run 52301571666; each icon passed one native mouse click, one native keyboard activation and one emulated touch tap from a reset synthetic fixture. A physical mobile device was not tested. The app was served locally in the CI runner.

| Icon | Mouse | Keyboard | Touch emulation | Computed motion | Animation event / cleared |
|---|---|---|---|---:|---|
| Save | PASS | PASS | PASS | 260 ms | PASS / PASS |
| Search | PASS | PASS | PASS | 240 ms | PASS / PASS |
| Favorite | PASS | PASS | PASS | 280 ms | PASS / PASS |
| Sync | PASS | PASS | PASS | 320 ms | PASS / PASS |
| Complete | PASS | PASS | PASS | 260 ms | PASS / PASS |
| Filter | PASS | PASS | PASS | 240 ms | PASS / PASS |

Reduced motion manual/browser preference, in-flight disable, rapid repeat, 44 px minimum touch targets, and five widths: PASS. Full exact test descriptions and result data: browser-results.json.
