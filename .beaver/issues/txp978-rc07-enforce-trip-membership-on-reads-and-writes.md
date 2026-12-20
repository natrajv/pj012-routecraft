---
id: txp978
title: RC07 - Enforce trip membership on reads and writes
state: done
priority: high
labels:
    - trip-session
depends_on:
    - mpbfr7
parent: zuphar
created: 2026-12-20T07:11:51Z
updated: 2026-12-20T07:20:26Z
---

Validate the active trip for every destination lookup and plan operation.

## Acceptance criteria
- [x] Limit planning choices, search, details and previews to the active trip.
- [x] Reject stale submissions from another tab, unrelated IDs and direct requests for inactive plans.
- [x] Switching back restores the correct records.
