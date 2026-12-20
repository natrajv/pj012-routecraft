---
id: 0svg08
title: RC22 - Redesign Catalogue with dedicated management views
state: done
assignee: agent
priority: high
depends_on:
    - xii03z
parent: g32rwf
created: 2026-12-20T07:55:09Z
updated: 2026-12-20T08:01:06Z
---

Reduce clutter by separating catalogue record types and showing forms on demand.

## Acceptance criteria
- [ ] Expand Catalogue to Trips, Places, Sights and Travel Modes. Show one type at a time.
- [ ] Provide searchable lists and on-demand create and edit forms.
- [ ] Support add, view, edit and delete for Trips, Places and Sights. Preserve existing Travel Mode rules.
- [ ] Show associated Sights from a Place and filter Sights by parent Place.
- [ ] Manage assigned Places and individual Sights from Trips.
- [ ] Confirm destructive actions and explain blocked deletions. Validate Trip deletion on the server and protect saved itineraries and existing relationships.

## Notes

**agent** — 2026-12-20T08:01:06Z

Added Catalogue subnavigation, search, Place filters and on-demand forms in src/static/ui.js and index.html. app.py protects assigned destinations and saved trips and clears stale selections. Four unit tests including tests/test_app.py deletion coverage and Chrome tests/browser.cjs passed with search, trip CRUD and total refresh.
