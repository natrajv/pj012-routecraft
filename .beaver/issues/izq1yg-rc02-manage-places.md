---
id: izq1yg
title: RC02 - Manage Places
state: done
priority: high
labels:
    - master-data
depends_on:
    - ji0fel
parent: 3n6r9d
created: 2026-12-20T07:11:51Z
updated: 2026-12-20T07:20:26Z
---

Maintain reusable named locations for trip endpoints.

## Acceptance criteria
- [x] Add, list, edit and remove unused Places.
- [x] Require a custom name and coordinates for a physical location, town, city or village.
- [x] Generate unique immutable IDs such as PL001 through PL999.
- [x] Reject out-of-range latitude or longitude and more than four decimal places.
- [x] Display four decimals including trailing zeros.

## Assumption to confirm
Start at PL001. Latitude spans −90 to 90 and longitude −180 to 180. Reject excess precision instead of rounding.
