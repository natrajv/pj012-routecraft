# PJ012-RouteCraft | Beaver traceability

[Baseline](pj012-routecraft-beaver.md) · 5 parents · 18 children · All issues open

Dependencies use Beaver IDs. Parent priorities were unspecified. Each parent precedes its children.

| RC Reference | Beaver ID | Issue Title | Parent ID | Priority | Dependencies | Status |
|---|---|---|---|---|---|---|
| Parent | 3n6r9d | Master Data Management | — | — | — | todo |
| RC01 | ji0fel | RC01 - Persist RouteCraft records independently of caches | 3n6r9d | high | — | todo |
| RC02 | izq1yg | RC02 - Manage Places | 3n6r9d | high | ji0fel | todo |
| RC03 | m8w60q | RC03 - Manage Sights under Places | 3n6r9d | high | izq1yg | todo |
| RC04 | g8lwkw | RC04 - Maintain travel modes | 3n6r9d | high | ji0fel | todo |
| RC05 | la25ef | RC05 - Configure Route Trips and applicable destinations | 3n6r9d | high | m8w60q | todo |
| Parent | zuphar | Switch Route Trip | — | — | — | todo |
| RC06 | mpbfr7 | RC06 - Select and switch one trip per session | zuphar | high | la25ef | todo |
| RC07 | txp978 | RC07 - Enforce trip membership on reads and writes | zuphar | high | mpbfr7 | todo |
| Parent | uxa8y1 | Create Route Trip Plan | — | — | — | todo |
| RC08 | wstya5 | RC08 - Resolve start and end destinations | uxa8y1 | high | txp978 | todo |
| RC09 | qpxqxs | RC09 - Create and edit ordered legs | uxa8y1 | high | wstya5, g8lwkw | todo |
| RC10 | nlbmoy | RC10 - Calculate Car and Walk legs | uxa8y1 | high | qpxqxs, r4nppi | todo |
| RC11 | b5pq4i | RC11 - Support Flight legs | uxa8y1 | high | qpxqxs | todo |
| RC12 | p1mj0u | RC12 - Save and reopen a complete plan | uxa8y1 | high | nlbmoy, b5pq4i | todo |
| Parent | 7qpmo3 | View Route Trip Plan | — | — | — | todo |
| RC13 | zkker6 | RC13 - Browse legs in a list–details view | 7qpmo3 | high | p1mj0u | todo |
| RC17 | kuqwy1 | RC17 - Synchronize an interactive OpenStreetMap with selection | 7qpmo3 | high | zkker6 | todo |
| RC18 | wwpz8o | RC18 - Search and bulk-select legs | 7qpmo3 | medium | kuqwy1 | todo |
| Parent | 6ehdxz | Cache Management | — | — | — | todo |
| RC14 | r4nppi | RC14 - Persist and reuse successful routing responses | 6ehdxz | high | g8lwkw, wstya5 | todo |
| RC15 | gk7d6l | RC15 - Cache generated route map images | 6ehdxz | medium | p1mj0u | todo |
| RC16 | vwoue7 | RC16 - Inspect, refresh and clear caches | 6ehdxz | medium | gk7d6l | todo |

## Backlog checks

Verified all titles, labels, priorities, parent links, acceptance checklists and dependency IDs against the baseline. Each dependency precedes its dependent issue in the validated build order. Beaver doctor reported zero problems. Application testing remains pending.

## Suggested delivery and acceptance

1. Build RC01–RC09, then RC14 before routing integration.
2. Complete RC10–RC12. Build RC13, RC17 and RC18 alongside RC15–RC16.
3. Test with trips A and B sharing one Place but assigning different Sights. Save a Car → Walk → Flight plan in A. Select legs 1 and 3 and verify map bounds and totals. Switch to B and verify A’s private Sight cannot be selected or submitted. Return to A, restart, reselect A and repeat routing and PNG generation. Verify no redundant provider call or render. Clear both caches and reopen the saved plan.

## Proposed decisions to confirm before implementation

- One saved plan per Route Trip, with connected legs as in SN040. One active trip per browser session. Master administration can access the full catalogue to configure membership.
- Use the selected Sight as the precise destination. Start numeric IDs at 1. Reject excess coordinate precision instead of silently rounding. Latitude spans −90 to 90 and longitude −180 to 180.
- Flight is an estimate without live schedules. Search preserves existing selections, including hidden rows. These are suggested defaults for otherwise unspecified behavior.
