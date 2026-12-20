---
id: g32rwf
title: RouteCraft UI redesign and dashboard
state: done
assignee: agent
created: 2026-12-20T07:55:09Z
updated: 2026-12-20T08:02:36Z
---

Improve screen space utilisation and make it easier to navigate between Trips, Places and Sights.

## Acceptance criteria
- [ ] Dashboard opens by default and provides global and per-trip destination counts.
- [ ] Left navigation opens dedicated management and detail views on the right.
- [ ] Verify RC19 through RC23, run regression tests and update README navigation instructions.

## Notes

**agent** — 2026-12-20T08:02:36Z

Completed RC19 through RC23. Updated README.md navigation, catalogue, trip planning and offline test instructions. Formatted src/static/index.html, src/static/ui.js and tests/browser.cjs. Final verification passed: node --check, all four Python unit tests and Chrome tests.smoke including Place/Sight CRUD, zero coordinates, empty Dashboard and responsive checks. Used temporary SQLite data, mocked road routing, local Leaflet 1.9.4 and blocked online tiles.
