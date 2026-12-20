---
id: wwpz8o
title: RC18 - Search and bulk-select legs
state: done
priority: medium
labels:
    - viewer
depends_on:
    - kuqwy1
parent: 7qpmo3
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Find relevant legs and compare their combined travel distance and duration.

## Acceptance criteria
- [x] Search either endpoint by Place or Sight and filter by mode.
- [x] Select All selects visible matches.
- [x] Deselect All clears every selection.
- [x] Show selected count, distance and duration, including hidden selections.
- [x] With none selected clear overlays and totals.

## Assumption to confirm
Filtering preserves selections even when rows are hidden.
