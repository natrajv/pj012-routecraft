const sightGroups = {
  General: "Shared Sight fields",
  Accommodation: "Room and food estimates, address, contacts and trip bookings",
  Attraction: "Entry charges and visiting timings",
  Hill: "Entry charges, visiting timings and elevation (m)",
};

function typeOptions(types, selected, editing = false) {
  return options(
    Object.fromEntries(
      entries(types)
        .filter(([id, t]) => !editing || t.active || id === selected)
        .map(([id, t]) => [id, t.name + (t.active ? "" : " (inactive)")]),
    ),
    selected,
  );
}

function typeEditor(item) {
  return `<label>Attribute Group<select required name="group">
    ${options(Object.fromEntries(Object.keys(sightGroups).map((g) => [g, g])), item.group)}</select></label>
    <label>Status<select name="active">${options({ yes: "Active", no: "Inactive" }, item.active === false ? "no" : "yes")}</select></label>
    <small id="groupHint"></small>`;
}

function initTypeEditor(form, item, id) {
  const group = form.elements.namedItem("group");
  group.onchange = () => {
    $("#groupHint").textContent = sightGroups[group.value];
  };
  group.onchange();
  if (
    item.group &&
    Object.values(data.locations).some((v) => v.sightType === id)
  ) {
    group.onchange = () => {
      if (
        group.value !== item.group &&
        !confirm(
          "Changing the group may hide fields on assigned Sights. Saved values will be retained. Continue?",
        )
      )
        group.value = item.group;
      $("#groupHint").textContent = sightGroups[group.value];
    };
  }
}

const commonFields = [
  ["mapLink", "Map link", "url"],
  [
    "rating",
    "Google Maps rating (1–5)",
    "number",
    'min="1" max="5" step="any"',
  ],
  ["reviews", "Review count", "number", 'min="0" step="1"'],
  ["notes", "Notes", "textarea"],
];

function fieldInputs(item, fields) {
  return fields
    .map(([key, label, type = "text", attrs = ""]) => {
      const value = esc(item[key] ?? "");
      const control =
        type === "textarea"
          ? `<textarea name="${key}" maxlength="${key === "notes" ? 5000 : 2000}">${value}</textarea>`
          : `<input name="${key}" type="${type}" value="${value}" ${attrs}>`;
      return `<label>${label}${control}</label>`;
    })
    .join("");
}

function detailGroup(item, heading, fields) {
  const rows = fields
    .map(([key, label]) => {
      const value = item[key];
      if (value == null || value === "") return "";
      let display = esc(value);
      if (key === "mobile" || key === "email") {
        const href =
          key === "mobile"
            ? "tel:" + value.replace(/[^+0-9]/g, "")
            : "mailto:" + encodeURIComponent(value).replace("%40", "@");
        display = `<a href="${esc(href)}">${display}</a>`;
      }
      if (key === "mapLink" && /^https?:\/\//i.test(value))
        display = `<a href="${display}" target="_blank" rel="noopener noreferrer">Open map ↗</a>`;
      return `<dt>${label}</dt><dd>${display}</dd>`;
    })
    .join("");
  return rows ? `<h4>${heading}</h4><dl>${rows}</dl>` : "";
}

function sightDetails(content, item, id, tripId) {
  const group = data.sightTypes?.[item.sightType]?.group;
  const info = sections
    .filter(([, , groups]) => groups.includes(group))
    .map(([title, fields]) => detailGroup(item.attributes || {}, title, fields))
    .join("");
  content
    .querySelector("dl")
    .insertAdjacentHTML(
      "afterend",
      info + detailGroup(item, "Map, reviews and notes", commonFields),
    );
  if (group === "Accommodation") {
    const box = document.createElement("fieldset");
    content.querySelector("dl").after(box);
    bookingPanel(box, item, id, tripId, false);
  }
}

function sightEditor(form, item, id, tripId) {
  form
    .querySelector(".masterActions")
    .insertAdjacentHTML(
      "beforebegin",
      `<div id="dynamicFields"></div><fieldset><legend>Map, reviews and notes</legend>${fieldInputs(item, commonFields)}</fieldset>`,
    );
  dynamicFields(form, item, id, tripId);
}

const money = ["number", 'min="0" step="0.01"'];
const accommodation = [
  ["roomCost", "Estimated room cost (INR per room per night)", ...money],
  ["foodCost", "Estimated food cost (INR per person per day)", ...money],
  ["address", "Address", "textarea"],
];
const contacts = [
  ["contact", "Contact person"],
  ["mobile", "Mobile", "tel"],
  ["email", "Email", "email"],
];
const visiting = [
  ["entryCharge", "Entry charges (INR per person per visit)", ...money],
  ["timings", "Visiting timings"],
];
const elevation = [
  ["elevationM", "Elevation above sea level (m)", "number", 'step="0.01"'],
];
const sections = [
  ["Accommodation", accommodation, ["Accommodation"]],
  ["Contact details", contacts, ["Accommodation"]],
  ["Visiting information", visiting, ["Attraction", "Hill"]],
  ["Elevation", elevation, ["Hill"]],
];

function dynamicFields(form, item, id, tripId) {
  const type = form.elements.namedItem("sightType");
  const container = form.querySelector("#dynamicFields");
  container.innerHTML = sections
    .map(
      ([title, fields]) =>
        `<fieldset hidden disabled><legend>${title}</legend>${fieldInputs(item.attributes || {}, fields)}</fieldset>`,
    )
    .join("");
  const box = document.createElement("fieldset");
  box.id = "bookingPanel";
  box.disabled = box.hidden = true;
  container.after(box);
  bookingPanel(box, item, id, tripId, true);
  let current = type.value;
  function update() {
    const group = data.sightTypes[type.value]?.group;
    const panels = Array.from(container.children);
    const hide = sections.map(([, , groups]) => !groups.includes(group));
    const losing =
      (!box.hidden &&
        group !== "Accommodation" &&
        (bookingChanges(form) ||
          Object.values(data.trips).some((t) => t.bookings?.[id]))) ||
      panels.some(
        (panel, i) =>
          hide[i] &&
          !panel.hidden &&
          Array.from(panel.elements).some((field) => field.value !== ""),
      );
    if (
      losing &&
      !confirm(
        "Changing type will hide populated fields. Saved values are retained. Unsaved hidden changes will not be saved. Continue?",
      )
    ) {
      type.value = current;
      return;
    }
    current = type.value;
    box.hidden = box.disabled = group !== "Accommodation";
    panels.forEach((panel, i) => {
      panel.hidden = panel.disabled = hide[i];
    });
  }
  type.onchange = update;
  update();
}

const bookingFields = [
  ["checkIn", "Check-in", "datetime-local"],
  ["checkOut", "Check-out", "datetime-local"],
  ["roomOverride", "Room override (INR per room per night)", ...money],
  ["foodOverride", "Food override (INR per person per day)", ...money],
];

function bookingChanges(form) {
  const box = form.querySelector("#bookingPanel");
  if (!box || box.disabled || !box.querySelector("#bookingTrip")) return null;
  const values = Object.fromEntries(
    bookingFields.map(([key]) => [key, form.elements.namedItem(key).value]),
  );
  return box.dataset.initial === JSON.stringify(values)
    ? null
    : { tripId: box.dataset.tripId, ...values };
}

function bookingPanel(box, item, id, preferred, editing) {
  const trips = entries(data.trips).filter(([, t]) => t.members.includes(id));
  box.innerHTML = "<legend>Trip booking</legend>";
  if (!trips.length) {
    box.innerHTML +=
      "<small>Assign this Sight to a Trip to enter booking details.</small>";
    return;
  }
  const choices = Object.fromEntries(
    trips.map(([key, t]) => [key, t.name + " · " + key]),
  );
  box.innerHTML += `<label>Booking Trip<select id="bookingTrip">${options(choices, choices[preferred] ? preferred : active)}</select></label>
    <div class="bookingValues"></div>`;
  const selector = box.querySelector("select");
  const body = box.querySelector(".bookingValues");
  function render() {
    const key = selector.value;
    box.dataset.tripId = key;
    const booking = data.trips[key].bookings?.[id] || {};
    if (editing) {
      body.innerHTML =
        "<small>Use local time at the accommodation. Leave overrides blank to use the shared estimates above.</small>" +
        fieldInputs(booking, bookingFields);
      box.dataset.initial = JSON.stringify(
        Object.fromEntries(
          bookingFields.map(([k]) => [
            k,
            box.querySelector(`[name="${k}"]`).value,
          ]),
        ),
      );
    } else {
      const effective = (override, field) =>
        booking[override]
          ? booking[override] + " (override)"
          : item.attributes?.[field]
            ? item.attributes[field] + " (default)"
            : "Not set";
      body.innerHTML = detailGroup(
        {
          checkIn: booking.checkIn?.replace("T", " "),
          checkOut: booking.checkOut?.replace("T", " "),
          roomCost: effective("roomOverride", "roomCost"),
          foodCost: effective("foodOverride", "foodCost"),
        },
        "Stay and estimates",
        [...bookingFields.slice(0, 2), ...accommodation.slice(0, 2)],
      );
    }
  }
  selector.onchange = () => {
    if (
      editing &&
      bookingChanges(box.form) &&
      !confirm("Discard unsaved booking changes for this Trip?")
    ) {
      selector.value = box.dataset.tripId;
      return;
    }
    render();
  };
  render();
}
