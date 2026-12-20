---
id: cg2z5u
title: RC31 - Implement trip-specific accommodation booking and cost estimates
state: done
assignee: agent
priority: high
labels:
    - Enhancement
depends_on:
    - nzujhz
created: 2026-12-20T11:40:05Z
updated: 2026-12-20T11:48:05Z
---

Allow the same Hotel or Homestay to have independent booking dates and estimates for different Trips without overwriting shared Sight data.

## Acceptance criteria
- [ ] Show a clearly labelled Trip selector in accommodation Sight forms and Details for associated Trips. Handle no assigned Trips without preventing creation of the Sight.
- [ ] Capture optional check-in and check-out date and time, with check-out later than check-in when both are supplied.
- [ ] Show default room and food estimates from the Sight and allow independent Trip overrides. Use INR per room per night and per person per day respectively. Validate non-negative amounts and distinguish zero from no override.
- [ ] Persist booking details by Trip and Sight. Show the correct booking on selection and reload. Protect unsaved changes when switching Trips.
- [ ] Enforce membership and relationship integrity on the server. Preserve shared Sight data, other Trips, saved itineraries and routing behaviour.
- [ ] Extend application state, APIs and responsive UI. Test two Trips sharing one Sight, default and overridden costs, date validation, unassigned Sights and persistence.

## Notes

**agent** — 2026-12-20T11:48:05Z

Implemented accommodation bookings by Trip and Sight in app.py, src/sights.py and src/static/{sights.js,catalog.js}. Includes local check-in/out, shared INR estimates, independent overrides including zero, draft protection, membership validation and confirmation on unassignment. Verified 9 unittest tests in tests/test_app.py, Chrome desktop/mobile tests/browser.cjs via tests.smoke with local Leaflet including two Trips, invalid dates and unassigned accommodation creation, Ruff and node syntax checks.
