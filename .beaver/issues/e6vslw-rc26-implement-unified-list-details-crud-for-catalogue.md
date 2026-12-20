---
id: e6vslw
title: RC26 - Implement unified List-Details CRUD for Catalogue master data
state: done
assignee: agent
priority: high
labels:
    - UI Enhancement
created: 2026-12-20T11:04:48Z
updated: 2026-12-20T11:10:21Z
---

Replace the Catalogue card lists and full-page forms with a reusable List-Details layout in the existing content body. Keep the header, sidebar and breadcrumbs. Users should be able to inspect related data and maintain records without losing their browsing context.

## Design and scope
Follow docs/gui-master-data-layout.md. Start with a 35% searchable list and 65% details panel on desktop. Expand into available space when the sidebar collapses. Default to the first visible record on desktop and the list on mobile. Keep selection separate from the active trip.

- Trips: Show ID, name, destination counts and assigned Sights grouped under expandable Places.
- Places: Show ID, name, coordinates, associated Sights, View Sights and assigned Trips.
- Sights: Show ID, name, parent Place, coordinates and assigned Trips. Support filtering by Place.
- Travel Modes: Show mode ID and display name. Allow renaming only. Preserve routing behaviour.

## Acceptance criteria
- [ ] Use a consistent List-Details layout across Trips, Places, Sights and Travel Modes.
- [ ] Provide live search by name or ID, matching and total record counts, and a highlighted selection.
- [ ] Show the selected record in a dedicated read-only details panel and update it immediately on selection.
- [ ] Open Add and Edit forms in the details panel where supported. Keep IDs read-only. Select the saved record after Save and restore the previous view on Cancel.
- [ ] Provide contextual Edit and Delete actions for allowed records. Select the next available record after deletion.
- [ ] Preserve Travel Mode restrictions. Allow viewing and renaming only, with no Add or Delete.
- [ ] Display associated records, assignment information and counts as specified above, including View Sights filtered by Place.
- [ ] Group Trip destination assignments by parent Place with search, expandable groups and live counts. Selecting a Sight selects its parent. Allow a Place alone and confirm before clearing dependent Sights.
- [ ] Preserve search, filters, selection and scroll position across edits and returns. Handle filtered-out records consistently.
- [ ] Warn before discarding unsaved changes when switching records or navigating away. Preserve drafts when navigation is cancelled.
- [ ] Confirm destructive actions, explain blocked deletions and retain server validation for relationships, membership and saved itineraries.
- [ ] Integrate selected records and CRUD modes with existing breadcrumb navigation.
- [ ] Allow independent scrolling of long lists and details on desktop.
- [ ] Provide responsive mobile list-to-details drill-down with Back restoring the previous list context.
- [ ] Handle empty lists, no matches, clear filters and validation errors without losing valid input.
- [ ] Pass existing and new automated regression tests covering CRUD, selection, filtering, navigation, safeguards and responsive layouts.

## Impact and references
Medium-high complexity, medium risk. Main changes expected in src/static/index.html, src/static/ui.js and tests/browser.cjs. Verify integrity rules in tests/test_app.py. Reuse existing APIs and validation in app.py. No database schema changes expected. Preserve Dashboard entry points.
Related completed work: RC22 (0svg08), RC23 (be5vs8), RC25 (42trwy).

## Notes

**agent** — 2026-12-20T11:10:21Z

RC26 implemented. Added src/static/catalog.js for shared List-Details CRUD, selection, relationships, grouped Trip assignments, filters, draft protection and post-save refresh recovery. Updated src/static/index.html for desktop 35/65 panels and mobile drill-down, src/static/ui.js for navigation and trip refresh, and tests/browser.cjs for regression coverage. Kept Travel Modes rename-only and preserved existing API and database rules. When saved records no longer match, conflicting filters clear with a notice. Verified node syntax checks, 4/4 Python unittest tests and Chrome smoke suite with local Leaflet at 1280x800 and 360x740. Covered record CRUD, assignment dependencies, blocked deletion, invalid drafts, breadcrumbs, mobile Back, long lists and retry after refresh failure.
