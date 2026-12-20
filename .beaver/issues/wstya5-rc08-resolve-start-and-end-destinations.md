---
id: wstya5
title: RC08 - Resolve start and end destinations
state: done
priority: high
labels:
    - planner
depends_on:
    - txp978
parent: uxa8y1
created: 2026-12-20T07:11:51Z
updated: 2026-12-20T07:20:26Z
---

Resolve both endpoints before routing. Retain distinct destination IDs even when coordinates match.

## Acceptance criteria
- [x] Require a Place at both ends.
- [x] Offer only assigned Sights of that Place.
- [x] Changing Place clears the Sight.
- [x] Use Sight coordinates when selected, otherwise Place coordinates.
- [x] Reject mismatched pairs on the server.

## Assumption to confirm
A selected Sight takes precedence over its Place.
