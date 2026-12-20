---
id: tneg5e
title: RC28 - Implement Sight Type Master Data Management
state: done
assignee: agent
priority: high
labels:
    - Enhancement
created: 2026-12-20T11:40:05Z
updated: 2026-12-20T11:42:57Z
---

Manage Sight Types under Catalogue using the existing List-Details layout and docs/gui-master-data-layout.md. Provide reusable field groups for new types.

## Acceptance criteria
- [ ] Support search, selection, Add, Edit, Delete, breadcrumbs and responsive details. Generate immutable IDs, require unique case-insensitive names, a group and active/inactive status.
- [ ] Seed exactly ten initial types once for new and existing installations. Accommodation: Homestay and Hotel. General: Airport, Lake, Museum and Other. Attraction: Fort, Temple and Park. Hill: Hill.
- [ ] Display applicable attributes and associated Sight counts. Provide View Sights filtered by type, coordinated with RC29.
- [ ] Prevent deletion of referenced types. Preserve historical assignments to inactive types and exclude inactive types from new selections.
- [ ] Extend persisted application state and Catalogue/Master APIs. Test repeat initialization, CRUD, validation, dependency protection and desktop/mobile navigation.

## Notes

**agent** — 2026-12-20T11:42:57Z

Added ten seeded Sight Types, groups, status and reference validation in app.py and src/sights.py. Integrated responsive CRUD, associated records and type filtering in src/static/{index.html,catalog.js,sights.js}. Included RC29 classification migration to support linked Sights. Six Python tests including legacy migration and CRUD in tests/test_app.py and Chrome tests/browser.cjs via tests.smoke with local Leaflet passed.
