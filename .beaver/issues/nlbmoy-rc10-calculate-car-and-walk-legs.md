---
id: nlbmoy
title: RC10 - Calculate Car and Walk legs
state: done
priority: high
labels:
    - planner
depends_on:
    - qpxqxs
    - r4nppi
parent: uxa8y1
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Adapt the SN040 Flask calculation flow and its Car and Walk providers for individual legs.

## Acceptance criteria
- [x] Route with the appropriate profile.
- [x] Return geometry, distance in km and elapsed time.
- [x] On failure identify the affected leg, retain inputs and allow retry without recording zero as a successful result.
