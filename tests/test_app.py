import json
import sqlite3
import tempfile
import unittest
from io import BytesIO
from xml.etree import ElementTree
from zipfile import ZipFile
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from app import app
from src import routes


class TripTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        app.config.update(TESTING=True, DATABASE=Path(tmp.name) / "test.sqlite")
        self.client = app.test_client()
        for name, x in [("One", "10"), ("Two", "11")]:
            self.call("master", kind="PL", name=name, lat=x, lon="20")
        for name, x in [("Museum", "10.1"), ("Hotel", "10.2")]:
            self.call(
                "master",
                kind="ST",
                parent="PL001",
                name=name,
                lat=x,
                lon="20",
                sightType="STY006" if name == "Museum" else "STY002",
            )
        for name, sight in [("A", "ST0001"), ("B", "ST0002")]:
            self.call("master", kind="T", name=name, members=["PL001", "PL002", sight])
        self.a = "T000001"
        self.b = "T000002"
        self.call("select", trip=self.a)
        p, q, r = ["PL001", ""], ["PL002", ""], ["PL001", "ST0001"]
        self.legs = [
            {"start": p, "end": q, "mode": "car"},
            {"start": q, "end": r, "mode": "walk"},
            {"start": r, "end": p, "mode": "flight", "duration": "26:15"},
        ]

    @patch("src.routes.road")
    def test_insertion_reuses_routes_and_keeps_bookings(self, road):
        road.side_effect = lambda spec: {"km": 3, "seconds": 90, "path": spec["points"]}
        self.call("master", kind="T", id=self.a, name="A",
                  members=["PL001", "PL002", "ST0001", "ST0002"])
        self.update_sight(booking={"tripId": self.a, "foodOverride": 200})
        bookings = self.call("catalog")["trips"][self.a]["bookings"]
        a, b, c = self.legs
        b["endEvent"] = "SE005"
        c["startEvent"] = "SE001"
        self.call("save", trip=self.a, legs=self.legs)
        hotel = ["PL001", "ST0002"]
        inserted = dict(start=a["end"], end=hotel, mode="car")
        self.call("cache", op="clear", confirm=True)
        with patch("app.calculate", wraps=routes.calculate) as calculate:
            saved = self.call("save", trip=self.a,
                              legs=[a, inserted, dict(b, start=hotel), c])["legs"]
            self.assertEqual(calculate.call_count, 2)
        self.assertEqual(saved[2]["endEvent"], "SE005")
        self.assertEqual(saved[3]["startEvent"], "SE001")
        self.assertEqual(self.call("view", trip=self.a)["legs"], saved)
        self.assertEqual(self.call("catalog")["trips"][self.a]["bookings"], bookings)

    @patch("src.routes.road")
    def test_shared_and_unreferenced_routes(self, road):
        road.side_effect = lambda spec: {"km": 3, "seconds": 90, "path": spec["points"]}
        for trip in (self.a, self.b):
            self.call("select", trip=trip)
            self.call("save", trip=trip, legs=self.legs[:1])
        entry, = self.call("cache")["entries"]
        self.assertEqual(entry["label"], "One → Two · Car")
        for trip in (self.a, self.b):
            self.call("select", trip=trip)
            self.call("save", trip=trip, legs=[], clearItinerary=True)
        orphan, = self.call("cache", op="refresh", id=entry["id"])["entries"]
        self.assertEqual(orphan["id"], entry["id"])
        self.assertIn("10.0000, 20.0000", orphan["label"])
        self.assertEqual(self.call("cache", op="remove", id=entry["id"])["entries"], [])

    @patch("src.routes.road")
    def test_excel(self, road):
        road.side_effect = lambda spec: {"km": 0, "seconds": 90, "path": spec["points"]}
        self.legs[1]["endEvent"] = "SE005"
        self.legs[2]["startEvent"] = "SE001"
        saved = self.call("save", trip=self.a, legs=self.legs)["legs"]
        for bad in ([], [1, 1], [-1], [3], [True]):
            self.call("excel", 400, trip=self.a, scope="selected", indices=bad)
        self.call("excel", 400, trip=self.b, scope="all", indices=[0])
        for scope, ids in (("all", [0, 1, 2]), ("selected", [2, 0]), ("filtered", [1])):
            reply = self.client.post("/api/excel", json=dict(trip=self.a, scope=scope, indices=ids))
            self.assertEqual(reply.status_code, 200)
            self.assertIn("RouteCraft-A-", reply.headers["X-Filename"])
            with ZipFile(BytesIO(reply.data)) as archive:
                def xml(name):
                    return ElementTree.fromstring(archive.read("xl/" + name + ".xml"))
                self.assertEqual([x.get("name") for x in xml("workbook").findall(".//{*}sheet")],
                                 ["Legs", "Summary"])
                def numbers(sheet):
                    return {c.get("r"): float(c.findtext("{*}v"))
                            for c in xml("worksheets/sheet" + sheet).iterfind(".//{*}c")
                            if c.get("t") is None and c.findtext("{*}v")}
                legs, summary = numbers("1"), numbers("2")
                self.assertEqual([legs[f"A{i+2}"] for i in range(len(ids))],
                                 [i+1 for i in sorted(ids)])
                self.assertEqual(summary["B5"], len(ids))
                for field, col, cumulative, cell, divisor in (
                    ("km", "I", "K", "B8", 1), ("seconds", "J", "L", "B9", 86400)
                ):
                    expected = sum(saved[i][field] for i in ids) / divisor
                    self.assertAlmostEqual(summary[cell], expected)
                    self.assertAlmostEqual(legs[col + str(len(ids)+2)], expected)
                    self.assertAlmostEqual(legs[cumulative + str(len(ids)+1)], expected)
                charts = [name for name in archive.namelist() if name.startswith("xl/charts/")]
                self.assertEqual(len(charts), 1 if scope == "filtered" else 2)

    def test_event_catalogue(self):
        events = self.call("catalog")["sightEvents"]
        self.assertEqual(
            [v["name"] for v in events.values()],
            [
                "Check-out",
                "Sightseeing",
                "Depart for Inter-Sight",
                "Arrive on Inter-Sight",
                "Check-In",
                "Other",
            ],
        )
        fields = {"kind": "SE", "order": 0, "active": True}
        self.call("master", 400, name=" check-IN ", **fields)
        key = self.call("master", name="Lunch", **fields)["id"]
        self.call("master", name="Break", id=key, **fields)
        self.assertEqual(self.call("catalog")["sightEvents"][key]["name"], "Break")
        self.call("master", kind="delete", id=key)
        self.call("master", kind="delete", id="SE006")
        self.assertEqual(len(self.call("catalog")["sightEvents"]), 5)

    @patch("src.routes.road")
    def test_leg_events(self, road):
        road.side_effect = lambda spec: {"km": 2, "seconds": 90, "path": spec["points"]}
        self.call(
            "master",
            kind="T",
            id=self.a,
            name="A",
            members=["PL001", "ST0001", "ST0002"],
        )
        leg = {"start": ["PL001", "ST0002"], "end": ["PL001", "ST0001"], "mode": "car"}
        saved = self.call("save", trip=self.a, legs=[leg])["legs"][0]
        cache = self.call("cache")["entries"]
        leg.update(startEvent="SE001", endEvent="SE002")
        with patch("app.calculate") as calc:
            self.call("save", trip=self.a, legs=[leg])
            calc.assert_not_called()
        self.assertEqual(self.call("cache")["entries"], cache)
        self.assertEqual(self.call("view", trip=self.a)["legs"], [{**saved, **leg}])
        self.call("master", 400, kind="delete", id="SE001")
        self.call(
            "master", kind="SE", name="Check-out", order=1, id="SE001", active=False
        )
        for changes in (
            {"endEvent": "SE001"},
            {"endEvent": "unknown"},
            {"end": ["PL001", ""]},
        ):
            self.call("save", 400, trip=self.a, legs=[{**leg, **changes}])
        leg.pop("endEvent")
        updated = self.call("save", trip=self.a, legs=[leg])["legs"][0]
        self.assertEqual(updated["startEvent"], "SE001")
        self.assertNotIn("endEvent", updated)
        leg.pop("startEvent")
        self.call("save", trip=self.a, legs=[leg])
        self.call("save", 400, trip=self.a, legs=[dict(leg, startEvent="SE001")])

    def test_sight_types(self):
        types = self.call("catalog")["sightTypes"]
        self.assertEqual(len(types), 10)
        self.assertEqual(types["STY010"]["name"], "Other")

        def save(name, key="", active=True, status=200):
            return self.call(
                "master",
                status,
                kind="STY",
                id=key,
                name=name,
                group="Accommodation",
                active=active,
            )

        save("hotel", status=400)
        key = save("Resort")["id"]
        save("Inn", key, False)
        self.assertFalse(self.call("catalog")["sightTypes"][key]["active"])
        self.call("master", kind="delete", id=key)
        self.assertNotIn(key, self.call("catalog")["sightTypes"])
        self.call("master", 400, kind="delete", id="STY002")
        save("Hotel", "STY002", False)
        sight = {
            "kind": "ST",
            "name": "Hotel",
            "lat": 10,
            "lon": 20,
            "parent": "PL001",
            "sightType": "STY002",
        }
        self.call("master", 400, **sight)
        self.call("master", id="ST0002", **sight)
        self.call("master", 400, **dict(sight, sightType=""))
        self.call("master", 400, **dict(sight, sightType="STY999"))

    def test_existing_catalogue_migration(self):
        self.call("save", trip=self.a, legs=[self.legs[-1]])
        with closing(sqlite3.connect(app.config["DATABASE"])) as db:
            state = json.loads(
                db.execute("select body from records where id=1").fetchone()[0]
            )
            del state["sightEvents"], state["counters"]["SE"]
            del state["sightTypes"], state["counters"]["STY"]
            del state["locations"]["ST0001"]["sightType"]
            db.execute("update records set body=? where id=1", (json.dumps(state),))
            db.commit()
        catalog = self.call("catalog")
        self.assertEqual(catalog["locations"]["ST0001"]["sightType"], "STY010")
        self.assertEqual(catalog["locations"]["ST0002"]["sightType"], "STY002")
        self.assertEqual(catalog["trips"], state["trips"])
        self.assertEqual(len(catalog["sightEvents"]), 6)
        self.assertEqual(self.call("view", trip=self.a)["legs"], state["plans"][self.a])
        self.assertEqual(self.call("catalog"), catalog)
        self.assertEqual(len(self.call("view", trip=self.a)["legs"]), 1)
        self.call("master", kind="delete", id="STY001")
        self.assertNotIn("STY001", self.call("catalog")["sightTypes"])

    def update_sight(self, status=200, **fields):
        sight = {
            "kind": "ST",
            "id": "ST0002",
            "name": "Hotel",
            "parent": "PL001",
            "sightType": "STY002",
            "lat": "10.2",
            "lon": "20",
        }
        return self.call("master", status, **(sight | fields))

    def test_common_sight_attributes(self):
        values = {
            "mapLink": "https://example.org/map?q=hotel",
            "rating": "4.5",
            "reviews": "0",
            "notes": "Line one\nLine two",
        }
        self.update_sight(**values)
        for invalid in [
            {"rating": "0"},
            {"rating": "5.1"},
            {"reviews": "-1"},
            {"reviews": "1.5"},
            {"mapLink": "javascript:void(0)"},
            {"mapLink": "https://"},
        ]:
            self.update_sight(400, **invalid)
        item = self.call("catalog")["locations"]["ST0002"]
        self.assertEqual({k: item[k] for k in values}, values)
        self.update_sight(notes="")
        self.assertEqual(self.call("catalog")["locations"]["ST0002"]["notes"], "")

    def test_dynamic_fields(self):
        def attrs():
            return self.call("catalog")["locations"]["ST0002"]["attributes"]

        self.update_sight(
            roomCost="0",
            foodCost="45.25",
            email="stay@example.org",
            mobile="+91 1234567890",
            contact="Sam",
            address="Main road",
        )
        for invalid in [
            {"roomCost": -1},
            {"foodCost": "NaN"},
            {"mobile": "bad"},
            {"email": "bad"},
        ]:
            self.update_sight(400, **invalid)
        self.update_sight(400, sightType="STY004", elevationM="123.456")
        self.update_sight(
            sightType="STY004",
            elevationM="2637.25",
            entryCharge=0,
            timings="9-5",
            email="ignored",
        )
        self.assertEqual(attrs()["elevationM"], "2637.25")
        self.assertEqual(attrs()["entryCharge"], "0")
        self.update_sight(sightType="STY007", elevationM="bad", timings="10-5")
        self.assertEqual(attrs()["timings"], "10-5")
        self.update_sight(sightType="STY010", entryCharge="-5")
        self.update_sight(sightType="STY001")
        self.assertEqual(attrs()["roomCost"], "0")
        self.assertEqual(attrs()["email"], "stay@example.org")
        self.assertEqual(attrs()["elevationM"], "2637.25")
        custom = self.call("master", kind="STY", name="Peak", group="Hill", active=True)
        self.update_sight(sightType=custom["id"], elevationM="-5.12")
        self.assertEqual(attrs()["elevationM"], "-5.12")

    def test_trip_bookings(self):
        self.call("save", trip=self.a, legs=[self.legs[-1]])
        valid = {
            "tripId": self.b,
            "checkIn": "2027-05-15T14:00",
            "checkOut": "2027-05-17T11:00",
            "roomOverride": "0",
        }
        self.update_sight(400, booking=dict(valid, tripId=self.a))
        for change in [
            {"checkOut": valid["checkIn"]},
            {"checkIn": "2027-02-29T12:00"},
            {"foodOverride": "-1"},
            {"tripId": "missing"},
        ]:
            self.update_sight(400, booking=valid | change)
        self.update_sight(400, sightType="STY004", booking=valid)
        self.update_sight(roomCost="1500", booking=valid)
        shared = ["PL001", "PL002", "ST0001", "ST0002"]
        self.call("master", kind="T", id=self.a, name="A", members=shared)
        self.update_sight(booking={"tripId": self.a, "foodOverride": 200})
        self.call("master", kind="T", id=self.a, name="Updated", members=shared)
        catalog = self.call("catalog")
        one = catalog["trips"][self.a]["bookings"]["ST0002"]
        two = catalog["trips"][self.b]["bookings"]["ST0002"]
        self.assertEqual(one["foodOverride"], "200")
        self.assertEqual(one["roomOverride"], "")
        self.assertEqual(two["roomOverride"], "0")
        self.assertEqual(two["checkIn"], valid["checkIn"])
        self.assertEqual(
            catalog["locations"]["ST0002"]["attributes"]["roomCost"], "1500"
        )
        self.assertEqual(len(self.call("view", trip=self.a)["legs"]), 1)
        self.call("master", 400, kind="T", id=self.b, name="B", members=["PL001"])
        self.call(
            "master",
            kind="T",
            id=self.b,
            name="B",
            members=["PL001"],
            removeBookings=True,
        )
        self.assertEqual(self.call("catalog")["trips"][self.b]["bookings"], {})
        self.update_sight(booking={"tripId": self.a})
        self.assertEqual(self.call("catalog")["trips"][self.a]["bookings"], {})

    def test_clear_itinerary(self):
        self.update_sight(booking={"tripId": self.b, "roomOverride": "500"})
        self.call("save", trip=self.a, legs=[self.legs[-1]])
        self.call("select", trip=self.b)
        leg = dict(self.legs[-1], start=["PL001", "ST0002"])
        self.call("save", trip=self.b, legs=[leg])
        catalog = self.call("catalog")
        self.call("save", 400, trip=self.a, clearItinerary=True, legs=[])
        self.call("save", 400, trip=self.b, legs=[])
        self.call("save", 400, trip=self.b, clearItinerary=True, legs=[leg])
        self.assertEqual(len(self.call("view", trip=self.b)["legs"]), 1)
        self.call("save", trip=self.b, clearItinerary=True, legs=[])
        self.assertEqual(self.call("view", trip=self.b)["legs"], [])
        self.assertEqual(self.call("catalog"), catalog)
        self.call("select", trip=self.a)
        self.assertEqual(len(self.call("view", trip=self.a)["legs"]), 1)

    @patch("src.routes.road")
    def test_route_preview(self, road):
        saved = self.call("save", trip=self.a, legs=[self.legs[-1]])
        road.side_effect = ValueError("offline")
        self.call("route-preview", 400, trip=self.a, leg=self.legs[0])
        road.side_effect = None
        road.return_value = {"km": 9, "seconds": 90, "path": [[10, 20], [11, 20]]}
        for _ in range(2):
            result = self.call("route-preview", trip=self.a, leg=self.legs[0])
            self.assertEqual(result["route"]["km"], 9)
        self.assertEqual(road.call_count, 2)
        self.call("route-preview", 400, trip=self.b, leg=self.legs[0])
        self.call(
            "route-preview",
            400,
            trip=self.a,
            leg=dict(self.legs[0], end=["PL001", "ST0002"]),
        )
        self.assertEqual(self.call("view", trip=self.a), saved)

    def test_trip_deletion(self):
        self.call("save", trip=self.a, legs=[self.legs[-1]])
        blocked = self.call("master", 400, kind="delete", id=self.a)
        self.assertIn("saved itinerary", blocked["error"])
        self.assertEqual(len(self.call("view", trip=self.a)["legs"]), 1)
        self.call("select", trip=self.b)
        self.call("master", kind="delete", id=self.b)
        self.assertIsNone(self.call("home")["active"])
        catalogue = self.call("catalog")
        self.assertNotIn(self.b, catalogue["trips"])
        self.assertIn("ST0002", catalogue["locations"])
        self.call("master", 400, kind="delete", id=self.b)

    def call(self, action, status=200, **body):
        response = self.client.post("/api/" + action, json=body)
        self.assertEqual(response.status_code, status, response.data)
        return response.json

    @patch("src.routes.road")
    def test_roundtrip(self, road):
        road.side_effect = lambda spec: {
            "km": 10.123,
            "seconds": 90,
            "path": spec["points"],
        }
        saved = self.call("save", trip=self.a, legs=self.legs)
        self.assertEqual(
            [c.args[0]["profile"] for c in road.call_args_list], ["driving", "foot"]
        )
        self.assertEqual(saved["legs"][2]["seconds"], 94500)
        with patch("src.routes.render", wraps=routes.render) as render:
            image = self.call("preview", trip=self.a, indices=[0, 2])
            self.assertTrue(image["png"].startswith("iVBOR"))
            old = self.client
            self.client = app.test_client()
            self.call("select", trip=self.b)
            self.assertNotIn("ST0001", self.call("view", trip=self.b)["locations"])
            self.call("view", 400, trip=self.a)
            self.call("preview", 400, trip=self.a, indices=[0])
            self.call("save", 400, trip=self.b, legs=self.legs)
            self.assertEqual(old.post("/api/view", json={"trip": self.a}).json, saved)
            self.call("select", trip=self.a)
            self.call("save", trip=self.a, legs=self.legs)
            self.assertEqual(image, self.call("preview", trip=self.a, indices=[0, 2]))
            self.assertEqual(render.call_count, 1)
            self.assertEqual(road.call_count, 2)
        self.call(
            "master", 400, kind="T", id=self.a, name="A", members=["PL001", "PL002"]
        )
        self.call("cache", 400, op="clear")
        self.assertEqual(self.call("cache", op="clear", confirm=True)["entries"], [])
        self.assertEqual(self.call("view", trip=self.a), saved)
        self.call("master", kind="PL", id="PL002", name="Two", lat="12", lon="20")
        self.assertEqual(road.call_count, 4)

    def test_validation(self):
        for lat in ["91", "-90.0001", "0.00000", "NaN"]:
            self.call("master", 400, kind="PL", name="Bad", lat=lat, lon=0)
        self.call("master", 400, kind="mode", id="bike", name="Bike")
        self.call("master", 400, kind="delete", id="PL001")
        self.call("master", 400, kind="T", name="Bad", members=["ST0001"])
        self.assertEqual(
            self.call("catalog")["locations"]["PL001"]["coords"], ["10.0000", "20.0000"]
        )
        leg = self.legs[-1]
        self.call("save", 400, trip=self.a, legs=[dict(leg, duration="01:60")])
        self.call("save", 400, trip=self.a, legs=[leg, leg])
        self.call("save", 400, trip=self.a, legs=[dict(leg, start=["PL002", "ST0001"])])

    @patch("src.routes.road")
    def test_failure_expiry_and_refresh(self, road):
        road.side_effect = ValueError("offline")
        self.assertIn(
            "Leg 1", self.call("save", 400, trip=self.a, legs=self.legs)["error"]
        )
        self.assertFalse(self.call("cache")["entries"])
        road.side_effect = None
        road.return_value = {"km": 1, "seconds": 60, "path": [[10, 20], [11, 20]]}
        self.call("save", trip=self.a, legs=self.legs[:1])
        with patch("src.routes.TTL", -1):
            self.call("save", trip=self.a, legs=self.legs[:1])
        self.assertEqual(road.call_count, 3)
        token = self.call("cache")["entries"][0]["id"]
        self.call("preview", trip=self.a, indices=[0])
        road.return_value["km"] = 2
        self.assertEqual(len(self.call("cache", op="refresh", id=token)["entries"]), 1)
        self.assertEqual(self.call("view", trip=self.a)["legs"][0]["km"], 2)
