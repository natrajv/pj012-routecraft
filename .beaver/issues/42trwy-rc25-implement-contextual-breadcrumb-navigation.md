---
id: 42trwy
title: RC25 - Implement contextual breadcrumb navigation
state: done
assignee: agent
priority: medium
labels:
    - UI Enhancement
created: 2026-12-20T10:07:55Z
updated: 2026-12-20T10:10:12Z
---

Users lose track of their location in nested Catalogue views and when the sidebar is collapsed. Provide a persistent breadcrumb bar below the header and above page content. Show the view hierarchy independently of browsing history.

## Acceptance criteria
- Show Dashboard as the root. Planner, Viewer and Caches are direct children.
- Show Catalogue followed by Places, Sights, Trips or Travel Modes. Include Add and Edit screens where applicable. Show the selected place for filtered Sights.
- Make ancestors clickable. Catalogue opens Places by default. Keep the current page distinct, non-clickable and marked with aria-current.
- Update the trail on view and filter changes. Restore relevant filters when returning from editing to the originating list.
- Respect unsaved Planner changes. Cancelling navigation preserves the current view and trail.
- Keep breadcrumbs visible with the sidebar collapsed. Support desktop and mobile layouts, keyboard navigation and screen readers.
- Use RouteCraft colours, subtle chevrons and a white background. Remove redundant Catalogue labels.
- Test hierarchy, ancestor navigation, filter restoration, unsaved changes, responsive layouts and existing navigation.

## Technical impact
Add the breadcrumb container and styles in src/static/index.html and reusable rendering and navigation logic in src/static/ui.js. Scope sidebar selectors to #navigation to avoid conflicts with the breadcrumb landmark. Extend tests/browser.cjs. No backend, API or database changes expected.

## Notes

**agent** — 2026-12-20T10:10:12Z

Implemented RC25 in src/static/index.html and src/static/ui.js. Added responsive breadcrumb landmark, current page semantics, keyboard navigation, scoped sidebar selectors and filtered Catalogue returns via ancestor, Save and Cancel. Reused Planner discard guard. Extended tests/browser.cjs. All four unittest tests passed and Chrome smoke passed with local Leaflet at 1280px and 360px, including hierarchy, hidden sidebar, filter restoration and cancelled navigation. No backend or database changes.
