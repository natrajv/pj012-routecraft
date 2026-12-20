---
id: 55x77h
title: RC20 - Implement default Dashboard with catalogue totals
state: done
assignee: agent
priority: high
depends_on:
    - xii03z
parent: g32rwf
created: 2026-12-20T07:55:09Z
updated: 2026-12-20T07:59:29Z
---

Provide an overview of the entire catalogue on startup.

## Acceptance criteria
- [ ] Open Dashboard by default even with an active trip.
- [ ] Show Total Trips, Total Places and Total Sights tiles.
- [ ] Count unique catalogue records so shared destinations count only once globally.
- [ ] Open the corresponding Catalogue view when a tile is clicked.
- [ ] Refresh totals after catalogue changes.
- [ ] Show meaningful empty states for new users.

## Notes

**agent** — 2026-12-20T07:59:29Z

Implemented startup Dashboard, empty guidance and clickable totals from fresh catalogue data in src/static/ui.js and index.html. tests/browser.cjs via tests.smoke passed with shared records, Sights navigation and active-trip reload.
