---
id: bguyvx
title: RC24 - Apply RouteCraft branding and application icon
state: done
assignee: agent
priority: medium
labels:
    - UI Enhancement
created: 2026-12-20T10:01:11Z
updated: 2026-12-20T10:03:59Z
---

Replace the existing arrow and RouteCraft text with the official logo. Use the standalone Route R as the application icon.

## Acceptance criteria
- Replace the existing arrow and RouteCraft text in the main header and expanded navigation with static/logo-routecraft-long.png.
- Display static/logo-routecraft-short.png as the browser favicon and use it in compact navigation where horizontal space is limited.
- Preserve transparency, colours and aspect ratios.
- Verify responsive sizing without clipping or distortion.
- Provide accessible alternative text.
- Verify both assets load without HTTP errors.
- Preserve navigation and application functionality.

## Impact
Review src/static/index.html, styling and static asset delivery. The supplied logos are in static/ while the UI is under src/static/. Verify paths. No database or business logic changes expected.

## Notes

**agent** — 2026-12-20T10:03:59Z

RC24 implemented in src/static/index.html with responsive header branding, accessible labels and favicon. Copied logo-routecraft-long.png and logo-routecraft-short.png into src/static/ and verified matching hashes. Extended tests/browser.cjs for 1280px, 360px, menu toggling, image decoding, proportions and favicon HTTP 200. All 4 unittest tests passed. Chrome smoke suite passed with local Leaflet 1.9.4 after CDN map initialization failed.
