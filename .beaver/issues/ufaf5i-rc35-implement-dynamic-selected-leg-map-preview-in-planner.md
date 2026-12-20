---
id: ufaf5i
title: RC35 - Implement dynamic selected-Leg map preview in Planner
state: done
assignee: agent
priority: high
labels:
    - Enhancement
depends_on:
    - em7vto
created: 2026-12-20T13:42:17Z
updated: 2026-12-20T13:52:47Z
---

Replace the Planner Details panel with an interactive map on demand while keeping the Leg list available. Reuse Viewer map functionality, existing routing and caches. Related completed work includes RC17, RC18 and RC23.

## Acceptance criteria
- [ ] Provide View Map within Planner.
- [ ] Replace Details with an interactive Leaflet map in the same workspace, with pan, zoom and correct resizing on sidebar changes.
- [ ] Provide Back to Details to restore the focused Leg without navigating to Viewer.
- [ ] Update routes with checked Legs. Clear routes on empty selection and never connect non-consecutive selections artificially.
- [ ] Highlight the focused Leg separately from checked routes. Use numbered markers and distinct styling for Flight.
- [ ] Support Select All and Clear, keeping focus and checked selection distinct.
- [ ] Show selected Leg count, distance and duration independently of Trip totals.
- [ ] Clicking a route focuses its Leg. Destination markers show names and coordinates.
- [ ] Preview unsaved selected routes without persisting the itinerary. Reuse unchanged calculations, reject stale results and offer retry while preserving the draft.
- [ ] Preserve checked Legs, focus, search, list scroll and draft across view changes. Retain map position and zoom where practical.
- [ ] Provide Fit Routes and Full Screen with a return path.
- [ ] Preserve Viewer filtering, route selection, map behaviour and PNG preview.
- [ ] Verify desktop and mobile layouts, including mobile selection changes, map resizing and return navigation.

## Verification
Test preview isolation from saved itineraries, changed and failed routes, mixed travel modes, non-adjacent selections and Viewer regression using backend and browser tests.

## Notes

**agent** — 2026-12-20T13:52:47Z

Added selected-leg map previews and Back to Details with retained draft and selection, Fit Routes, full screen and stale response handling. Updated app.py, src/static/index.html, planner.js, planner.css, ui.js, tests/test_app.py and tests/browser.cjs. JavaScript syntax checks, 11 unit tests and Chrome desktop and mobile smoke tests passed including nonconsecutive legs, selection changes, resizing and return navigation. Verified desktop layout at 1280x800. Road responses mocked and live tiles blocked during tests.
