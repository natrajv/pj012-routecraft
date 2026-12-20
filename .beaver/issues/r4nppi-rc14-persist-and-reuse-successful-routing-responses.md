---
id: r4nppi
title: RC14 - Persist and reuse successful routing responses
state: done
priority: high
labels:
    - cache
depends_on:
    - g8lwkw
    - wstya5
parent: 6ehdxz
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Adapt SN040 per-leg caching to avoid duplicate routing calls across restarts.

## Acceptance criteria
- [x] Key by provider, profile, ordered resolved coordinates and routing options.
- [x] Repeat a request after restart with zero new API calls.
- [x] Reverse direction, change mode or expire the entry to force a miss.
- [x] Failed responses remain retryable.
- [x] Keep trip labels out of shared results.
