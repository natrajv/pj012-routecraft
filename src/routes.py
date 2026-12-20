import base64
import hashlib
import io
import json
import math
import os
import re
import time
from urllib.request import Request, urlopen

from PIL import Image, ImageDraw

TTL = 30 * 86400


def check(condition, message):
    if not condition:
        raise ValueError(message)


def key(spec):
    return hashlib.sha256(json.dumps(spec, sort_keys=True).encode()).hexdigest()


def road(spec):
    url = spec["provider"] + "/route/v1/" + spec["profile"] + "/"
    url += ";".join(f"{x},{y}" for y, x in spec["points"]) + "?" + spec["options"]
    try:
        with urlopen(
            Request(url, headers={"User-Agent": "PJ012-RouteCraft/1.0"}), timeout=15
        ) as response:
            route = json.load(response)["routes"][0]
        path = [[y, x] for x, y in route["geometry"]["coordinates"]]
        km, seconds = route["distance"] / 1000, route["duration"]
        if (
            len(path) >= 2
            and 0 < km < math.inf
            and 0 < seconds < math.inf
            and all(abs(y) <= 90 and abs(x) <= 180 for y, x in path)
        ):
            return {"path": path, "km": km, "seconds": seconds}
    except (OSError, ValueError, TypeError, KeyError, IndexError):
        pass
    raise ValueError(
        "Routing unavailable or no route found. Check endpoints and retry."
    )


def flight(points, duration):
    check(re.fullmatch(r"\d{2,6}:[0-5]\d", duration), "Enter flight duration as HH:MM")
    h, m = map(int, duration.split(":"))
    (a, b), (c, d) = points
    lat, lon, lat2, lon2 = map(math.radians, [a, b, c, d])
    s = (
        math.sin((lat2 - lat) / 2) ** 2
        + math.cos(lat) * math.cos(lat2) * math.sin((lon2 - lon) / 2) ** 2
    )
    km = 12742 * math.asin(math.sqrt(min(1, max(0, s))))
    path = []
    for i in range(41):
        t = i / 40
        bend = t * (1 - t) * 0.4
        path.append(
            [
                max(-90, min(90, a + t * (c - a) + bend * (d - b))),
                b + t * (d - b) - bend * (c - a),
            ]
        )
    return {"path": path, "km": km, "seconds": h * 3600 + m * 60}


def render(spec):
    w, h = spec["size"]
    image = Image.new("RGB", (w, h), "#edf4ef")
    draw = ImageDraw.Draw(image)
    ys, xs = zip(*(p for leg in spec["lines"] for p in leg["path"]))
    scale = min(
        (w - 80) / max(1e-8, max(xs) - min(xs)), 380 / max(1e-8, max(ys) - min(ys))
    )
    for i, line in enumerate(spec["lines"]):
        pts = [
            (
                w / 2 + (x - (max(xs) + min(xs)) / 2) * scale,
                230 - (y - (max(ys) + min(ys)) / 2) * scale,
            )
            for y, x in line["path"]
        ]
        color = ["#05665e", "#a44623", "#3644ac"][i % 3]
        draw.line(pts, color, 5)
        for x, y in (pts[0], pts[-1]):
            draw.ellipse((x - 6, y - 6, x + 6, y + 6), color)
        draw.text((24, 450 + i * 26), line["label"], fill=color, font_size=16)
    buf = io.BytesIO()
    image.save(buf, "PNG")
    return base64.b64encode(buf.getvalue()).decode()


def cached(db, kind, spec, force=False):
    token = key(spec)
    now = time.time()
    row = db.execute("select updated,result from cache where id=?", (token,)).fetchone()
    if row and not force and (kind == "image" or now - row[0] < TTL):
        db.execute("update cache set hit=? where id=?", (now, token))
        return json.loads(row[1])
    value = road(spec) if kind == "route" else render(spec)
    if kind == "route" and (not row or json.loads(row[1]) != value):
        db.execute("delete from cache where kind='image' and instr(spec,?)>0", (token,))
    db.execute(
        "insert or replace into cache values(?,?,?,?,?,?)",
        (token, kind, json.dumps(spec), json.dumps(value), now, None),
    )
    return value


def calculate(db, mode, points, duration):
    if mode == "flight":
        return flight(points, duration)
    profile = {"car": "driving", "walk": "foot"}[mode]
    default = "https://routing.openstreetmap.de/routed-" + (
        "car" if mode == "car" else "foot"
    )
    spec = {
        "provider": os.getenv(mode.upper() + "_URL", default),
        "profile": profile,
        "points": points,
        "options": "overview=full&geometries=geojson",
    }
    return dict(**cached(db, "route", spec), route=key(spec))


def preview(db, state, legs):
    lines = []
    for leg in legs:

        def label(pair):
            return " / ".join(state["locations"][k]["name"] for k in pair if k)

        mode = state["modes"][leg["mode"]]
        if leg["mode"] == "flight":
            mode += " (illustrative)"
        h, m = divmod(int(leg["seconds"] / 60 + 0.5), 60)
        title = f"{label(leg['start'])} > {label(leg['end'])}   {mode}   {leg['km']:.2f} km   {h:02}:{m:02}"
        lines.append({"label": title, "path": leg["path"], "route": leg.get("route")})
    return cached(
        db,
        "image",
        {
            "lines": lines,
            "size": [
                max(960, 16 * max(len(l["label"]) for l in lines)),
                480 + 26 * len(lines),
            ],
            "style": 1,
        },
    )
