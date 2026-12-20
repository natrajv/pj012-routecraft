---
id: bsko9i
title: RC21 - Display Trip tiles with related Places and Sights
state: done
assignee: agent
priority: high
depends_on:
    - 55x77h
parent: g32rwf
created: 2026-12-20T07:55:09Z
updated: 2026-12-20T07:59:54Z
---

Show the destinations assigned to each trip and provide direct access to planning and viewing.

## Acceptance criteria
- [ ] Display one named tile per Trip and identify the active Trip.
- [ ] Show related Places and Sights counts with drill-down into each list.
- [ ] Respect RC05 membership rules including individually assigned Sights. Count a shared Place once per applicable Trip.
- [ ] Provide Plan and View shortcuts that open the chosen Trip.
- [ ] Keep the active Trip unchanged while browsing tiles.

## Notes

**agent** — 2026-12-20T07:59:54Z

Added trip cards, active marker, scoped expandable lists and Plan/View actions in src/static/ui.js and index.html. tests/browser.cjs via tests.smoke passed with distinct Sight memberships, stable selection during browsing and both shortcuts.
