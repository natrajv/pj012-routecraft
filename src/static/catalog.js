const masterTypes = {
  T: "Trips",
  PL: "Places",
  ST: "Sights",
  STY: "Sight Types",
  SE: "Sight Events",
  mode: "Travel Modes",
};
let catalogBusy = false;
const compactCatalog = matchMedia("(max-width: 1050px)");
compactCatalog.addEventListener("change", () =>
  $(".catalogBody")?.dispatchEvent(new Event("layout")),
);

function draftValues(form) {
  const fields = new FormData(form);
  for (const [key] of bookingFields) fields.delete(key);
  return JSON.stringify([[...fields], bookingChanges(form)]);
}

function catalog(kind, state = {}) {
  const { locations, trips, modes, sightTypes = {} } = data;
  const fromType = state.origin?.kind === "STY";
  const title = masterTypes[kind],
    singular = title.slice(0, -1);
  const places = entries(locations).filter(([, v]) => !v.parent);
  const children = new Map(places.map(([id]) => [id, []]));
  for (const [id, v] of entries(locations)) {
    if (v.parent) children.get(v.parent).push(id);
  }
  const records =
    kind === "SE"
      ? data.sightEvents
      : kind === "STY"
        ? sightTypes
        : kind === "T"
          ? trips
          : kind === "mode"
            ? Object.fromEntries(
                entries(modes).map(([id, name]) => [id, { name }]),
              )
            : Object.fromEntries(
                entries(locations).filter(([id]) => id.startsWith(kind)),
              );
  const ids = Object.keys(records);
  if (kind === "SE") ids.sort((a, b) => records[a].order - records[b].order);
  let selected = state.id,
    visible,
    opened = !!state.opened;
  let previousScroll = state.scroll || 0,
    pageScroll = state.pageScroll || 0;
  const narrow = () => compactCatalog.matches;

  $("#subnav")?.remove();
  $("#navigation > .active").insertAdjacentHTML(
    "afterend",
    `<div id="subnav">${entries(masterTypes)
      .map(([key, label]) =>
        button(
          label,
          `openPage('Catalogue','${key}')`,
          key === kind ? "active" : "",
        ),
      )
      .join("")}</div>`,
  );
  $("#error").textContent = "";
  main.innerHTML = `<div class="row catalogTitle">
    <div class="row">
      ${kind === "ST" && state.origin ? `<button id="returnToPlaces"><span aria-hidden="true">←</span> Back to ${fromType ? "Sight Types" : "Places"}</button>` : ""}
      <h2>${title}</h2>
    </div>
    ${kind === "mode" ? "" : `<button id="addMaster" class="primary">Add ${singular}</button>`}</div>
    <div class="catalogBody">
      <section id="masterList" aria-label="${title} list">
        <input type="search" id="find" aria-label="Search records" placeholder="Search by name or ID">
        ${
          kind === "ST"
            ? `<select aria-label="Filter by Place" id="parent">
          <option value="">All Places</option>${options(names(""), state.parent)}</select><select id="typeFilter" aria-label="Filter by Sight Type"><option value="">All Sight Types</option>${typeOptions(sightTypes, state.type)}</select>`
            : ""
        }
        <small id="count" role="status"></small>
        <div id="records"></div>
      </section>
      <section id="masterDetail" tabindex="-1" aria-label="${singular} details"></section>
    </div>`;
  const list = $("#records"),
    detail = $("#masterDetail"),
    body = $(".catalogBody");
  const typeFilter = $("#typeFilter");
  const search = $("#find"),
    filter = $("#parent");
  search.value = state.search || "";
  const returnToPlaces = () =>
    openPage("Catalogue", fromType ? "STY" : "PL", state.origin);
  if ($("#returnToPlaces")) $("#returnToPlaces").onclick = returnToPlaces;
  const context = () => ({
    id: selected,
    search: search.value,
    parent: filter?.value,
    type: typeFilter?.value,
    scroll: narrow() ? previousScroll : list.scrollTop,
    pageScroll,
    opened,
    origin: state.origin,
  });
  const matches = (id) =>
    (!typeFilter?.value || typeFilter.value === records[id].sightType) &&
    (!filter?.value || filter.value === records[id].parent) &&
    (id + " " + records[id].name)
      .toLowerCase()
      .includes(search.value.trim().toLowerCase());

  function trail(action) {
    const place = locations[filter?.value];
    const path = [];
    if (fromType) path.push(["Sight Types", returnToPlaces]);
    else if (place) path.push(["Places", returnToPlaces]);
    path.push([place ? place.name + " – Sights" : title, back]);
    if (action) path.push([action]);
    else if (selected && (opened || !narrow()))
      path.push([records[selected].name]);
    breadcrumbs(...path);
  }

  body.addEventListener("layout", () =>
    trail($("#masterForm h3")?.textContent),
  );

  function counts(members) {
    const sights = members.filter((id) => locations[id].parent).length;
    const total = members.length - sights;
    return (
      total +
      (total === 1 ? " Place" : " Places") +
      " · " +
      sights +
      (sights === 1 ? " Sight" : " Sights")
    );
  }

  function highlight(id) {
    for (const row of list.querySelectorAll("[data-id]")) {
      if (row.dataset.id === id) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    }
  }

  function render() {
    visible = ids.filter(matches);
    if (!visible.includes(selected)) selected = visible[0];
    $("#count").textContent = visible.length + " of " + ids.length + " records";
    list.replaceChildren();
    for (const id of visible) {
      const item = records[id];
      const info =
        kind === "PL"
          ? children.get(id).length +
            (children.get(id).length === 1 ? " Sight" : " Sights")
          : kind === "ST"
            ? [
                locations[item.parent].name,
                sightTypes[item.sightType]?.name,
                item.rating && "★ " + item.rating,
              ]
                .filter(Boolean)
                .join(" · ")
            : kind === "SE"
              ? item.order + (item.active ? "" : " · Inactive")
              : kind === "STY"
                ? item.group + (item.active ? "" : " · Inactive")
                : kind === "T"
                  ? counts(item.members)
                  : "";
      const row = document.createElement("button");
      row.dataset.id = id;
      row.innerHTML = `<b>${esc(item.name)}</b><small>${esc(id)}${info ? " · " + esc(info) : ""}</small>`;
      row.onclick = () => {
        if (!canLeave()) return;
        remember();
        selected = id;
        opened = true;
        view();
        if (narrow()) detail.focus();
      };
      list.append(row);
    }
    if (!visible.length) {
      list.innerHTML = ids.length
        ? "No matching records. <button>Clear filters</button>"
        : "No records yet.";
      if (ids.length)
        list.querySelector("button").onclick = () => {
          search.value = "";
          if (filter) filter.value = "";
          if (typeFilter) typeFilter.value = "";
          render();
          search.focus();
        };
    }
    view();
  }

  function remember() {
    if (!opened || !narrow()) {
      previousScroll = list.scrollTop;
      pageScroll = scrollY;
    }
  }

  function back() {
    if (!canLeave()) return;
    opened = false;
    view();
    list.scrollTop = previousScroll;
    (list.querySelector("[aria-current]") || search).focus({
      preventScroll: true,
    });
    if (narrow()) scrollTo(0, pageScroll);
  }

  function panel(action, selectedId = selected) {
    $("#error").textContent = "";
    body.classList.toggle("opened", opened);
    search.disabled = !!action;
    if (typeFilter) typeFilter.disabled = !!action;
    if (filter) filter.disabled = !!action;
    const clear = list.querySelector("button:not([data-id])");
    if (clear) clear.disabled = !!action;
    if ($("#addMaster")) $("#addMaster").disabled = !!action;
    highlight(selectedId);
    trail(action);
    detail.scrollTop = 0;
    detail.innerHTML = `<button id="backList">Back to ${title}</button>
      <div id="masterContent"></div><p class="warning" role="alert"></p>`;
    $("#backList").onclick = back;
    return $("#masterContent");
  }

  function related(keys, source = locations) {
    return keys.length
      ? "<ul>" +
          keys
            .map(
              (key) =>
                `<li>${esc(source[key].name)} <small>${esc(key)}</small></li>`,
            )
            .join("") +
          "</ul>"
      : "<p>None</p>";
  }

  function view() {
    const content = panel();
    if (!selected) {
      content.textContent = ids.length
        ? "No matching records."
        : "No records yet.";
      return;
    }
    const item = records[selected];
    const fields = [[singular + " ID", selected]];
    if (kind === "SE")
      fields.push(
        ["Display order", item.order],
        ["Status", item.active ? "Active" : "Inactive"],
      );
    if (kind === "STY")
      fields.push(
        ["Attribute Group", item.group],
        ["Status", item.active ? "Active" : "Inactive"],
        ["Attributes", sightGroups[item.group]],
      );
    if (item.sightType)
      fields.push(["Sight Type", sightTypes[item.sightType].name]);
    if (item.parent)
      fields.push([
        "Parent Place",
        locations[item.parent].name + " · " + item.parent,
      ]);
    if (item.coords)
      fields.push(["Latitude", item.coords[0]], ["Longitude", item.coords[1]]);
    if (item.members) fields.push(["Destinations", counts(item.members)]);
    content.innerHTML = `<small>${singular} details</small>
      <div class="row"><h3>${esc(item.name)}</h3><button id="editMaster">Edit</button>
      ${kind === "mode" ? "" : '<button id="deleteMaster" class="danger">Delete</button>'}</div>
      <dl>${fields.map(([label, value]) => `<dt>${label}</dt><dd>${esc(value)}</dd>`).join("")}</dl>`;
    if (kind === "T") {
      const assigned = new Set(item.members);
      content.innerHTML +=
        "<h4>Assigned destinations</h4>" +
        (places
          .filter(([id]) => assigned.has(id))
          .map(([id, place]) => {
            const sights = children.get(id).filter((key) => assigned.has(key));
            return `<details open><summary>${esc(place.name)} · ${id} (${sights.length})</summary>
            ${sights.length ? related(sights) : "No assigned Sights"}</details>`;
          })
          .join("") || "None");
    }
    if (kind === "PL" || kind === "STY") {
      const sights =
        kind === "PL"
          ? children.get(selected)
          : Object.keys(locations).filter(
              (id) => locations[id].sightType === selected,
            );
      content.innerHTML += `<div class="row"><h4>Associated Sights (${sights.length})</h4>
        <button id="viewSights">View Sights</button></div>${related(sights)}`;
    }
    if (item.coords) {
      const assigned = Object.keys(trips).filter((id) =>
        trips[id].members.includes(selected),
      );
      content.innerHTML += `<h4>Assigned Trips (${assigned.length})</h4>${related(assigned, trips)}`;
    }
    if (kind === "ST") sightDetails(content, item, selected, state.bookingTrip);
    if ($("#viewSights"))
      $("#viewSights").onclick = () =>
        openPage("Catalogue", "ST", {
          [kind === "PL" ? "parent" : "type"]: selected,
          origin: { ...context(), kind, opened: true, restoreScroll: true },
        });
    $("#editMaster").onclick = () => edit(selected);
    if ($("#deleteMaster"))
      $("#deleteMaster").onclick = () => {
        if (
          confirm(
            "Delete " +
              item.name +
              " (" +
              selected +
              ")? " +
              (Object.keys(item.bookings || {}).length
                ? "This will delete this Trip's bookings. "
                : "") +
              "This cannot be undone.",
          )
        ) {
          const index = visible.indexOf(selected);
          persist(
            { kind: "delete", id: selected },
            visible[index + 1] || visible[index - 1],
          );
        }
      };
  }

  function assignments(form, members) {
    const checked = new Set(members);
    const checkbox = (
      id,
    ) => `<label><input type="checkbox" name="members" value="${id}"
      ${checked.has(id) ? "checked" : ""}> ${esc(locations[id].name)} · ${id}</label>`;
    const group = form.querySelector("#assignments");
    group.innerHTML =
      `<h4>Assigned destinations</h4>
      <input type="search" aria-label="Search destinations" placeholder="Search destinations">
      <p role="status"></p>` +
      (places
        .map(
          ([id]) =>
            `<details open><summary>${checkbox(id)}</summary>
        ${children.get(id).map(checkbox).join("")}</details>`,
        )
        .join("") || "No Places yet.");
    const boxes = new Map(
      [...group.querySelectorAll("[name=members]")].map((box) => [
        box.value,
        box,
      ]),
    );
    function update() {
      group.querySelector("p").textContent =
        counts(new FormData(form).getAll("members")) + " selected";
    }
    group.onchange = (event) => {
      const box = event.target;
      if (box.name !== "members") return;
      const parent = locations[box.value].parent;
      if (parent && box.checked) boxes.get(parent).checked = true;
      if (!parent && !box.checked) {
        const affected = children
          .get(box.value)
          .filter((key) => boxes.get(key).checked);
        if (
          affected.length &&
          !confirm(
            "Remove " + affected.length + " selected Sights from this trip?",
          )
        )
          box.checked = true;
        else affected.forEach((key) => (boxes.get(key).checked = false));
      }
      update();
    };
    group.querySelector("input").oninput = (event) => {
      const query = event.target.value.trim().toLowerCase();
      for (const block of group.querySelectorAll("details")) {
        const parentMatch = block
          .querySelector("summary")
          .textContent.toLowerCase()
          .includes(query);
        block.hidden = !block.textContent.toLowerCase().includes(query);
        if (query && !block.hidden) block.open = true;
        for (const label of block.querySelectorAll(":scope > label"))
          label.hidden =
            !parentMatch && !label.textContent.toLowerCase().includes(query);
      }
    };
    update();
  }

  function edit(id) {
    const bookingTrip = $("#bookingTrip")?.value;
    remember();
    const wasOpen = opened;
    opened = true;
    const item = records[id] || { parent: filter?.value };
    const action = (id ? "Edit " : "Add ") + singular;
    const content = panel(action, id || null);
    content.innerHTML = `<form id="masterForm">
      <h3>${action}</h3><small>${id ? esc(id) : "ID assigned on save"}</small>
      <label>Name<input required maxlength="80" name="name" value="${esc(item.name || "")}"></label>
      ${
        kind === "ST"
          ? `<label>Sight Type<select name="sightType" required><option value="">Select a Sight Type</option>${typeOptions(sightTypes, item.sightType || (sightTypes[typeFilter.value]?.active ? typeFilter.value : ""), true)}</select></label><label>Parent Place<select required name="parent">
        ${options(names(""), item.parent)}</select></label>`
          : ""
      }
      ${
        ["PL", "ST"].includes(kind)
          ? ["Latitude", "Longitude"]
              .map(
                (label, i) =>
                  `<label>${label}<input required name="${i ? "lon" : "lat"}" value="${esc(item.coords?.[i] ?? "")}"></label>`,
              )
              .join("")
          : ""
      }
      ${
        kind === "SE"
          ? `<label>Display order<input required type="number" min="0" max="999999" name="order" value="${item.order ?? ids.length + 1}"></label>
      <label>Status<select name="active"><option value="yes">Active</option><option value="no" ${item.active === false ? "selected" : ""}>Inactive</option></select></label>`
          : ""
      }
      ${kind === "STY" ? typeEditor(item) : ""}
      ${kind === "T" ? '<div id="assignments"></div>' : ""}
      <div class="row masterActions"><button type="button" id="cancelEdit">Cancel</button>
      <button class="primary">Save</button></div></form>`;
    const form = $("#masterForm");
    if (kind === "STY") initTypeEditor(form, item, id);
    if (kind === "ST") sightEditor(form, item, id, bookingTrip);
    if (kind === "T") assignments(form, item.members || []);
    form.dataset.initial = draftValues(form);
    form.elements.namedItem("name").focus();
    $("#cancelEdit").onclick = () => {
      if (!wasOpen && narrow()) return back();
      if (!canLeave()) return;
      opened = wasOpen;
      view();
      ($("#editMaster") || $("#addMaster"))?.focus();
    };
    form.onsubmit = (event) => {
      event.preventDefault();
      const fields = new FormData(form);
      const members = fields.getAll("members");
      const removed = Object.keys(item.bookings || {}).filter(
        (key) => !members.includes(key),
      );
      if (
        removed.length &&
        !confirm(
          "Remove bookings for " +
            removed.length +
            " unassigned Sights from this Trip?",
        )
      )
        return;
      const booking = bookingChanges(form);
      for (const [key] of bookingFields) fields.delete(key);
      persist({
        kind,
        id: id || "",
        ...Object.fromEntries(fields),
        ...(kind === "SE" ? { order: Number(fields.get("order")) } : {}),
        ...(kind === "STY" || kind === "SE"
          ? { active: fields.get("active") === "yes" }
          : {}),
        members,
        ...(removed.length ? { removeBookings: true } : {}),
        ...(booking ? { booking } : {}),
      });
    };
  }

  async function persist(payload, next) {
    if (catalogBusy) return;
    catalogBusy = true;
    main.inert = true;
    const restore = context();
    restore.bookingTrip = $("#bookingTrip")?.value;
    let committed = false;
    try {
      const result = await api("master", payload);
      committed = true;
      const deleting = payload.kind === "delete";
      restore.id = deleting ? next : result.id;
      restore.opened = !!restore.id;
      restore.reveal = !deleting;
      await refreshTrips();
      data = await api("catalog");
      catalog(kind, restore);
    } catch (error) {
      const warning = $("#masterDetail .warning");
      if (committed) {
        main.innerHTML =
          '<section role="alert">Changes saved. Could not reload records. <button>Retry refresh</button></section>';
        $("main button").onclick = () => home("Catalogue", kind, restore);
      } else if (warning) {
        warning.textContent = error.message;
        warning.scrollIntoView({ block: "nearest" });
      } else $("#error").textContent = error.message;
    } finally {
      main.inert = false;
      catalogBusy = false;
    }
  }

  if ($("#addMaster")) $("#addMaster").onclick = () => edit();
  function filterList() {
    $("#filterNotice")?.remove();
    render();
    list.scrollTop = 0;
    if (!narrow())
      list
        .querySelector("[aria-current]")
        ?.scrollIntoView({ block: "nearest" });
  }
  search.oninput = filterList;
  if (typeFilter) typeFilter.onchange = filterList;
  if (filter) filter.onchange = filterList;
  if (state.reveal && records[selected] && !matches(selected)) {
    if (filter && filter.value !== records[selected].parent) filter.value = "";
    if (typeFilter && typeFilter.value !== records[selected].sightType)
      typeFilter.value = "";
    if (!matches(selected)) search.value = "";
    $("#count").insertAdjacentHTML(
      "afterend",
      '<small id="filterNotice" role="status">Filters adjusted to show the saved record.</small>',
    );
  }
  render();
  list.scrollTop = previousScroll;
  if (!narrow() && opened && !state.restoreScroll)
    list.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
}
