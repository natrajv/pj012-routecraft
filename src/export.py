"""Excel snapshots of saved itinerary legs, with original itinerary numbering."""

import re
from collections import Counter, defaultdict
from datetime import date
from io import BytesIO
from urllib.parse import quote

import xlsxwriter
from flask import send_file


def excel_response(state, trip_id, scope, indices):
    today = date.today()
    trip = state["trips"][trip_id]["name"]
    stem = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", trip)[:100].strip(" .") or "Trip"
    filename = f"RouteCraft-{stem}-{today.isoformat()}.xlsx"
    buf = BytesIO()
    with xlsxwriter.Workbook(buf, {
        "in_memory": True, "strings_to_formulas": False, "strings_to_urls": False,
    }) as book:
        write_report(book, state, trip_id, scope, indices, today)
    buf.seek(0)
    response = send_file(buf, as_attachment=True, download_name=filename,
                         mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    response.headers["X-Filename"] = quote(filename)
    response.headers["Cache-Control"] = "no-store"
    return response


def write_report(book, state, trip_id, scope, indices, today):
    legs = book.add_worksheet("Legs")
    summary = book.add_worksheet("Summary")
    for sheet in (legs, summary):
        sheet.hide_gridlines(2)
        sheet.freeze_panes(1, 0)
        sheet.set_landscape()
        sheet.fit_to_pages(1, 0)
        sheet.repeat_rows(0)
        sheet.set_row(0, 35)
    header = book.add_format(dict(bold=True, bg_color="#103B38", font_color="white",
                                  text_wrap=True, valign="vcenter"))
    formats = {}
    for band, color in enumerate(["#FFFFFF", "#EAF5F2", "#C5E6DC"]):
        for fmt in ("General", "#,##0.00", "[h]:mm", "0.0%", "dd mmm yyyy"):
            formats[band, fmt] = book.add_format(dict(
                num_format=fmt, bg_color=color, bold=band == 2, valign="vcenter",
                text_wrap=fmt == "General", font_color="#103B38"))

    def row(sheet, n, values, styles=None, total=False):
        for col, value in enumerate(values):
            style = (styles or {}).get(col, "General")
            sheet.write(n, col, value, formats[2 if total else n % 2, style])

    legs.write_row(0, 0, [
        "Leg no.", "Source place", "Source sight", "Source event", "Destination place",
        "Destination sight", "Destination event", "Mode", "Distance (km)", "Duration",
        "Cumulative distance (km)", "Cumulative duration",
    ], header)
    for col, width in enumerate([10, 23, 26, 22, 23, 26, 22, 15, 16, 15, 19, 18]):
        legs.set_column(col, col, width)
    legs.autofilter(0, 0, len(indices), 11)
    places, sights = set(), set()
    events = Counter()
    modes = defaultdict(list)
    distances = {}
    km = seconds = 0
    numeric = "#,##0.00"
    duration = "[h]:mm"
    for n, i in enumerate(indices, 1):
        leg = state["plans"][trip_id][i]
        values = [i + 1]
        for side in ("start", "end"):
            place, sight = leg.get(side) or ("", "")
            places.add(place)
            sights.add(sight)
            for key in (place, sight):
                values.append(state["locations"].get(key, {}).get("name", key or ""))
            event = leg.get(side + "Event")
            name = state["sightEvents"].get(event, {}).get("name", event or "")
            if name:
                events[name] += 1
            values.append(name)
        mode = state["modes"].get(leg.get("mode"), leg.get("mode") or "Unknown")
        distance = leg.get("km") or 0
        elapsed = leg.get("seconds") or 0
        distances[i + 1] = distance
        modes[mode].append(distance)
        km += distance
        seconds += elapsed
        values.extend([mode, distance, elapsed / 86400, km, seconds / 86400])
        row(legs, n, values, {8: numeric, 9: duration, 10: numeric, 11: duration})
    count = len(indices)
    row(legs, count + 1, ["Total"] + [""] * 7 + [km, seconds / 86400, "", ""],
        {8: numeric, 9: duration}, total=True)
    summary.set_column("A:A", 30)
    summary.set_column("B:B", 32)
    summary.set_column("C:D", 18)
    summary.merge_range("A1:D1", "RouteCraft   /   Itinerary summary", header)
    for n, (label, value, fmt) in enumerate([
        ("Trip", state["trips"][trip_id]["name"], "General"),
        ("Export date", today, "dd mmm yyyy"),
        ("Scope", scope.title(), "General"),
        ("Leg count", count, "General"),
        ("Unique places", len(places - {"", None}), "General"),
        ("Unique sights", len(sights - {"", None}), "General"),
        ("Total distance (km)", km, numeric),
        ("Total duration", seconds / 86400, duration),
        ("Average distance (km)", km / count, numeric),
    ], 1):
        row(summary, n, [label, value], {1: fmt})
    for n, (label, choose) in enumerate([("Shortest leg", min), ("Longest leg", max)], 10):
        number = choose(distances, key=distances.get)
        row(summary, n, [label, f"Leg {number}", distances[number], "km"], {2: numeric})
    summary.write_row(13, 0, ["Mode", "Legs", "Distance (km)", "Distance share"], header)
    for n, (mode, values) in enumerate(modes.items(), 14):
        distance = sum(values)
        row(summary, n, [mode, len(values), distance, distance / km if km else 0],
            {2: numeric, 3: "0.0%"})
    start = 16 + len(modes)
    summary.write_row(start - 1, 0, ["Sight event", "Occurrences"], header)
    for n, (name, occurrences) in enumerate(events.most_common() or [("No events", 0)], start):
        row(summary, n, [name, occurrences])

    def chart(title, first, length, column, anchor, color):
        graph = book.add_chart({"type": "bar"})
        last = first + length - 1
        graph.add_series({
            "categories": ["Summary", first, 0, last, 0],
            "values": ["Summary", first, column, last, column],
            "fill": {"color": color}, "data_labels": {"value": True},
        })
        graph.set_title({"name": title})
        graph.set_legend({"none": True})
        graph.set_x_axis({"min": 0})
        graph.set_size({"width": 460, "height": max(235, length * 32)})
        summary.insert_chart(anchor, graph)

    if km:
        chart("Distance by mode (km)", 14, len(modes), 2, "F2", "#076960")
    if events:
        chart("Sight event occurrences", start, len(events), 1, "F16", "#BC4317")
