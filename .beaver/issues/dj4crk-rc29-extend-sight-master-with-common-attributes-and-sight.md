---
id: dj4crk
title: RC29 - Extend Sight Master with common attributes and Sight Type filtering
state: done
assignee: agent
priority: high
labels:
    - Enhancement
depends_on:
    - tneg5e
created: 2026-12-20T11:40:05Z
updated: 2026-12-20T11:43:57Z
---

Classify Sights and capture shared information in Add, Edit and read-only Details.

## Acceptance criteria
- [ ] Require a valid Sight Type from the master. Preserve existing name, parent Place and coordinate requirements.
- [ ] Assign Other to untyped existing Sights through a repeatable migration. Preserve existing IDs, assignments, saved plans and previously selected types.
- [ ] Add optional HTTP/HTTPS Map Link with an Open action, multiline plain-text Notes, manually entered Google Maps Rating (1 to 5) and non-negative integer Review Count. No external rating API required.
- [ ] Display type and available rating in list rows, and all populated common attributes in Details.
- [ ] Combine Sight Type and Place filters with name/ID search. Support View Sights from Sight Types and preserve RC27 Back to Places and filter restoration.
- [ ] Extend persistence and APIs. Verify validation, migration, round trips, filters, navigation and responsive CRUD with automated tests.

## Notes

**agent** — 2026-12-20T11:43:56Z

Added required type assignment, combined type/place/search filters and retained origin navigation. Added optional manual Google Maps rating, review count, URL and notes to src/sights.py and src/static/{catalog.js,sights.js,index.html}. Verified migration in app.py, seven unittest tests including legacy state, validation and persistence in tests/test_app.py plus Chrome tests/browser.cjs via tests.smoke with local Leaflet.
