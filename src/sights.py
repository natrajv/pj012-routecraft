"""Sight classification, migration and catalogue validation."""

import re
from datetime import datetime
from decimal import Decimal
from urllib.parse import urlsplit

from src.routes import check

DEFAULT_TYPES = (
    ("Homestay", "Accommodation"),
    ("Hotel", "Accommodation"),
    ("Airport", "General"),
    ("Hill", "Hill"),
    ("Lake", "General"),
    ("Museum", "General"),
    ("Fort", "Attraction"),
    ("Temple", "Attraction"),
    ("Park", "Attraction"),
    ("Other", "General"),
)
GROUPS = {group for _, group in DEFAULT_TYPES}


DEFAULT_EVENTS = (
    "Check-out",
    "Sightseeing",
    "Depart for Inter-Sight",
    "Arrive on Inter-Sight",
    "Check-In",
    "Other",
)


def save_event(state, key, name, payload):
    events = state["sightEvents"]
    check(not key or key in events, "Unknown Sight Event.")
    check(
        all(
            i == key or v["name"].casefold() != name.casefold()
            for i, v in events.items()
        ),
        "Sight Event name already exists.",
    )
    order = payload["order"]
    check(type(order) is int and 0 <= order <= 999999, "Invalid display order.")
    check(isinstance(payload["active"], bool), "Invalid status.")
    if not key:
        state["counters"]["SE"] += 1
        key = f"SE{state['counters']['SE']:03}"
    events[key] = {"name": name, "order": order, "active": payload["active"]}
    return key


def migrate(state):
    """Upgrade the original untyped catalogue once, in the records transaction."""
    seed_events = "sightEvents" not in state
    if seed_events:
        state["sightEvents"] = {
            f"SE{i:03}": {"name": name, "order": i, "active": True}
            for i, name in enumerate(DEFAULT_EVENTS, 1)
        }
        state["counters"]["SE"] = len(DEFAULT_EVENTS)
    if "sightTypes" in state:
        return seed_events
    state["sightTypes"] = {
        f"STY{i:03}": {"name": name, "group": group, "active": True}
        for i, (name, group) in enumerate(DEFAULT_TYPES, 1)
    }
    state["counters"]["STY"] = len(DEFAULT_TYPES)
    for item in state["locations"].values():
        if item.get("parent"):
            item.setdefault("sightType", "STY010")
    return True


def save_type(state, key, name, payload):
    types = state["sightTypes"]
    check(not key or key in types, "Unknown Sight Type.")
    check(
        all(
            k == key or v["name"].casefold() != name.casefold()
            for k, v in types.items()
        ),
        "Sight Type name already exists.",
    )
    group = payload.get("group")
    check(group in GROUPS, "Choose an attribute group.")
    active = payload.get("active")
    check(isinstance(active, bool), "Choose Active or Inactive.")
    if not key:
        state["counters"]["STY"] += 1
        key = f"STY{state['counters']['STY']:03}"
    types[key] = {"name": name, "group": group, "active": active}
    return key


def text(payload, field, limit=2000):
    raw = payload.get(field, "")
    check(
        isinstance(raw, (str, int, float)) and len(str(raw)) <= limit,
        f"Invalid {field} or over {limit} characters.",
    )
    return str(raw).strip()


def common_fields(values):
    link = text(values, "mapLink")
    if link:
        parts = urlsplit(link)
        check(
            parts.scheme in {"http", "https"}
            and parts.hostname
            and not re.search(r"[\s\\]", link),
            "Enter a valid HTTP or HTTPS map link.",
        )
        _ = parts.port
    rating = text(values, "rating", 16)
    reviews = text(values, "reviews", 16)
    if rating:
        check(
            re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", rating) and 1 <= Decimal(rating) <= 5,
            "Rating must be between 1 and 5.",
        )
    if reviews:
        check(
            re.fullmatch(r"[0-9]+", reviews),
            "Review count must be a non-negative integer.",
        )
    return {
        "mapLink": link,
        "rating": rating,
        "reviews": reviews,
        "notes": text(values, "notes", 5000),
    }


def amount(values, field):
    value = text(values, field, 32)
    check(
        not value or re.fullmatch(r"[0-9]+(?:\.[0-9]{1,2})?", value),
        "Enter a non-negative INR amount with up to two decimal places.",
    )
    return value


def attributes(group, previous, payload):
    # Keep dormant groups intact. Only accept updates to the active fields.
    stored = previous.get("attributes", {}).copy()
    values = stored | payload
    if group == "Accommodation":
        for field in ("roomCost", "foodCost"):
            stored[field] = amount(values, field)
        for field in ("address", "contact", "mobile", "email"):
            stored[field] = text(values, field)
        phone, email = stored["mobile"], stored["email"]
        check(
            not phone
            or (
                re.fullmatch(r"\+?[0-9 ()-]+", phone)
                and 7 <= len(re.sub(r"\D", "", phone)) <= 15
            ),
            "Enter a valid mobile number.",
        )
        check(
            not email or re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email),
            "Enter a valid email address.",
        )
    if group in ("Attraction", "Hill"):
        stored["entryCharge"] = amount(values, "entryCharge")
        stored["timings"] = text(values, "timings")
    if group == "Hill":
        metres = text(values, "elevationM", 32)
        check(
            not metres or re.fullmatch(r"-?[0-9]+(?:\.[0-9]{1,2})?", metres),
            "Enter elevation in metres with up to two decimal places.",
        )
        stored["elevationM"] = metres
    return stored


def sight_fields(state, key, payload):
    previous = state["locations"].get(key, {})
    type_id = payload.get("sightType")
    types = state["sightTypes"]
    check(
        type_id in types
        and (types[type_id]["active"] or previous.get("sightType") == type_id),
        "Choose an active Sight Type.",
    )
    if "booking" in payload:
        check(
            types[type_id]["group"] == "Accommodation", "Choose an accommodation Sight."
        )
        save_booking(state, key, payload["booking"])
    return {
        "sightType": type_id,
        **common_fields(previous | payload),
        "attributes": attributes(types[type_id]["group"], previous, payload),
    }


def save_booking(state, key, payload):
    check(isinstance(payload, dict), "Invalid booking.")
    trip = state["trips"].get(payload.get("tripId"))
    check(trip and key in trip["members"], "Assign this Sight to the Trip first.")
    booking = {k: amount(payload, k) for k in ("roomOverride", "foodOverride")}
    for field in ("checkIn", "checkOut"):
        stamp = text(payload, field, 16)
        if stamp:
            try:
                datetime.strptime(stamp, "%Y-%m-%dT%H:%M")
            except ValueError:
                raise ValueError(
                    "Enter a valid local check-in or check-out date and time."
                ) from None
            check(len(stamp) == 16, "Use local date and time to the minute.")
        booking[field] = stamp
    if booking["checkIn"] and booking["checkOut"]:
        check(
            booking["checkOut"] > booking["checkIn"],
            "Check-out must be later than check-in.",
        )
    if any(booking.values()):
        trip.setdefault("bookings", {})[key] = booking
    else:
        trip.get("bookings", {}).pop(key, None)
