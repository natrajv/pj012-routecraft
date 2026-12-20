---
id: em7vto
title: RC34 - Implement consecutive Leg editing and route reconnection
state: done
assignee: agent
priority: high
labels:
    - Enhancement
depends_on:
    - 246cp1
created: 2026-12-20T13:42:16Z
updated: 2026-12-20T13:48:08Z
---

Maintain route continuity in the Planner draft when users add, edit, move or remove Legs. Show the proposed route and affected Legs before reconnection. Keep existing Place and optional Sight endpoints. Related completed work includes RC07 and RC09.

## Acceptance criteria
- [ ] Allow source selection on the first Leg. Inherit and lock each subsequent source to the previous destination.
- [ ] Validate continuity and Trip membership after changes and before saving. Explain any disconnected Legs.
- [ ] When an intermediate destination changes, confirm the impact before updating the next source. Cancellation retains the original sequence.
- [ ] Confirm reconnection on intermediate deletion, including the resulting travel mode. Promote the next Leg on first deletion and preserve preceding Legs on last deletion.
- [ ] Support clearing the only remaining Leg after explicit confirmation. Respect the Planner draft and save workflow.
- [ ] Invalidate stale geometry and metrics and recalculate affected routes for changed endpoints or modes.
- [ ] Preserve unaffected routes and metrics. Retain the draft and offer retry when calculation fails.
- [ ] Preserve Trip assignments, master records, bookings and unrelated Trips.

## Verification
Test first, intermediate, last and only Leg removal, edits, reordering, cancelled confirmations, mode changes and save/reload in backend and browser tests.

## Notes

**agent** — 2026-12-20T13:48:08Z

Added inherited locked sources, confirmed sequence proposals for moves, edits and deletion, and affected route invalidation in src/static/planner.js. app.py clears only an explicitly confirmed empty active itinerary. Tests in tests/test_app.py and tests/browser.cjs cover cancellation, first/middle/last removal, save/reload, membership, bookings and isolation. All 10 unittest tests and Chrome smoke tests with local Leaflet and mocked road routing passed.
