---
id: vwoue7
title: RC16 - Inspect, refresh and clear caches
state: done
priority: medium
labels:
    - cache
depends_on:
    - gk7d6l
parent: 6ehdxz
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Extend SN040 cache management to cover stored images and routing data.

## Acceptance criteria
- [x] Show route and image status, last hit and last update.
- [x] Refresh or remove selected entries and confirm clearing all.
- [x] Invalidate dependent images when route data changes.
- [x] Preserve plans and master data.
