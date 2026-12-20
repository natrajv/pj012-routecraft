---
id: 246cp1
title: RC33 - Redesign Planner with single-page List-Details CRUD
state: done
assignee: agent
priority: high
labels:
    - Enhancement
created: 2026-12-20T13:42:16Z
updated: 2026-12-20T13:46:33Z
---

Replace stacked editable forms with a single Planner workspace for the active Trip. Keep leg edits in a draft until Calculate and Save succeeds. Preserve Place endpoints with optional Sights, Trip membership restrictions and existing travel modes. Related completed work includes RC09, RC13, RC23 and RC26.

## Acceptance criteria
- [ ] Use a responsive 35% list and 65% details layout with independent scrolling and mobile drill-down.
- [ ] Display ordered, searchable Legs. Distinguish the focused row from checked map selections. Initially focus the first available Leg and check all Legs.
- [ ] Show read-only Leg Details with endpoints, applicable Sight Types, travel mode, distance, duration and status. Handle an empty itinerary.
- [ ] Provide inline Add, Edit and confirmed Delete. Limit endpoints to assigned destinations and show estimated duration input only for Flight.
- [ ] Provide Apply, Cancel and Apply & Add Next. Apply changes to the draft without persisting the itinerary.
- [ ] Support moving Legs up and down and flag discontinuities before saving.
- [ ] Keep Trip totals and calculation status visible. Distinguish pending, changed, calculating, failed, disconnected and calculated Legs.
- [ ] Protect unsaved changes, allow discarding the draft and retain edits on save failure.
- [ ] Calculate and Save validates and persists the complete itinerary and stays in Planner after success.
- [ ] Follow Master Data Management Design Guidelines v2.1, including breadcrumbs, focus restoration and responsive navigation.

## Verification
Exercise CRUD, ordering, search, draft protection, save and navigation on desktop and mobile. Run backend and browser regression tests.

## Notes

**agent** — 2026-12-20T13:46:33Z

Implemented single-page Planner list, detail and draft forms, mobile navigation, search, checkboxes, reorder, failure recovery and in-place save via src/static/planner.js, planner.css, index.html, ui.js and Sight Type data in app.py. Extended tests/browser.cjs. Passed 9 unittest tests and desktop/mobile Chrome smoke with local Leaflet and mocked routing including unsaved draft isolation, retry and discard.
