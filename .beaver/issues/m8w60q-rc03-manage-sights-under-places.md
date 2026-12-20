---
id: m8w60q
title: RC03 - Manage Sights under Places
state: done
priority: high
labels:
    - master-data
depends_on:
    - izq1yg
parent: 3n6r9d
created: 2026-12-20T07:11:51Z
updated: 2026-12-20T07:20:26Z
---

Let planners choose a specific attraction or accommodation within a Place.

## Acceptance criteria
- [x] Require a name, one existing parent Place and independent coordinates under RC02 rules.
- [x] Support museums, temples, beaches, hotels and homestays.
- [x] Generate unique immutable ST0001 through ST9999.
- [x] Allow edits and removal of unused Sights.
- [x] Both ID generators report exhaustion without reusing IDs.

## Assumption to confirm
Start at ST0001 and apply the same coordinate limits and precision as Places.
