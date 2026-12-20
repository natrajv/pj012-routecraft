# RouteCraft

Run `uv run app.py` from this folder and open http://127.0.0.1:5000. Use a local, trusted machine. The catalogue and cache controls are shared and there is no login.

## Navigation

RouteCraft opens on **Dashboard**. Use **Menu** to collapse or restore navigation. On small screens the menu appears above the workspace.

- Select a total to open Trips, Places or Sights. Each destination counts once across the catalogue.
- Expand the counts on a trip card to see its assigned destinations without switching trips. **Plan** and **View** select that trip and open Planner or Viewer. The header selector opens Viewer.
- In **Catalogue**, choose a record type and search by name or ID. Use **Add** or **Edit** to open a form. Travel Modes can be renamed.

## Plan a trip

1. In **Catalogue → Places**, create Places using decimal degrees with at most four decimal places. Choose **View Sights** to filter Sights by Place and add optional Sights.
2. In **Catalogue → Trips**, create a trip. Assign each Sight individually and include its parent Place. Remove assignments before deleting a destination. A Place with Sights or a Trip with a saved itinerary cannot be deleted.
3. Choose **Plan** on the trip card and add connected legs. Flight uses great-circle distance, an illustrative arc and a manual HH:MM duration. **Calculate and save** replaces the trip’s single itinerary. Cancel the discard prompt to keep editing when switching pages or trips.
4. In **Viewer**, click a row to focus it. Use checkboxes for a subset. Search and mode filters keep hidden selections. Preview produces a schematic PNG of the selected routes in itinerary order.
5. In **Caches**, expand **Inspect** for entry details. Refresh or remove individual entries, or confirm **Clear all** to empty both shared caches.

## Sight Events

Use **Catalogue → Sight Events** to add, rename, order or deactivate events. Deactivate an event to keep it visible on saved legs while hiding it from new selections. You can delete an event only when no saved leg uses it.

In **Planner**, select a Sight to enable its optional event. For example, select **Check-In** at the destination hotel, then **Check-out** at the same hotel on the next leg. The next leg inherits the location and starts with a blank source event. Changing a Sight clears its event. Choose **Calculate and save** to keep the changes. Event-only edits reuse saved routes. Open a leg in **Viewer** to see its events.

## Storage and network

SQLite stores records and caches separately in `data/routecraft.sqlite`. Back up this file with the server stopped. Reselect a trip after restart. Route entries expire after 30 days. Refreshing a road entry updates linked leg metrics. Clearing caches leaves saved plans intact.

Car and Walk send resolved coordinates to routing.openstreetmap.de by default. Set CAR_URL and WALK_URL to your own OSRM service bases before starting for private or repeated use. The app adds /route/v1/driving or /route/v1/foot and coordinates. Leaflet loads from unpkg and requests tiles from OpenStreetMap. PNG generation runs locally.

## Verification

Run `uv run python -m unittest discover -s tests`. For browser checks, make Chrome and the Node playwright package available and run `uv run python -m tests.smoke` with port 5088 free. Tests use temporary data and simulate road routing. Browser checks load Leaflet but block tile requests. For offline checks, make the Node package `leaflet@1.9.4` available alongside Playwright and set `LOCAL_LEAFLET=1`.
