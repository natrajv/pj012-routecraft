---
id: xii03z
title: RC19 - Introduce persistent left-side navigation
state: done
assignee: agent
priority: high
parent: g32rwf
created: 2026-12-20T07:55:09Z
updated: 2026-12-20T07:59:01Z
---

Give users a consistent way to move between workspaces while retaining trip context.

## Acceptance criteria
- [ ] List Dashboard, Catalogue, Planner, Viewer and Caches vertically on the left.
- [ ] Highlight the active item and render the selected page on the right.
- [ ] Allow navigation to collapse and remain usable on small screens.
- [ ] Keep the active trip selector in the header.
- [ ] Warn before discarding unsaved Planner changes and allow cancellation.

## Notes

**agent** — 2026-12-20T07:59:01Z

Added responsive collapsible navigation and Planner discard guards in src/static/index.html and ui.js. Extended tests/browser.cjs. Python tests.smoke passed in Chrome with local Leaflet including menu collapse and cancellation on page and trip changes.
