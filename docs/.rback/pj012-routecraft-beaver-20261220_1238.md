# PJ012-RouteCraft | Proposed Beaver backlog

Create five parent issues using the headings below. Each row is a child issue. Use the heading’s label and the stated priority, put the acceptance criteria in the body, and replace RC references with Beaver IDs when linking dependencies. RC numbers are planning references only. All rows belong to the baseline.

## SN040 reuse assessment

Source review of [app.py](app.py) and [README](README.md)

- Keep the Flask route calculation flow, Car and Walk providers, and per-leg cache logic from calculate_route and load_leg_cache. The JSON cache already supports reuse after restart. Add explicit Flight handling before choosing any road provider.
- Adapt collect_plan and calculate_plan. SN040 derives connected legs from coordinate rows and optional labels. Resolve named destinations from trip membership before calling routing. Keep the chosen IDs even when two destinations share coordinates.
- Adapt view_trip, select_itinerary and build_map. Replace expiring ROUTE_CACHE tokens as the source of plans with saved records. Retain selection totals and interactive OpenStreetMap rendering.
- Extend manage_cache and render_route_map. SN040 keeps a rendered image with the in-memory result. Separate persistent image reuse from route data and plan storage.
- Defer CSV import, elevation enrichment, PDF, KMZ and ZIP reporting unless SN040 feature parity is requested. Generated route images remain in scope.

## A. Maintain master data · master-data

| Ref | Issue title | Priority | Depends on | Acceptance criteria |
|---|---|---|---|---|
| RC01 | Persist RouteCraft records independently of caches | high | — | Save trips, Places, Sights, modes, trip memberships and ordered legs with stable references. Restarting the app or clearing caches preserves records and leg metrics. |
| RC02 | Manage Places | high | RC01 | Add, list, edit and remove unused Places. Require a custom name and coordinates for a physical location, town, city or village. Generate unique immutable IDs such as PL001 through PL999. Reject out-of-range latitude or longitude and more than four decimal places. Display four decimals including trailing zeros. |
| RC03 | Manage Sights under Places | high | RC02 | Require a name, one existing parent Place and independent coordinates under RC02 rules. Support museums, temples, beaches, hotels and homestays. Generate unique immutable ST0001 through ST9999. Allow edits and removal of unused Sights. Both ID generators report exhaustion without reusing IDs. |
| RC04 | Maintain travel modes | high | RC01 | Seed Car, Flight and Walk once. List modes and allow display name edits without changing routing behavior. Reject unknown mode IDs. |
| RC05 | Configure Route Trips and applicable destinations | high | RC03 | Create, rename and reopen named trips. Assign Places and individually selected Sights. Require each assigned Sight’s parent in the trip. Allow shared Places with different Sights across trips. Block removals or reassignments that would invalidate saved legs. |

## B. Switch the active Route Trip · trip-session

| Ref | Issue title | Priority | Depends on | Acceptance criteria |
|---|---|---|---|---|
| RC06 | Select and switch one trip per session | high | RC05 | Require selection before planning or viewing. Show the active trip name. Switching replaces the active ID, clears previous selections and filters, and keeps each trip’s saved plan intact. Independent sessions can select different trips. |
| RC07 | Enforce trip membership on reads and writes | high | RC06 | Limit planning choices, search, details and previews to the active trip. Reject stale submissions from another tab, unrelated IDs and direct requests for inactive plans. Switching back restores the correct records. |

## C. Create a Route Trip Plan · planner

| Ref | Issue title | Priority | Depends on | Acceptance criteria |
|---|---|---|---|---|
| RC08 | Resolve start and end destinations | high | RC07 | Require a Place at both ends. Offer only assigned Sights of that Place. Changing Place clears the Sight. Use Sight coordinates when selected, otherwise Place coordinates. Reject mismatched pairs on the server. |
| RC09 | Create and edit ordered legs | high | RC08, RC04 | Add, edit, reorder and remove legs. Each has start, end and one mode. Prefill the next start from the previous end. Flag discontinuities after edits and require correction before saving a connected plan. |
| RC10 | Calculate Car and Walk legs | high | RC09, RC14 | Route with the appropriate profile. Return geometry, distance in km and elapsed time. On failure identify the affected leg, retain inputs and allow retry without recording zero as a successful result. |
| RC11 | Support Flight legs | high | RC09 | Proposed first version uses great-circle distance, a clearly labelled illustrative map arc and manually entered HH:MM duration. Validate minutes from 00 to 59. Never call road routing for Flight. |
| RC12 | Save and reopen a complete plan | high | RC10, RC11 | Save one or more ordered legs against the active trip. Reopen with names, IDs, mode, km and HH:MM per leg plus totals. Sum unrounded values before formatting. Show 26:15 without wrapping. Recalculate affected legs after coordinate or mode changes. |

## D. View the Route Trip Plan · viewer

| Ref | Issue title | Priority | Depends on | Acceptance criteria |
|---|---|---|---|---|
| RC13 | Browse legs in a list–details view | high | RC12 | List legs in order with both destinations, mode, km and HH:MM. Focus a row to display both Place names, optional Sight names, resolved coordinates and leg metrics. Show a useful empty state. |
| RC17 | Synchronize an interactive OpenStreetMap with selection | high | RC13 | Pan and zoom without reloading. Fit selected routes, mark endpoints and show names and coordinates on click. Focusing a row highlights that leg. Never draw invented links between nonadjacent selections. |
| RC18 | Search and bulk-select legs | medium | RC17 | Search either endpoint by Place or Sight and filter by mode. Select All selects visible matches. Deselect All clears every selection. Show selected count, distance and duration, including hidden selections. With none selected clear overlays and totals. |

## E. Manage route and image caches · cache

| Ref | Issue title | Priority | Depends on | Acceptance criteria |
|---|---|---|---|---|
| RC14 | Persist and reuse successful routing responses | high | RC04, RC08 | Key by provider, profile, ordered resolved coordinates and routing options. Repeat a request after restart with zero new API calls. Reverse direction, change mode or expire the entry to force a miss. Failed responses remain retryable. Keep trip labels out of shared results. |
| RC15 | Cache generated route map images | medium | RC12 | Generate and preview a PNG for a leg or ordered selection. Reuse identical images after restart without rendering again. Include geometry, visible labels, displayed metrics, dimensions and style version in the key. A changed input regenerates the image. Keep the interactive viewer independent. |
| RC16 | Inspect, refresh and clear caches | medium | RC15 | Show route and image status, last hit and last update. Refresh or remove selected entries and confirm clearing all. Invalidate dependent images when route data changes. Preserve plans and master data. |

## Suggested delivery and acceptance

1. Build RC01–RC09, then RC14 before routing integration.
2. Complete RC10–RC12. Build RC13, RC17 and RC18 alongside RC15–RC16.
3. Test with trips A and B sharing one Place but assigning different Sights. Save a Car → Walk → Flight plan in A. Select legs 1 and 3 and verify map bounds and totals. Switch to B and verify A’s private Sight cannot be selected or submitted. Return to A, restart, reselect A and repeat routing and PNG generation. Verify no redundant provider call or render. Clear both caches and reopen the saved plan.

## Proposed decisions to confirm before implementation

- One saved plan per Route Trip, with connected legs as in SN040. One active trip per browser session. Master administration can access the full catalogue to configure membership.
- Use the selected Sight as the precise destination. Start numeric IDs at 1. Reject excess coordinate precision instead of silently rounding. Latitude spans −90 to 90 and longitude −180 to 180.
- Flight is an estimate without live schedules. Search preserves existing selections, including hidden rows. These are suggested defaults for otherwise unspecified behavior.
