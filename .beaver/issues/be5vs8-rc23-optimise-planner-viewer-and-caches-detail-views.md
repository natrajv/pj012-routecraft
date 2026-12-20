---
id: be5vs8
title: RC23 - Optimise Planner, Viewer and Caches detail views
state: done
assignee: agent
priority: medium
depends_on:
    - xii03z
parent: g32rwf
created: 2026-12-20T07:55:09Z
updated: 2026-12-20T08:01:47Z
---

Use the available right-hand workspace efficiently across the remaining pages.

## Acceptance criteria
- [ ] Provide consistent headings, actions and empty states without horizontal page overflow on smaller screens.
- [ ] Support adding, editing, removing and reordering legs, calculating routes and saving plans in Planner.
- [ ] Preserve Viewer search, filtering, selection, preview and map behaviour. Verify map sizing after sidebar changes.
- [ ] Keep Inspect, Refresh and Clear controls in Caches and preserve existing cache behaviour.

## Notes

**agent** — 2026-12-20T08:01:47Z

Updated src/static/ui.js and index.html with workspace headings, empty states, cache inspection, responsive grids and map resize handling. Chrome tests/browser.cjs passed at desktop and 360 px including map resizing, Planner reorder/remove/save, Viewer filters/selection/preview and cache inspect/refresh/clear on test data.
