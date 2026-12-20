---
id: ji0fel
title: RC01 - Persist RouteCraft records independently of caches
state: done
assignee: Codex
priority: high
labels:
    - master-data
parent: 3n6r9d
created: 2026-12-20T07:11:51Z
updated: 2026-12-20T07:20:26Z
---

Keep saved journeys available after a restart without relying on expiring viewer tokens.

## Acceptance criteria
- [x] Save trips, Places, Sights, modes, trip memberships and ordered legs with stable references.
- [x] Restarting the app or clearing caches preserves records and leg metrics.
