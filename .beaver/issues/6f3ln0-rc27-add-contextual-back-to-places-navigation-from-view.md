---
id: 6f3ln0
title: RC27 - Add contextual Back to Places navigation from View Sights
state: done
assignee: agent
priority: medium
labels:
    - UI Enhancement
created: 2026-12-20T11:16:42Z
updated: 2026-12-20T11:18:07Z
---

Places > Place details > View Sights opens a filtered Sights screen without a dedicated way back to the originating Place. Add a contextual Back to Places button beside the Sights heading. Reuse the originating Places context captured by RC26.

## Acceptance criteria
- [ ] Show a left-arrow Back to Places button when Sights is opened via View Sights, including when no Sights are associated.
- [ ] Hide the button when Sights is opened independently from the sidebar or Dashboard.
- [ ] Return to the originating Place with its details selected.
- [ ] Restore the Places search, filters and list scroll position.
- [ ] Refresh associated Sight counts and records on return.
- [ ] Keep the return action available after changing Sights filters or search and after adding, editing or deleting a Sight.
- [ ] Respect unsaved-change protection. Cancelling navigation preserves the draft.
- [ ] Support desktop and mobile layouts. On mobile return to the originating Place details and preserve the separate Back to Sights list action.
- [ ] Preserve existing breadcrumb navigation.
- [ ] Pass automated regression tests covering return navigation and context restoration.

## Impact
Related completed item RC26 (e6vslw). Reuse the origin context in src/static/catalog.js, adjust responsive styling in src/static/index.html as needed and extend tests/browser.cjs. No API, backend or database changes expected. Low complexity and risk.

## Notes

**agent** — 2026-12-20T11:18:07Z

Implemented contextual Back to Places beside the Sights heading in src/static/catalog.js using existing row styles and guarded navigation shared with the Places breadcrumb. Restores Place details, search and scroll position and reloads relationships. Extended tests/browser.cjs for independent entry points, empty Sights, filter changes, draft protection, Sight CRUD, refreshed counts and desktop/mobile return paths. Verification passed: node --check src/static/catalog.js, 4/4 Python unittest tests and Chrome smoke suite with local Leaflet at 1280x800 and 360x740. No backend, API or database changes.
