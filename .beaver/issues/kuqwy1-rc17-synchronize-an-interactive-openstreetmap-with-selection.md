---
id: kuqwy1
title: RC17 - Synchronize an interactive OpenStreetMap with selection
state: done
priority: high
labels:
    - viewer
depends_on:
    - zkker6
parent: 7qpmo3
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Adapt the SN040 map to reflect focused and selected legs from saved records.

## Acceptance criteria
- [x] Pan and zoom without reloading.
- [x] Fit selected routes, mark endpoints and show names and coordinates on click.
- [x] Focusing a row highlights that leg.
- [x] Never draw invented links between nonadjacent selections.
