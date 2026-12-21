// The editable itinerary contains route inputs and events. Selection and calculated
// geometry travel with each row but never count as unsaved edits.
function legInput({
  start,
  end,
  startEvent = "",
  endEvent = "",
  mode,
  duration,
}) {
  return {
    start,
    end,
    startEvent,
    endEvent,
    mode,
    duration: mode === "flight" ? duration : "",
  };
}
function createPlanner(snapshot) {
  const compact = matchMedia("(max-width:1050px)");
  const tripName = trip.selectedOptions[0].textContent;
  const load = () =>
    snapshot.legs.map((route) => ({
      input: legInput(route),
      route,
      checked: true,
    }));
  let rows = load(),
    index = 0,
    editing = null,
    saving = false,
    scroll = 0;
  const inputs = () => rows.map((r) => r.input);
  const changed = () =>
    JSON.stringify(inputs()) !== JSON.stringify(snapshot.legs.map(legInput));
  const formDirty = () =>
    editing &&
    JSON.stringify([...new FormData($("#legForm"))]) !== editing.initial;
  const dirty = () => changed() || formDirty();
  const dropForm = () =>
    !formDirty() || confirm("Discard changes to this leg?");
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const label = (pair) => snapshot.locations[pair[1] || pair[0]].name;
  const disconnected = (i) =>
    i > 0 && !same(rows[i].input.start, rows[i - 1].input.end);
  const status = (r, i) =>
    disconnected(i)
      ? "Disconnected"
      : r.error
        ? "Failed"
        : r.pending || saving
          ? "Calculating…"
          : r.route
            ? "Calculated"
            : r.changed
              ? "Recalculation required"
              : "Pending";
  const total = (group) => {
    const ready = group.filter((r) => r.route);
    return ready.length === group.length
      ? metrics(ready.map((r) => r.route))
      : ready.length + " of " + group.length + " calculated";
  };

  main.innerHTML = `<div id="planner">
    <div class="row catalogTitle"><h2>Planner</h2><div class="row" id="planActions">
    <button id="viewMap">View Map</button><button class="primary" id="addLeg">+ Add leg</button></div></div>
    <div class="catalogBody">
    <section id="legList" aria-label="Trip legs">
      <input type="search" id="legSearch" aria-label="Search legs" placeholder="Search legs by destination or mode">
      <div class="row"><button id="checkAll">Select All</button><button id="uncheck">Clear</button></div>
      <small id="legCount"></small><div id="legRows"></div>
    </section>
    <section id="legDetail" tabindex="-1" aria-label="Leg details">
      <button id="legBack">Back to legs</button><div id="legContent"></div>
    </section></div>
    <footer><div id="planNotice" role="status"></div><div class="row">
    <strong id="planTotal"></strong><button id="discardPlan">Discard changes</button>
    <button id="savePlan" class="primary">Calculate and save</button></div></footer></div>`;
  const body = $("#planner .catalogBody"),
    list = $("#legRows"),
    detail = $("#legContent"),
    search = $("#legSearch"),
    notice = $("#planNotice"),
    save = $("#savePlan"),
    discard = $("#discardPlan");
  function trail(text) {
    breadcrumbs([tripName, back], ...(text ? [[text]] : []));
  }
  function updateTotals() {
    $("#legCount").textContent =
      rows.length +
      " legs · " +
      rows.filter((r) => r.checked).length +
      " selected";
    if (!saving)
      save.textContent =
        !rows.length && changed()
          ? "Save cleared itinerary"
          : "Calculate and save";
    $("#planTotal").textContent =
      rows.length + " legs · " + total(rows) + (changed() ? " · Unsaved" : "");
    save.disabled =
      saving ||
      !!editing ||
      (!rows.length && !changed()) ||
      rows.some((r, i) => disconnected(i));
    discard.disabled = saving || !!editing || !changed();
    mapButton.disabled = saving || !!editing || !rows.length;
    $("#addLeg").disabled = saving || !!editing;
  }
  function matches(r, i) {
    const { start, end, mode } = r.input;
    return [
      "Leg " + (i + 1),
      snapshot.modes[mode],
      ...[...start, ...end]
        .filter(Boolean)
        .map((k) => snapshot.locations[k].name),
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.value.trim().toLowerCase());
  }
  function renderList() {
    const top = list.scrollTop;
    const focused = list.contains(document.activeElement)
      ? document.activeElement
      : null;
    const rowId = focused?.closest("article")?.dataset.row;
    list.replaceChildren();
    rows.forEach((r, i) => {
      if (!matches(r, i)) return;
      const a = document.createElement("article");
      a.className = "row";
      a.dataset.row = i;
      const { start, end, mode } = r.input;
      a.innerHTML = `<input type="checkbox" aria-label="Select leg ${i + 1}" ${r.checked ? "checked" : ""}>
        <button ${i === index ? 'aria-current="true"' : ""}><b>${i + 1}. ${esc(label(start))} → ${esc(label(end))}</b>
        <small>${esc(snapshot.modes[mode])} · ${r.route ? metrics([r.route]) : status(r, i)}</small>
        ${disconnected(i) ? '<span class="warning">Disconnected</span>' : ""}</button>`;
      a.querySelector("input").onchange = (e) => {
        r.checked = e.target.checked;
        selectionChanged();
      };
      a.querySelector("button").onclick = () => choose(i);
      list.append(a);
    });
    if (!list.children.length)
      list.textContent = rows.length
        ? "No matching legs."
        : "Add your first leg to start planning.";
    list.scrollTop = top;
    if (rowId !== undefined)
      list
        .querySelector(`[data-row="${rowId}"] ${focused.tagName}`)
        ?.focus({ preventScroll: true });
    updateTotals();
  }
  let mapping = false,
    camera,
    panelScroll = 0;
  const mapButton = $("#viewMap");
  const chosen = () => rows.filter((r) => r.checked);
  const selectionKey = () => JSON.stringify(chosen().map((r) => r.input));

  function closePreview() {
    if (!mapping) return;
    if (map && chosen().every((r) => r.route))
      camera = {
        key: selectionKey(),
        center: map.getCenter(),
        zoom: map.getZoom(),
      };
    else camera = null;
    mapping = false;
    closeRouteMap();
    $("#legDetail").classList.remove("expanded");
    $("#legDetail").onkeydown = null;
    $("#legBack").textContent = "Back to legs";
    mapButton.textContent = "View Map";
    $("#addLeg").hidden = false;
  }

  function paint(fit = false) {
    const group = chosen();
    const routes = rows
      .map((r, i) => ({ route: r.checked ? r.route : null, i }))
      .filter((x) => x.route);
    const errors = rows.flatMap((r, i) =>
      r.checked && r.error ? ["Leg " + (i + 1) + ": " + r.error] : [],
    );
    $("#mapTotal").textContent = group.length + " selected · " + total(group);
    $("#routeMessage").textContent =
      errors.join(" ") ||
      (!group.length
        ? "Select legs to display routes."
        : group.some((r) => r.pending)
          ? "Calculating selected routes…"
          : "");
    $("#retryRoutes").hidden = !errors.length;
    $("#fitRoutes").disabled = !map || !routes.length;
    const current = rows[index];
    $("#mapFocus").textContent =
      "Leg " +
      (index + 1) +
      " · " +
      label(current.input.start) +
      " → " +
      label(current.input.end) +
      (current.checked ? "" : " (not selected)");
    drawRoutes(
      routes,
      index,
      (i) => {
        index = i;
        renderList();
        list
          .querySelector("[aria-current]")
          ?.scrollIntoView({ block: "nearest" });
        paint();
      },
      fit,
    );
  }

  // Requests belong to individual row objects. Edits replace the row, so
  // late results cannot attach geometry to a changed endpoint or mode.
  async function previewRow(row) {
    const owner = revision;
    row.pending = true;
    try {
      const result = await api("route-preview", { leg: row.input });
      if (owner !== revision || !rows.includes(row)) return;
      row.route = result.route;
    } catch (e) {
      row.error = e.message.replace(/^Leg 1 • /, "");
    } finally {
      row.pending = false;
      if (owner === revision && rows.includes(row) && !saving) {
        if (mapping) {
          renderList();
          if (row.checked) paint(true);
        } else if (!editing) view(notice.textContent);
      }
    }
  }
  function refreshMap(fit = true) {
    for (const r of chosen()) {
      if (!r.route && !r.pending && !r.error) previewRow(r);
    }
    renderList();
    paint(fit);
  }
  function showPreview() {
    if (!mapping) {
      if (!body.classList.contains("opened")) scroll = scrollY;
      body.classList.add("opened");
      panelScroll = $("#legDetail").scrollTop;
      mapping = true;
      $("#addLeg").hidden = true;
      $("#legBack").textContent = "Change leg selection";
      trail("Map");
      detail.innerHTML = `<div class="row"><h3>Route map</h3>
        <button id="fitRoutes">Fit Routes</button><button id="expandMap">Full Screen</button></div>
        <p id="mapTotal"></p><div id="map" aria-label="Selected routes"></div>
        <p id="mapFocus"></p><div id="routeMessage" role="status"></div>
        <button id="retryRoutes">Retry routes</button>`;
      $("#fitRoutes").onclick = () => paint(true);
      $("#expandMap").onclick = () => {
        const expanded = $("#legDetail").classList.toggle("expanded");
        $("#expandMap").textContent = expanded
          ? "Exit Full Screen"
          : "Full Screen";
        $("#expandMap").focus();
      };
      $("#legDetail").onkeydown = (e) => {
        if (
          e.key === "Escape" &&
          $("#legDetail").classList.contains("expanded")
        )
          $("#expandMap").click();
      };
      $("#retryRoutes").onclick = () => {
        chosen().forEach((r) => delete r.error);
        refreshMap();
      };
      openRouteMap();
    }
    body.classList.add("opened");
    mapButton.textContent = "Back to Details";
    $("#legDetail").scrollTop = 0;
    map?.invalidateSize({ animate: false });
    const restore = camera?.key === selectionKey();
    if (restore) map?.setView(camera.center, camera.zoom, { animate: false });
    refreshMap(!restore);
    if (compact.matches) $("#legDetail").focus();
  }
  mapButton.onclick = () => {
    if (!mapping || !body.classList.contains("opened")) return showPreview();
    view();
    $("#legDetail").scrollTop = panelScroll;
    $("#legDetail").focus({ preventScroll: true });
  };
  function selectionChanged() {
    if (mapping) refreshMap();
    else updateTotals();
  }

  function choose(i) {
    if (!dropForm()) return;
    if (mapping) {
      index = i;
      if (!body.classList.contains("opened")) showPreview();
      else {
        renderList();
        paint();
      }
      return;
    }
    scroll = scrollY;
    index = i;
    body.classList.add("opened");
    view();
    if (compact.matches) $("#legDetail").focus();
    else list.querySelector("[aria-current]")?.focus({ preventScroll: true });
  }
  function back() {
    if (!dropForm()) return;
    body.classList.remove("opened");
    view();
    (list.querySelector("[aria-current]") || search).focus({
      preventScroll: true,
    });
    if (compact.matches) scrollTo(0, scroll);
  }
  function endpointInfo(name, [place, sight], event) {
    const type =
      snapshot.sightTypes[snapshot.locations[sight]?.sightType]?.name;
    return `<h4>${name}</h4><dl><dt>Place</dt><dd>${esc(snapshot.locations[place].name)}</dd>
      <dt>Sight</dt><dd>${sight ? esc(label([place, sight])) : "None"}</dd>
      ${sight ? `<dt>Sight Event</dt><dd>${esc(eventLabel(event))}</dd>` : ""}
      ${type ? `<dt>Sight type</dt><dd>${esc(type)}</dd>` : ""}</dl>`;
  }
  function view(message = "") {
    closePreview();
    editing = null;
    notice.textContent = message;
    renderList();
    const r = rows[index];
    if (!r) {
      trail();
      detail.textContent = "No legs yet. Use + Add leg to begin.";
      body.classList.remove("opened");
      return;
    }
    trail("Leg " + (index + 1));
    const { start, end, mode, duration } = r.input;
    $("#legDetail").scrollTop = 0;
    detail.innerHTML = `<div class="row"><h3>Leg ${index + 1}</h3><button id="editLeg">Edit</button>
      <button class="danger" id="deleteLeg">Delete</button></div>
      <div class="legEndpoints"><div>${endpointInfo("Source", start, r.input.startEvent)}</div><div>${endpointInfo("Destination", end, r.input.endEvent)}</div></div>
      <h4>Travel information</h4><dl><dt>Mode</dt><dd>${esc(snapshot.modes[mode])}</dd>
      <dt>Status</dt><dd>${status(r, index)}</dd>
      ${r.route ? `<dt>Distance</dt><dd>${r.route.km.toFixed(2)} km</dd><dt>Duration</dt><dd>${metrics([r.route]).split(" · ")[1]}</dd>` : duration ? `<dt>Flight time</dt><dd>${esc(duration)}</dd>` : ""}</dl>
      <div class="row"><button id="insertBefore">Insert before</button>
      <button id="insertAfter">Insert after</button>
      <button id="up" ${!index ? "disabled" : ""}>Move up</button>
      <button id="down" ${index === rows.length - 1 ? "disabled" : ""}>Move down</button></div>`;
    $("#editLeg").onclick = () => edit(index);
    $("#insertBefore").onclick = () => edit(index, true);
    $("#insertAfter").onclick = () => edit(index + 1, true);
    $("#deleteLeg").onclick = remove;
    $("#up").onclick = () => move(-1);
    $("#down").onclick = () => move(1);
  }
  function edit(i, inserting = false) {
    const add = i === rows.length;
    const original = (!inserting && rows[i]?.input) || {
      start: rows[i - 1]?.input.end || ["", ""],
      end: ["", ""],
      mode: "car",
      duration: "",
    };
    const action = (inserting ? "Insert" : add ? "Add" : "Edit") + " leg " + (i + 1);
    const prior = body.classList.contains("opened");
    if (!prior) scroll = scrollY;
    body.classList.add("opened");
    trail(action);
    notice.textContent = "";
    const endpoint = (
      side,
      name,
    ) => `<fieldset><legend>${name}${i && side === "start" ? " · From previous leg" : ""}</legend>
      <label>${name} Place<select required name="${side}Place"><option value="">Choose…</option>${options(names(""), original[side][0])}</select></label>
      <label>${name} Sight<select name="${side}Sight"></select></label><small></small>
      <label>${name} Sight Event<select name="${side}Event"></select></label></fieldset>`;
    detail.innerHTML = `<form id="legForm"><h3>${action}</h3>
      ${endpoint("start", "Source")}${endpoint("end", "Destination")}
      <label>Mode<select name="mode">${options(snapshot.modes, original.mode)}</select></label>
      <label id="flightTime">Estimated flight · HH:MM<input name="duration" required pattern="[0-9]{2,6}:[0-5][0-9]" placeholder="02:30" value="${esc(original.duration)}"></label>
      <div class="row masterActions"><button type="button" id="cancelLeg">Cancel</button>
      <button class="primary">Apply</button>${add && !inserting ? '<button value="next">Apply &amp; Add Next</button>' : ""}</div></form>`;
    const form = $("#legForm"),
      f = form.elements;
    for (const side of ["start", "end"]) {
      const place = f[side + "Place"],
        sight = f[side + "Sight"],
        event = f[side + "Event"];
      if (i && side === "start") place.disabled = sight.disabled = true;
      const choices = entries(snapshot.sightEvents)
        .filter(([, item]) => item.active)
        .sort(([, a], [, b]) => a.order - b.order)
        .map(([id, item]) => [id, item.name]);
      sight.onchange = () => {
        event.disabled = !sight.value;
        event.innerHTML =
          '<option value="">None</option>' +
          options(Object.fromEntries(choices));
        sight.closest("fieldset").querySelector("small").textContent =
          snapshot.sightTypes[snapshot.locations[sight.value]?.sightType]
            ?.name || "";
      };
      place.onchange = () => {
        sight.innerHTML =
          '<option value="">None</option>' +
          (place.value ? options(names(place.value)) : "");
        sight.onchange();
      };
      place.onchange();
      sight.value = original[side][1];
      sight.onchange();
      const saved = original[side + "Event"];
      if (saved && !snapshot.sightEvents[saved].active)
        event.add(new Option(eventLabel(saved), saved, false, true));
      event.value = saved || "";
    }
    f.mode.onchange = () => {
      $("#flightTime").hidden = f.duration.disabled = f.mode.value !== "flight";
    };
    f.mode.onchange();
    editing = { initial: JSON.stringify([...new FormData(form)]) };
    updateTotals();
    $("#cancelLeg").onclick = () => {
      if (!prior && compact.matches) return back();
      if (!dropForm()) return;
      view();
      $(add ? "#addLeg" : "#editLeg").focus();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const input = legInput({
        start: [f.startPlace.value, f.startSight.value],
        end: [f.endPlace.value, f.endSight.value],
        startEvent: f.startEvent.value,
        endEvent: f.endEvent.value,
        mode: f.mode.value,
        duration: f.duration.value,
      });
      if (inserting) {
        const proposed = rows.slice();
        proposed.splice(i, 0, revise(null, input));
        const events = [input.startEvent, input.endEvent].map(eventLabel).join(" → ");
        if (!reconnect(proposed, `Insert leg ${i + 1}? Events: ${events}`, true)) return;
      } else if (!apply(i, input)) return;
      index = i;
      if (!matches(rows[i], i)) search.value = "";
      view();
      list
        .querySelector("[aria-current]")
        ?.scrollIntoView({ block: "nearest" });
      if (e.submitter?.value === "next") edit(rows.length);
      else $("#editLeg").focus();
    };
    form.querySelector("select:enabled").focus();
  }
  function revise(row, input) {
    if (same(row?.input, input)) return row;
    if (
      row &&
      same(row.input, {
        ...input,
        startEvent: row.input.startEvent,
        endEvent: row.input.endEvent,
      })
    )
      return { input, checked: row.checked, changed: true, route: row.route };
    return { input, checked: row?.checked ?? true, changed: !!row };
  }
  // Build a separate proposal. A cancelled confirmation must leave both
  // the original ordering and the calculated routes untouched.
  function reconnect(proposed, reason, always = false) {
    const affected = [], changes = [];
    proposed.forEach((row, i) => {
      if (!i || same(row.input.start, proposed[i - 1].input.end)) return;
      const input = {
        ...row.input,
        start: proposed[i - 1].input.end,
        startEvent: "",
      };
      proposed[i] = revise(row, input);
      affected.push(i + 1);
      const removed = row.input.startEvent ? "; remove " + eventLabel(row.input.startEvent) : "";
      changes.push(`Leg ${i + 1} source: ${label(row.input.start)} → ${label(input.start)}${removed}`);
    });
    if (always || affected.length) {
      const route = proposed
        .map(
          ({ input: l }, i) =>
            "Leg " +
            (i + 1) +
            ": " +
            label(l.start) +
            " → " +
            label(l.end) +
            " (" +
            snapshot.modes[l.mode] +
            ")",
        )
        .join("\n");
      const impact = affected.length
        ? "\nReconnect and recalculate leg(s) " + affected.join(", ") + "?"
        : "";
      if (
        !confirm(
          reason +
            impact + "\n" + changes.join("\n") +
            "\n\n" +
            (route ||
              "Saving the empty draft will clear this itinerary. Trip assignments and bookings will remain."),
        )
      )
        return false;
    }
    rows = proposed;
    return true;
  }
  function apply(i, input) {
    const proposed = rows.slice();
    proposed[i] = revise(rows[i], input);
    return reconnect(proposed, "Update leg " + (i + 1) + "?");
  }
  function move(delta) {
    const proposed = rows.slice();
    proposed.splice(index + delta, 0, proposed.splice(index, 1)[0]);
    if (
      !reconnect(
        proposed,
        "Move leg " + (index + 1) + " to position " + (index + delta + 1) + "?",
        true,
      )
    )
      return;
    index += delta;
    view();
    list.querySelector("[aria-current]")?.focus();
  }
  function remove() {
    const proposed = rows.filter((_, i) => i !== index);
    if (
      !reconnect(
        proposed,
        "Delete leg " + (index + 1) + " from this draft?",
        true,
      )
    )
      return;
    index = Math.max(0, Math.min(index, rows.length - 1));
    view();
  }
  save.onclick = async () => {
    saving = true;
    main.inert = true;
    save.textContent = "Calculating…";
    rows.forEach((r) => delete r.error);
    view();
    let message;
    try {
      const result = await api("save", {
        legs: inputs(),
        clearItinerary: !rows.length,
      });
      snapshot = result;
      data = result;
      rows = load().map((r, i) => ({ ...r, checked: rows[i].checked }));
      message = rows.length ? "Itinerary saved." : "Itinerary cleared.";
    } catch (error) {
      const match = /Leg (\d+)/.exec(error.message);
      if (match && rows[+match[1] - 1]) {
        index = +match[1] - 1;
        rows[index].error = error.message;
      }
      message = error.message + " Correct the leg or retry Calculate and save.";
    } finally {
      saving = false;
      main.inert = false;
      save.textContent = "Calculate and save";
      view(message);
    }
  };
  discard.onclick = () => {
    if (!confirm("Discard all draft changes and restore the saved itinerary?"))
      return;
    closePreview();
    rows = load();
    index = 0;
    search.value = "";
    view();
  };
  search.oninput = renderList;
  $("#checkAll").onclick = () => {
    rows.forEach((r, i) => {
      if (matches(r, i)) r.checked = true;
    });
    renderList();
    selectionChanged();
  };
  $("#uncheck").onclick = () => {
    rows.forEach((r) => (r.checked = false));
    renderList();
    selectionChanged();
  };
  $("#addLeg").onclick = () => edit(rows.length);
  $("#legBack").onclick = () => {
    if (!mapping) return back();
    body.classList.remove("opened");
    mapButton.textContent = "Return to Map";
    search.focus({ preventScroll: true });
    scrollTo(0, scroll);
  };
  view();
  return {
    dirty,
    get saving() {
      return saving;
    },
  };
}
