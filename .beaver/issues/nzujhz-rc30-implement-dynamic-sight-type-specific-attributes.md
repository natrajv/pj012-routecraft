---
id: nzujhz
title: RC30 - Implement dynamic Sight Type-specific attributes
state: done
assignee: agent
priority: high
labels:
    - Enhancement
depends_on:
    - dj4crk
created: 2026-12-20T11:40:05Z
updated: 2026-12-20T11:45:53Z
---

Use the selected Sight Type's attribute group to show applicable optional fields immediately in Add, Edit and Details. Keep common fields available for all groups.

## Acceptance criteria
- [ ] Accommodation (Homestay, Hotel): estimated room cost per room per night, estimated food cost per person per day, multiline address, contact person, mobile and email. Provide call and email actions when populated.
- [ ] Attraction (Fort, Temple, Park) and Hill: entry charges per person per visit and visiting timings.
- [ ] Hill only: optional elevation in metres above sea level (m). Use metres in Add, Edit, Details, validation and storage. Accept numeric values with up to two decimal places.
- [ ] General (Airport, Lake, Museum, Other): common fields only. Use the configured group for newly created types.
- [ ] Default currency to INR. Validate non-negative decimal costs and charges, distinguishing zero from missing values. Validate supplied phone numbers and email addresses.
- [ ] Group fields clearly, hide empty optional groups in Details and warn when a type change hides populated fields. Retain and restore existing values when switching back. Exclude irrelevant fields from active validation.
- [ ] Extend storage and APIs without losing existing records. Test all groups, unit precision, validation, type switching and responsive CRUD. Trip-specific booking dates belong to RC31.

## Notes

**agent** — 2026-12-20T11:45:53Z

Implemented dynamic grouped Add/Edit and Details fields in src/static/{sights.js,catalog.js}, validation and retained inactive values in src/sights.py. Includes INR costs, contact links, visiting information and elevationM in metres with two-decimal validation. Eight Python tests in tests/test_app.py and Chrome tests/browser.cjs via tests.smoke with local Leaflet passed including type change warnings, filter adjustment, zero amounts and 2637.25 m round trip.
