---
id: mpbfr7
title: RC06 - Select and switch one trip per session
state: done
priority: high
labels:
    - trip-session
depends_on:
    - la25ef
parent: zuphar
created: 2026-12-20T07:11:51Z
updated: 2026-12-20T07:20:26Z
---

Let planners move between trips without losing saved work.

## Acceptance criteria
- [x] Require selection before planning or viewing.
- [x] Show the active trip name.
- [x] Switching replaces the active ID, clears previous selections and filters, and keeps each trip’s saved plan intact.
- [x] Independent sessions can select different trips.

## Assumption to confirm
The active selection belongs to the browser session.
