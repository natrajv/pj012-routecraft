---
id: qpxqxs
title: RC09 - Create and edit ordered legs
state: done
priority: high
labels:
    - planner
depends_on:
    - wstya5
    - g8lwkw
parent: uxa8y1
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Build a connected itinerary while allowing corrections to its sequence.

## Acceptance criteria
- [x] Add, edit, reorder and remove legs.
- [x] Each has start, end and one mode.
- [x] Prefill the next start from the previous end.
- [x] Flag discontinuities after edits and require correction before saving a connected plan.

## Assumption to confirm
Require connected legs as in SN040.
