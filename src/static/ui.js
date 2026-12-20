const $ = (s) => document.querySelector(s),
  main = $("main"),
  trip = $("#trip");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const entries = Object.entries;
const options = (obj, value) =>
  entries(obj)
    .map(
      ([k, v]) =>
        `<option value="${k}" ${k === value ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("");
const button = (label, code, cls = "") =>
  `<button type="button" class="${cls}" onclick="${code}">${label}</button>`;
let data, active, page, legs, selected, focusIndex, map, layers;
async function api(action, body = {}) {
  $("#error").textContent = "";
  const response = await fetch("/api/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trip: active, ...body }),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Request failed");
  return result;
}
window.onunhandledrejection = (e) => {
  $("#error").textContent = e.reason.message;
  scrollTo(0, 0);
};
async function refreshTrips() {
  const h = await api("home");
  active = h.active;
  trip.innerHTML =
    '<option disabled value="">Select a trip</option>' +
    options(h.trips, active);
  trip.value = active || "";
}
async function home(target, kind, filters) {
  await refreshTrips();
  await openPage(target || "Dashboard", kind, filters);
}
const mapResize = new ResizeObserver(() =>
  map?.invalidateSize({ animate: false }),
);
let planner,
  revision = 0;
function toggleMenu() {
  const nav = $("#navigation");
  nav.hidden = !nav.hidden;
  $("#menu").setAttribute("aria-expanded", String(!nav.hidden));
}
function dirty() {
  const draft = $("#masterForm");
  if (draft) return draft.dataset.initial !== draftValues(draft);
  return !!planner?.dirty();
}
function canLeave() {
  if (catalogBusy || planner?.saving) return false;
  return !dirty() || confirm("Discard unsaved " + page + " changes?");
}
window.addEventListener("beforeunload", (e) => {
  if (dirty()) {
    e.preventDefault();
    e.returnValue = true;
  }
});
trip.onchange = async () => {
  if (!canLeave()) {
    trip.value = active || "";
    return;
  }
  await api("select", { trip: trip.value });
  $("#masterForm")?.remove();
  planner = undefined;
  await home("Viewer");
};
function breadcrumbs(...children) {
  const trail = [["Dashboard", () => openPage("Dashboard")]];
  if (page !== "Dashboard") trail.push([page, () => openPage(page)]);
  trail.push(...children);
  const list = $("#breadcrumbs ol");
  list.replaceChildren();
  trail.forEach(([label, go], index) => {
    const item = document.createElement("li");
    const current = index === trail.length - 1;
    const element = document.createElement(current ? "span" : "button");
    element.textContent = label;
    if (current) element.setAttribute("aria-current", "page");
    else {
      element.setAttribute("aria-label", "Go to " + label);
      element.onclick = go;
    }
    item.append(element);
    list.append(item);
  });
}
async function openPage(target, kind = "PL", filters) {
  if (!canLeave()) return;
  planner = undefined;
  const current = ++revision;
  page = target;
  breadcrumbs();
  closeRouteMap();
  $("#navigation").innerHTML = ["Dashboard", "Catalogue", "Planner", "Viewer", "Caches"]
    .map((v) => button(v, `openPage('${v}')`, v === page ? "active" : ""))
    .join("");
  main.innerHTML = "Loading…";
  $("#navigation .active").setAttribute("aria-current", "page");

  if (page === "Caches") return caches();
  if (page === "Catalogue" || page === "Dashboard") {
    const result = await api("catalog");
    if (current !== revision) return;
    data = result;
    return page === "Dashboard" ? dashboard() : catalog(kind, filters);
  }
  if (!active) {
    main.innerHTML = `<h2>${page}</h2><section>Select a trip above or create one in Catalogue.</section>`;
    return;
  }
  const result = await api("view");
  if (current !== revision) return;
  data = result;
  legs = data.legs;
  if (page === "Planner") {
    planner = createPlanner(result);
    return;
  }
  viewer();
}
async function chooseTrip(id, target) {
  await api("select", { trip: id });
  await home(target);
}
function tripCard([id, record]) {
  const members = [...new Set(record.members)];
  const lists = ["Places", "Sights"]
    .map((label) => {
      const keys = members.filter((k) =>
        label === "Places"
          ? !data.locations[k].parent
          : data.locations[k].parent,
      );
      return `<details><summary>${keys.length} ${keys.length === 1 ? label.slice(0, -1) : label}</summary><ul>${
        keys
          .map((k) => {
            const item = data.locations[k];
            return `<li>${esc(item.name)} ${item.parent ? " · " + esc(data.locations[item.parent].name) : ""}</li>`;
          })
          .join("") || "<li>None assigned</li>"
      }</ul></details>`;
    })
    .join("");
  return `<section class="tripCard"><small>${id}${id === active ? " · Active trip" : ""}</small><h3>${esc(record.name)}</h3>${lists}
 <div class="row">${button("Plan", `chooseTrip('${id}','Planner')`, "primary")}${button("View", `chooseTrip('${id}','Viewer')`)}</div></section>`;
}
function dashboard() {
  const { locations, trips } = data;
  const counts = { T: Object.keys(trips).length, PL: 0, ST: 0 };
  for (const location of Object.values(locations))
    counts[location.parent ? "ST" : "PL"]++;
  main.innerHTML = `<h2>Dashboard</h2><div class="tiles">${entries({
    T: "Trips",
    PL: "Places",
    ST: "Sights",
  })
    .map(([kind, label]) =>
      button(
        "Total " + label + "<strong>" + counts[kind] + "</strong>",
        `openPage('Catalogue','${kind}')`,
        "stat",
      ),
    )
    .join("")}</div>
 <h3>My Trips</h3><div id="trips" class="tiles">${counts.T ? entries(trips).map(tripCard).join("") : `<section>No trips yet. ${counts.PL ? "Assign your Places to a new trip." : "Add your first Place in Catalogue to get started."}</section>`}</div>`;
}
function names(parent) {
  return Object.fromEntries(
    entries(data.locations)
      .filter(([, v]) => v.parent === parent)
      .map(([k, v]) => [k, k + " · " + v.name]),
  );
}
function title(pair) {
  return pair
    .filter(Boolean)
    .map((k) => esc(data.locations[k].name) + " (" + k + ")")
    .join(" / ");
}
function metrics(rows) {
  const min = Math.round(rows.reduce((s, l) => s + l.seconds, 0) / 60);
  return (
    rows.reduce((s, l) => s + l.km, 0).toFixed(2) +
    " km · " +
    [Math.floor(min / 60), min % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":")
  );
}
function summary(l) {
  return (
    esc(data.modes[l.mode]) +
    (l.mode === "flight" ? " · illustrative flight arc" : "") +
    " · " +
    metrics([l])
  );
}
function eventLabel(id) {
  const event = data.sightEvents[id];
  return event ? event.name + (event.active ? "" : " (inactive)") : "None";
}
function viewer() {
  if (!legs.length) {
    main.innerHTML =
      "<h2>Viewer</h2><section>No saved legs yet. Open Planner to add your first leg.</section>";
    return;
  }
  selected = new Set(legs.keys());
  focusIndex = 0;
  main.innerHTML = `<h2>Viewer</h2><p>Itinerary · ${metrics(legs)}</p>
 <div class="grid"><div><p class="row"><input aria-label="Search" id="search" placeholder="Find a Place or Sight" oninput="renderSelection()">
 <select aria-label="Filter mode" id="mode" onchange="renderSelection()"><option value="">All modes</option>${options(data.modes)}</select></p>
 ${button("Select All", "visible().forEach(i=>selected.add(i));renderSelection()")} ${button("Deselect All", "selected.clear();renderSelection()")}
 <p id="total"></p><div id="rows"></div></div>
 <aside><div id="map"></div><section id="details"></section>${button("Preview selected PNG", "png()")}<div id="preview"></div></aside></div>`;
  openRouteMap();
  renderSelection();
}
function closeRouteMap(){
  mapResize.disconnect();
  map?.remove();
  map=null;
  layers=null;
}
function openRouteMap() {
  if (window.L) {
    map = L.map("map").setView([10, 0], 2);
    mapResize.observe($("#map"));
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    layers = L.layerGroup().addTo(map);
  } else $("#map").textContent = "Map unavailable. Check your connection.";
}
function visible() {
  return [...legs.keys()].filter((i) => {
    const l = legs[i];
    return (
      (!$("#mode").value || l.mode === $("#mode").value) &&
      [...l.start, ...l.end].some(
        (k) =>
          k &&
          data.locations[k].name
            .toLowerCase()
            .includes($("#search").value.toLowerCase()),
      )
    );
  });
}
function renderSelection() {
  $("#rows").innerHTML =
    visible()
      .map((i) => {
        const l = legs[i];
        return `<article class="row"><input type="checkbox" aria-label="Select leg ${i + 1}" ${selected.has(i) ? "checked" : ""} onchange="selected[this.checked?'add':'delete'](${i});renderSelection()">
 ${button(`${i + 1}. ${title(l.start)} → ${title(l.end)}<br>${summary(l)}`, `focusIndex=${i};selected.add(${i});renderSelection()`, focusIndex === i && selected.has(i) ? "active" : "")}</article>`;
      })
      .join("") || "No matches.";
  const rows = legs.filter((_, i) => selected.has(i));
  $("#total").textContent = rows.length + " selected · " + metrics(rows);
  $("#preview").innerHTML = "";
  const current = legs[focusIndex];
  const detail = (pair, event, side) =>
    title(pair) + " · " + data.locations[pair[1] || pair[0]].coords.join(", ") +
    (event ? `<br>${side} Sight Event · ${esc(eventLabel(event))}` : "");
  $("#details").innerHTML = selected.has(focusIndex)
    ? [detail(current.start, current.startEvent, "Source"), detail(current.end, current.endEvent, "Destination"), summary(current)].join(
        "<br>",
      )
    : "Choose a row for details.";
  drawRoutes(legs.map((route,i)=>({route,i})).filter(({i})=>selected.has(i)),focusIndex);
}
function drawRoutes(routes,focus,onFocus,fit=true){
  if (!map) return;
  layers.clearLayers();
  const bounds = L.latLngBounds([]);
  const stops=new Map();
  for(const {route:l,i} of routes){
    const line=L.polyline(l.path,{
      color:i===focus?"#bc4317":l.mode==="flight"?"#7c3aed":"#076960",
      weight:i===focus?7:4,dashArray:l.mode==="flight"?"8 6":null
    }).addTo(layers);
    if(onFocus)line.on("click",()=>onFocus(i));
    bounds.extend(line.getBounds());
    [l.start,l.end].forEach((pair,n)=>{
      const point=l.points[n];
      bounds.extend(point);
      const key=point.join(",");
      if(!stops.has(key)) stops.set(key,{point,labels:new Set(),numbers:new Set()});
      const stop=stops.get(key);
      stop.labels.add(title(pair));
      stop.numbers.add(i+n+1);
    });
  }
  for(const {point,labels,numbers} of stops.values()){
    const marker=L.circleMarker(point,{radius:7,fillOpacity:1,color:"#103b38"})
      .bindPopup([...labels].join("<br>")+"<br>"+point.join(", ")).addTo(layers);
    if(onFocus)marker.bindTooltip([...numbers].join(", "),{permanent:true,direction:"top",className:"stopNumber"});
  }
  if(fit && bounds.isValid())map.fitBounds(bounds,{padding:[32,32],maxZoom:15});
}
async function png() {
  const indices = [...selected].sort((a, b) => a - b);
  const target = $("#preview");
  const result = await api("preview", { indices });
  if (
    target !== $("#preview") ||
    indices.length !== selected.size ||
    !indices.every((i) => selected.has(i))
  )
    return;
  $("#preview").innerHTML =
    `<img alt="Selected route diagram" src="data:image/png;base64,${result.png}">`;
}
async function caches(op, id) {
  if (op === "clear" && !confirm("Clear all route and image caches?")) return;
  const current = revision;
  const { entries } = await api("cache", { op, id, confirm: op === "clear" });
  if (current !== revision) return;
  const date = (t) => (t ? new Date(t * 1000).toLocaleString() : "never");
  main.innerHTML =
    "<h2>Caches</h2><p>Shared route and image entries</p>" +
    button("Clear all", "caches('clear')") +
    "<p></p>" +
    (entries
      .map(
        (e) => `<article>${e.kind} · ${e.id.slice(0, 10)} · ${e.status}
 <details><summary>Inspect</summary><small>${e.id}</small><p>Updated ${date(e.updated)} · Last hit ${date(e.hit)}</p></details>
 ${button("Refresh", `caches('refresh','${e.id}')`)} ${button("Remove", `caches('remove','${e.id}')`)}</article>`,
      )
      .join("") || "<section>Both caches are empty.</section>");
}
home();
