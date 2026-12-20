---
id: usv20d
title: RC36 - Sight Event Master and Leg Events
state: done
assignee: agent
priority: high
labels:
    - Enhancement
created: 2026-12-20T16:24:58Z
updated: 2026-12-20T16:33:40Z
---

In Dashboard > Planner > CN130-Roadtrip-Karnataka > Add Leg 1, users can select Sights but cannot record what happens at either endpoint. Support independent events on all Trips so a hotel arrival can record Check-In and a later departure can record Check-out.

Related completed items include RC28 (tneg5e), RC33 (246cp1) and RC34 (em7vto).

## Acceptance criteria
- [x] Add Catalogue > Sight Events using the existing List-Details pattern with search, add, edit and delete. Provide immutable IDs, unique names, display order and active status.
- [x] Seed Check-out, Sightseeing, Depart for Inter-Sight, Arrive on Inter-Sight, Check-In and Other once.
- [x] Add optional Source Sight Event and Destination Sight Event dropdowns to Add and Edit Leg. Enable each only when its Sight is selected and offer all active events.
- [x] Clear only the affected event when its Sight changes or is removed.
- [x] Validate references on the server, reject new inactive selections and prevent deletion of referenced events.
- [x] Save and reopen both events independently. Existing plans without events must remain usable with blank events.
- [x] Inherit the previous destination Place and Sight for the next Leg while leaving its Source Sight Event blank. Preserve events on unchanged endpoints during reconnection.
- [x] Show both events in Planner and Viewer details, including previously saved inactive events.
- [x] Preserve route calculations and caches when only events change.
- [x] Verify with automated tests covering master data, independent endpoint editing, persistence, legacy plans, consecutive Legs and event-only changes.

## Execution summary
- Added one-time default Sight Events, master validation, reference protection and event-only route reuse in app.py and src/sights.py.
- Added Catalogue management, independent Planner endpoint events, reconnection handling and Viewer details in src/static/catalog.js, src/static/planner.js and src/static/ui.js. Updated README.md.
- Extended tests/test_app.py and tests/browser.cjs. All 13 unittest cases passed, including legacy migration, inactive references and cache preservation. Chrome smoke suite passed against a disposable database with mocked routing and local Leaflet 1.9.4. Verified consecutive legs, Catalogue CRUD, Planner and Viewer display. Ruff and git diff --check passed.
