import json
import os
import re
import sqlite3
import time
from collections import Counter
from contextlib import closing
from pathlib import Path

from flask import Flask, request, session

from src import sights
from src.export import excel_response
from src.routes import TTL, cached, calculate, check, preview

app = Flask(__name__, static_folder="src/static")
app.secret_key = os.urandom(32)
app.config["DATABASE"] = Path(__file__).parent / "data" / "routecraft.sqlite"


def initial():
    return {
        "locations": {},
        "trips": {},
        "plans": {},
        "counters": {"PL": 0, "ST": 0, "T": 0},
        "modes": {"car": "Car", "walk": "Walk", "flight": "Flight"},
    }


def coordinate(value, limit):
    check(
        re.fullmatch(r"[+-]?\d+(?:\.\d{1,4})?", str(value))
        and abs(float(value)) <= limit,
        f"Use coordinates within ±{limit} with up to four decimal places.",
    )
    return f"{float(value):.4f}"


def resolve(state, trip, pair):
    place, sight = pair
    loc = state["locations"]
    check(place in trip["members"] and not loc[place]["parent"], "Choose a trip Place.")
    check(
        sight == "" or (sight in trip["members"] and loc[sight]["parent"] == place),
        "Choose an assigned Sight of that Place.",
    )
    return list(map(float, loc[sight or place]["coords"]))


def route_input(leg):
    return (
        leg["start"],
        leg["end"],
        leg["mode"],
        leg.get("duration", "") if leg["mode"] == "flight" else "",
    )


def plan(db, state, tid, legs, editing=False, saving=False):
    saved = state["plans"].get(tid, [])
    # A retained inactive event may follow its endpoint through a reorder,
    # but may not be copied to another Sight, side or additional Leg.
    retained = Counter(
        (side, old[side][1], old.get(side + "Event"))
        for old in saved
        for side in ("start", "end")
    )
    events_only = (
        saving
        and len(saved) == len(legs)
        and all(route_input(a) == route_input(b) for a, b in zip(saved, legs))
        and any(
            a.get(k, "") != b.get(k, "")
            for a, b in zip(saved, legs)
            for k in ("startEvent", "endEvent")
        )
    )
    # An insertion shifts indices. Match saved geometry by route inputs,
    # never by position or client-supplied distances.
    reusable = {}
    if saving and len(legs) > len(saved):
        reusable = {json.dumps(route_input(old)): old for old in saved}
    result = []
    for n, leg in enumerate(legs, 1):
        try:
            start, end, mode = leg["start"], leg["end"], leg["mode"]
            check(mode in state["modes"], "Unknown mode")
            check(
                not result or start == result[-1]["end"],
                "Start must match previous end.",
            )
            points = [resolve(state, state["trips"][tid], p) for p in (start, end)]
            events = {}
            for side in ("start", "end"):
                field = side + "Event"
                key = leg.get(field, "")
                if key == "":
                    continue
                sight = leg[side][1]
                event = state["sightEvents"].get(key)
                check(sight and event, "Choose a valid Sight and Sight Event.")
                if not event["active"]:
                    ref = (side, sight, key)
                    check(retained[ref] > 0, "Cannot assign an inactive Sight Event.")
                    retained[ref] -= 1
                events[field] = key
            match = reusable.get(json.dumps(route_input(leg))) if reusable else None
            if events_only or (match and match["points"] == points):
                previous = (saved[n - 1] if events_only else match).copy()
                for field in ("startEvent", "endEvent"):
                    previous.pop(field, None)
                result.append({**previous, **events})
                continue
            if editing and leg["points"] == points:
                result.append(leg)
                continue
            duration = leg.get("duration", "") if mode == "flight" else ""
            metrics = calculate(db, mode, points, duration)
            result.append(
                dict(
                    start=start,
                    end=end,
                    mode=mode,
                    points=points,
                    duration=duration,
                    **events,
                    **metrics,
                )
            )
        except ValueError as e:
            raise ValueError(f"Leg {n} • {e}") from e
    return result


def master(db, state, p):
    kind = p["kind"]
    loc, trips = state["locations"], state["trips"]
    k = p.get("id", "")
    if kind == "delete":
        if k in state["sightEvents"]:
            check(
                all(
                    k not in (leg.get("startEvent"), leg.get("endEvent"))
                    for legs in state["plans"].values()
                    for leg in legs
                ),
                "Cannot delete a Sight Event used by a saved Leg.",
            )
            del state["sightEvents"][k]
            return k
        if k in state["sightTypes"]:
            check(
                all(v.get("sightType") != k for v in loc.values()),
                "Cannot delete a Sight Type assigned to Sights.",
            )
            del state["sightTypes"][k]
            return k
        if k in trips:
            check(
                k not in state["plans"], "Cannot delete a trip with a saved itinerary."
            )
            del trips[k]
        else:
            check(k in loc, "Unknown Place or Sight.")
            check(
                all(k not in trip["members"] for trip in trips.values()),
                "Remove this destination from its trips before deleting it.",
            )
            del loc[k]
    else:
        name = p["name"].strip()
        check(0 < len(name) <= 80, "Enter a name of up to 80 characters.")
        if kind == "SE":
            return sights.save_event(state, k, name, p)
        if kind == "STY":
            return sights.save_type(state, k, name, p)
        if kind == "mode":
            check(k in state["modes"], "Unknown mode")
            state["modes"][k] = name
            return k
        width = {"PL": 3, "ST": 4, "T": 6}[kind]
        records = trips if kind == "T" else loc
        if k:
            check(k in records and k.startswith(kind), "Invalid ID")
        else:
            state["counters"][kind] += 1
            number = state["counters"][kind]
            check(number < 10**width, f"{kind} IDs exhausted")
            k = f"{kind}{number:0{width}}"
        if kind == "T":
            check(isinstance(p["members"], list), "Choose trip destinations")
            bookings = trips.get(k, {}).get("bookings", {})
            retained = {i: b for i, b in bookings.items() if i in p["members"]}
            check(
                len(retained) == len(bookings) or p.get("removeBookings") is True,
                "Confirm removal of bookings for unassigned Sights.",
            )
            trips[k] = {"name": name, "members": p["members"], "bookings": retained}
        else:
            parent = p["parent"] if kind == "ST" else ""
            check(
                kind == "PL" or (parent in loc and parent.startswith("PL")),
                "Choose a parent Place",
            )
            loc[k] = {
                **(sights.sight_fields(state, k, p) if kind == "ST" else {}),
                "name": name,
                "parent": parent,
                "coords": [coordinate(p["lat"], 90), coordinate(p["lon"], 180)],
            }
    for item in loc.values():
        check(not item["parent"] or item["parent"] in loc, "Place still has Sights")
    for trip in trips.values():
        for i in trip["members"]:
            check(
                i in loc
                and (not loc[i]["parent"] or loc[i]["parent"] in trip["members"]),
                "Check trip assignments and include each Sight's parent Place.",
            )
    for tid, legs in state["plans"].items():
        state["plans"][tid] = plan(db, state, tid, legs, True)
    return k


def cache_labels(state):
    labels = {}
    for legs in state["plans"].values():
        for leg in legs:
            if not leg.get("route"):
                continue
            endpoints = [
                " / ".join(state["locations"][k]["name"] for k in leg[side] if k)
                for side in ("start", "end")
            ]
            mode = state["modes"][leg["mode"]]
            labels.setdefault(leg["route"], set()).add(" → ".join(endpoints) + " · " + mode)
    return labels


def route_label(labels, token, spec):
    if token in labels:
        return " | ".join(sorted(labels[token]))
    route = json.loads(spec)
    points = " → ".join(f"{y:.4f}, {x:.4f}" for y, x in route.get("points", []))
    mode = {"driving": "Car", "foot": "Walk"}.get(route.get("profile"), "")
    return " · ".join(filter(None, [points, mode]))


def dispatch(db, s, action, p):
    trips = s["trips"]
    active = session.get("trip")
    if active not in trips:
        session.pop("trip", None)
        active = None
    if action == "select":
        check(p["trip"] in trips, "Unknown trip")
        session["trip"] = p["trip"]
    elif action == "master":
        return {"id": master(db, s, p)}
    elif action == "catalog":
        return {
            k: s[k]
            for k in ("locations", "trips", "modes", "sightTypes", "sightEvents")
        }
    elif action == "home":
        return {"active": active, "trips": {k: t["name"] for k, t in trips.items()}}
    elif action == "cache":
        op = p.get("op")
        if op == "clear":
            check(p.get("confirm") is True, "Confirm clearing both caches")
            db.execute("delete from cache")
        elif op in ("remove", "refresh"):
            kind, spec = db.execute(
                "select kind,spec from cache where id=?", (p["id"],)
            ).fetchone()
            if op == "remove":
                db.execute("delete from cache where id=?", (p["id"],))
            else:
                value = cached(db, kind, json.loads(spec), True)
                if kind == "route":
                    for legs in s["plans"].values():
                        for leg in legs:
                            if leg.get("route") == p["id"]:
                                leg.update(value)
        labels = cache_labels(s)
        return {
            "entries": [
                {
                    "id": k,
                    "kind": t,
                    **({"label": route_label(labels, k, spec)} if t == "route" else {}),
                    "updated": u,
                    "hit": h,
                    "status": "expired"
                    if t == "route" and time.time() - u >= TTL
                    else "ready",
                }
                for k, t, u, h, spec in db.execute(
                    "select id,kind,updated,hit,case when kind='route' then spec end from cache order by updated desc"
                )
            ]
        }
    else:
        check(
            active in trips and p.get("trip") == active, "Select the active trip again."
        )
        if action == "route-preview":
            # Each selected leg stands alone. Never connect gaps in the selection
            # or replace the saved itinerary with a partial draft.
            return {"route": plan(db, s, active, [p["leg"]])[0]}
        if action == "save":
            if p.get("clearItinerary") is True:
                check(p.get("legs") == [], "Only an empty itinerary can be cleared.")
                s["plans"].pop(active, None)
            else:
                check(
                    isinstance(p["legs"], list) and p["legs"], "Add at least one leg."
                )
                s["plans"][active] = plan(db, s, active, p["legs"], saving=True)
        legs = s["plans"].get(active, [])
        if action == "excel":
            scope = p.get("scope")
            ids = p.get("indices")
            check(scope in ("all", "selected", "filtered"), "Choose an export scope.")
            check(
                isinstance(ids, list) and ids
                and all(type(i) is int and 0 <= i < len(legs) for i in ids)
                and len(set(ids)) == len(ids)
                and (scope != "all" or len(ids) == len(legs)),
                "Select saved legs or reload the Viewer.",
            )
            return excel_response(s, active, scope, sorted(ids))
        if action == "preview":
            ids = p["indices"]
            check(
                ids and all(type(i) == int and 0 <= i < len(legs) for i in ids),
                "Select saved legs",
            )
            return {"png": preview(db, s, [legs[i] for i in ids])}
        check(action in ("save", "view"), "Unknown action")
        return {
            "legs": legs,
            "modes": s["modes"],
            "sightTypes": s["sightTypes"],
            "sightEvents": s["sightEvents"],
            "locations": {i: s["locations"][i] for i in trips[active]["members"]},
        }
    return {}


@app.post("/api/<action>")
def api(action):
    p = request.get_json()
    path = Path(app.config["DATABASE"])
    path.parent.mkdir(exist_ok=True)
    try:
        with closing(sqlite3.connect(path, timeout=60)) as db, db:
            db.execute("begin immediate")
            db.execute(
                "create table if not exists records(id integer primary key, body text)"
            )
            db.execute(
                "create table if not exists cache(id text primary key,kind text,spec text,result text,updated real,hit real)"
            )
            row = db.execute("select body from records where id=1").fetchone()
            state = json.loads(row[0]) if row else initial()
            migrated = sights.migrate(state)
            response = dispatch(db, state, action, p)
            if migrated or not row or action in ("save", "master", "cache"):
                db.execute(
                    "insert or replace into records values(1,?)", (json.dumps(state),)
                )
            return response
    except ValueError as e:
        return {"error": str(e)}, 400
    except (KeyError, TypeError, IndexError, AttributeError):
        return {"error": "Invalid or missing record. Reload and retry."}, 400


@app.get("/")
def index():
    return app.send_static_file("index.html")


if __name__ == "__main__":
    app.run()
