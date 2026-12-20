---
id: gk7d6l
title: RC15 - Cache generated route map images
state: done
priority: medium
labels:
    - cache
depends_on:
    - p1mj0u
parent: 6ehdxz
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Reuse rendered maps independently of the interactive map and routing response cache.

## Acceptance criteria
- [x] Generate and preview a PNG for a leg or ordered selection.
- [x] Reuse identical images after restart without rendering again.
- [x] Include geometry, visible labels, displayed metrics, dimensions and style version in the key.
- [x] A changed input regenerates the image.
- [x] Keep the interactive viewer independent.
