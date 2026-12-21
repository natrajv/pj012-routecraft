// Run against a disposable server seeded by TripTests.setUp.
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const mobile = async () => {
      await p.setViewportSize({ width: 360, height: 740 });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        360,
      );
    };
    const desktop = () => p.setViewportSize({ width: 1280, height: 800 });
    await p.route("https://*.tile.openstreetmap.org/**", (r) => r.abort());
    await p.route("https://tile.openstreetmap.org/**", (r) => r.abort());
    if (process.env.LOCAL_LEAFLET)
      await p.route("https://unpkg.com/leaflet@1.9.4/dist/*", (r) =>
        r.fulfill({
          path: require.resolve(
            "leaflet/dist/" + r.request().url().split("/").pop(),
          ),
        }),
      );
    await p.goto("http://127.0.0.1:5088");
    const assert = require("node:assert/strict");
    await p.locator(".stat").first().waitFor();
    const checkLogo = async (variant) => {
      const logo = p.getByRole("img", { name: "RouteCraft" });
      assert.equal(await logo.count(), 1);
      assert.equal(
        await logo.getAttribute("src"),
        `/static/logo-routecraft-${variant}.png`,
      );
      await logo.evaluate((img) => img.decode());
      assert.ok(
        await logo.evaluate(
          (img) =>
            Math.abs(
              img.width - (img.height * img.naturalWidth) / img.naturalHeight,
            ) < 1,
        ),
      );
    };
    await desktop();
    const trail = async (...labels) => {
      const bar = p.getByRole("navigation", { name: "Breadcrumb" });
      assert.ok(await bar.isVisible());
      assert.deepEqual(await bar.locator("li").allTextContents(), labels);
      assert.equal(
        await bar.locator('[aria-current="page"]').innerText(),
        labels.at(-1),
      );
    };
    await trail("Dashboard");
    await checkLogo("long");
    const icon = await p.locator('link[rel="icon"]').getAttribute("href");
    assert.equal(icon, "/static/logo-routecraft-short.png");
    assert.equal(
      (await p.request.get(new URL(icon, p.url()).href)).status(),
      200,
    );
    await p.locator("#menu").click();
    await checkLogo("short");
    await p.locator("#menu").click();
    await mobile();
    await checkLogo("short");
    await desktop();
    await checkLogo("long");
    assert.deepEqual(await p.locator(".stat strong").allTextContents(), [
      "2",
      "2",
      "2",
    ]);
    await p.locator(".stat").nth(2).click();
    await p.locator("#records").getByText("Museum", { exact: true }).waitFor();
    const returnButton = p.locator("#returnToPlaces");
    assert.equal(await returnButton.count(), 0);
    await p.locator("#trip").selectOption("T000001");
    const click = (text) =>
      p.getByRole("button", { name: text, exact: true }).click();
    await p.locator("#total").waitFor();
    await p.reload();
    await p.locator(".stat").first().waitFor();
    assert.equal(await p.locator("#trip").inputValue(), "T000001");
    const cards = p.locator(".tripCard");
    assert.match(await cards.first().innerText(), /Active trip/);
    await cards.last().getByText("1 Sight").click();
    assert.match(await cards.last().innerText(), /Hotel/);
    assert.doesNotMatch(await cards.last().innerText(), /Museum/);
    assert.equal(await p.locator("#trip").inputValue(), "T000001");
    await cards.first().getByText("View").click();
    await p.locator("#total").waitFor();
    const width = async () =>
      p.locator("#map").evaluate((el) => el.clientWidth);
    const initial = await width();
    await click("☰ Menu");
    await p.waitForFunction(
      (w) =>
        document.querySelector("#map").clientWidth > w &&
        map.getSize().x === document.querySelector("#map").clientWidth,
      initial,
    );
    await click("☰ Menu");
    await mobile();
    await desktop();
    await p.getByLabel("Select leg 2").uncheck();
    assert.match(await p.locator("#total").innerText(), /2 selected .*26:17/);
    assert.equal(
      await p.locator('#map path.leaflet-interactive[fill="none"]').count(),
      2,
    );
    const filter = p.locator("#filterEvent");
    await filter.selectOption("SE005");
    assert.equal(await p.locator("#rows article").count(), 1);
    assert.equal(await p.locator(".eventBadge").innerText(), "Check-In");
    await p.locator("#scope").selectOption("selected");
    assert.equal(await p.locator("#scope option:checked").innerText(), "Selected (2)");
    const download = p.waitForEvent("download");
    await click("Export Excel");
    assert.match((await download).suggestedFilename(), /^RouteCraft-A-.*xlsx$/);
    await filter.selectOption("SE001");
    assert.equal(await p.locator(".eventBadge").innerText(), "Check-out");
    await p.locator("#mode").selectOption("car");
    await p.getByText("No matches.").waitFor();
    await p.locator("#scope").selectOption("filtered");
    assert.ok(await p.locator("#xlsx").isDisabled());
    await p.locator("#mode").selectOption("");
    await filter.selectOption("none");
    assert.equal(await p.locator("#rows article").count(), 1);
    assert.equal(await p.locator(".eventBadge").count(), 0);
    await filter.selectOption("");
    await p.evaluate(() => map.setView([0, 0], 5, {animate:false}));
    await click("Fit Routes");
    await p.waitForFunction(() => map.getBounds().contains(legs[0].points[0]));
    await click("Full Screen");
    await p.waitForFunction(() => map.getSize().x === document.querySelector("#map").clientWidth);
    await p.keyboard.press("Escape");
    await p.locator("#viewerExpand").filter({hasText: /^Full Screen$/}).waitFor();
    await click("Full Screen");
    await click("Exit Full Screen");
    assert.deepEqual(await p.evaluate(() => [[...selected], focusIndex]), [[0, 2], 0]);
    await p.locator("#search").fill("Museum");
    assert.equal(await p.locator("#rows article").count(), 2);
    await click("Select All");
    assert.match(await p.locator("#total").innerText(), /3 selected/);
    await p.evaluate(() => { window.savedLeaflet = window.L; window.L = undefined; });
    await click("Viewer");
    await p.getByText(/Map unavailable/).waitFor();
    assert.ok(await p.locator("#viewerFit").isDisabled());
    assert.ok(await p.locator("#viewerExpand").isDisabled());
    await p.evaluate(() => { window.L = window.savedLeaflet; delete window.savedLeaflet; });
    await click("Planner");
    await click("Insert before");
    assert.ok(await p.getByLabel("Source Place").isEnabled());
    await p.getByLabel("Source Place").selectOption("PL002");
    await p.getByLabel("Destination Place").selectOption("PL001");
    p.once("dialog", d => d.accept());
    await click("Apply");
    assert.equal(await p.locator("#legRows article").count(), 4);
    p.once("dialog", d => d.accept());
    await click("Discard changes");
    await p.locator("#legRows button").last().click();
    await click("Insert after");
    assert.equal(await p.getByLabel("Source Place").inputValue(), "PL001");
    await p.getByLabel("Destination Place").selectOption("PL002");
    p.once("dialog", d => d.accept());
    await click("Apply");
    assert.equal(await p.locator("#legRows article").count(), 4);
    p.once("dialog", d => d.accept());
    await click("Discard changes");
    await p.locator("#legRows button").nth(1).click();
    await click("Insert after");
    assert.equal(await p.locator("[name=startSight]").inputValue(), "ST0001");
    await p.getByLabel("Destination Place").selectOption("PL002");
    const preview = p.waitForEvent("dialog");
    p.once("dialog", d => d.dismiss());
    await click("Apply");
    assert.match((await preview).message(), /remove Check-out/);
    assert.equal(await p.locator("#legRows article").count(), 3);
    p.once("dialog", d => d.accept());
    await click("Apply");
    assert.equal(await p.locator("#legRows article").count(), 4);
    p.once("dialog", d => d.accept());
    await click("Discard changes");
    assert.equal(await p.locator("#legRows article").count(), 3);
    await p.locator("#legRows button").last().click();
    await click("Insert before");
    await p.getByLabel("Destination Place").selectOption("PL001");
    await p.locator("[name=endSight]").selectOption("ST0001");
    await p.locator("[name=startEvent]").selectOption("SE001");
    await p.locator("[name=endEvent]").selectOption("SE005");
    p.once("dialog", d => d.accept());
    await click("Apply");
    await click("Calculate and save");
    await p.getByText("Itinerary saved.").waitFor();
    await click("Viewer");
    await p.locator("#total").waitFor();
    for (const size of [mobile, desktop]) {
      await size();
      assert.deepEqual(await p.locator("#rows article").evaluateAll(rows =>
        rows.map(r => r.querySelectorAll(".eventBadge").length)), [0,1,2,1]);
    }
    await p.locator("#trip").selectOption("T000002");
    await p.getByText(/No saved legs/).waitFor();
    await click("Dashboard");
    await cards.last().getByText("Plan").click();
    await click("+ Add leg");
    await p.getByLabel("Source Place").selectOption("PL001");
    await click("☰ Menu");
    assert.equal(await p.locator("#navigation").isVisible(), false);
    await trail("Dashboard", "Planner", "B", "Add leg 1");
    p.once("dialog", (d) => d.dismiss());
    await click("Go to Dashboard");
    await trail("Dashboard", "Planner", "B", "Add leg 1");
    await click("☰ Menu");
    p.once("dialog", (d) => d.dismiss());
    await click("Dashboard");
    assert.equal(await p.locator("#navigation .active").innerText(), "Planner");
    p.once("dialog", (d) => d.dismiss());
    await p.locator("#trip").selectOption("T000001");
    assert.equal(await p.locator("#trip").inputValue(), "T000002");

    await p.getByLabel("Destination Place").selectOption("PL002");
    await p.getByLabel(/Mode/).selectOption("flight");

    await p.getByLabel(/Estimated flight/).fill("26:15");
    await click("Apply & Add Next");
    assert.ok(await p.getByLabel("Source Place").isDisabled());
    const readPlan = async () =>
      (
        await p.request.post("http://127.0.0.1:5088/api/view", {
          data: { trip: "T000002" },
        })
      ).json();
    assert.deepEqual((await readPlan()).legs, []);
    assert.equal(await p.getByLabel("Source Place").inputValue(), "PL002");
    await p.getByLabel("Destination Place").selectOption("PL001");
    await click("Apply");
    p.once("dialog", (d) => d.accept());
    await click("Move up");
    p.once("dialog", (d) => d.accept());
    await click("Move down");
    await click("Edit");
    await click("Cancel");
    p.once("dialog", (d) => d.accept());
    await click("Delete");
    await p.locator("#legSearch").fill("flight");
    assert.equal(await p.locator("#legRows article").count(), 1);
    const lines = p.locator('#map path.leaflet-interactive[fill="none"]');
    await p.route(
      "**/api/route-preview",
      (r) => r.fulfill({ status: 400, json: { error: "Route unavailable" } }),
      { times: 1 },
    );
    await click("View Map");
    await click("Retry routes");
    await p.locator("#mapTotal").filter({ hasText: "26:15" }).waitFor();
    assert.deepEqual((await readPlan()).legs, []);
    assert.equal(await lines.count(), 1);
    await click("Fit Routes");
    const plannerWidth = await width();
    await click("☰ Menu");
    await p.waitForFunction(
      (w) =>
        map.getSize().x > w &&
        map.getSize().x === document.querySelector("#map").clientWidth,
      plannerWidth,
    );
    await click("☰ Menu");
    await click("Full Screen");
    await p.waitForFunction((w) => map.getSize().x > w, plannerWidth);
    await click("Exit Full Screen");
    await click("Clear");
    assert.equal(await lines.count(), 0);
    await click("Select All");
    await click("Back to Details");
    assert.equal(await p.locator("#legSearch").inputValue(), "flight");
    await p.locator("#legSearch").fill("");
    await mobile();
    await click("Back to legs");
    await p.locator("#legRows button").first().click();
    await desktop();
    await p.route(
      "**/api/save",
      (r) =>
        r.fulfill({ status: 400, json: { error: "Leg 1 • Test failure" } }),
      { times: 1 },
    );
    await click("Calculate and save");
    await p.getByText(/Test failure/).waitFor();
    assert.equal(await p.locator("#legRows article").count(), 1);
    await click("Calculate and save");
    await p.getByText("Itinerary saved.").waitFor();
    await trail("Dashboard", "Planner", "B", "Leg 1");
    await click("Edit");
    await p.getByLabel(/Estimated flight/).fill("01:30");
    await click("Apply");
    let release;
    const suspended = new Promise((resolve) => (release = resolve));
    await p.route(
      "**/api/route-preview",
      async (r) => {
        const response = await r.fetch();
        await suspended;
        await r.fulfill({ response });
      },
      { times: 1 },
    );
    const requested = p.waitForRequest("**/api/route-preview");
    await click("View Map");
    await requested;
    await click("Back to Details");
    await click("Edit");
    await p.getByLabel(/Estimated flight/).fill("02:00");
    await click("Apply");
    await click("View Map");
    await p.locator("#mapTotal").filter({ hasText: "02:00" }).waitFor();
    const delayed = p.waitForResponse("**/api/route-preview");
    release();
    await delayed;
    await click("Back to Details");
    await p.locator("#legDetail").getByText("02:00").waitFor();
    p.once("dialog", (d) => d.accept());
    await click("Discard changes");
    await p.locator("#legDetail").getByText("26:15").waitFor();
    const confirmLeg = async (action, accept = true) => {
      p.once("dialog", (d) => (accept ? d.accept() : d.dismiss()));
      await click(action);
    };
    await confirmLeg("Delete", false);
    assert.equal(await p.locator("#legRows article").count(), 1);
    await confirmLeg("Delete");
    assert.equal((await readPlan()).legs.length, 1);
    await confirmLeg("Discard changes");
    await click("+ Add leg");
    await p.getByLabel("Destination Place").selectOption("PL001");
    await p
      .getByRole("combobox", { name: "Destination Sight", exact: true })
      .selectOption("ST0002");
    const sourceEvent = p.getByLabel("Source Sight Event");
    const destEvent = p.getByLabel("Destination Sight Event");
    await destEvent.selectOption("SE005");
    await click("Apply & Add Next");
    assert.equal(await sourceEvent.inputValue(), "");
    await sourceEvent.selectOption("SE001");
    assert.ok(await destEvent.isDisabled());
    await p.getByLabel("Destination Place").selectOption("PL001");
    await click("Apply");
    await p.getByText("Check-out", { exact: true }).waitFor();
    const focusLeg = (i) =>
      p
        .locator("#legRows button")
        .nth(i - 1)
        .click();
    await p.getByLabel("Select leg 2").uncheck();
    await click("View Map");
    await p.locator("#mapTotal").filter({ hasText: "26:17" }).waitFor();
    assert.equal(await lines.count(), 2);
    assert.equal((await readPlan()).legs.length, 1);
    await focusLeg(1);
    assert.match(await p.locator("#mapFocus").innerText(), /Leg 1/);
    await lines.last().dispatchEvent("click");
    assert.match(await p.locator("#mapFocus").innerText(), /Leg 3/);
    await focusLeg(1);
    assert.ok((await p.locator("#map .stopNumber").count()) >= 2);
    await p
      .locator('#map path.leaflet-interactive:not([fill="none"])')
      .first()
      .dispatchEvent("click");
    await p.locator(".leaflet-popup-content").waitFor();
    await mobile();
    await click("Change leg selection");
    await p.getByLabel("Select leg 2").check();
    await click("Return to Map");
    await p.locator("#mapTotal").filter({ hasText: "26:19" }).waitFor();
    await click("Back to Details");
    await trail("Dashboard", "Planner", "B", "Leg 1");
    await desktop();
    await focusLeg(2);
    await click("Edit");
    await p.getByLabel("Destination Place").selectOption("PL001");
    await confirmLeg("Apply", false);
    assert.match(await p.locator("#legRows").innerText(), /Hotel/);
    await confirmLeg("Cancel");
    await confirmLeg("Delete");
    assert.match(
      await p.locator("#legRows button").last().innerText(),
      /Two → One/,
    );
    await click("Calculate and save");
    await p.getByText("Itinerary saved.").waitFor();
    const connected = (await readPlan()).legs;
    assert.deepEqual(connected[1].start, connected[0].end);
    assert.ok(!connected[1].startEvent);
    await focusLeg(1);
    await click("Edit");
    await p.getByLabel("Destination Place").selectOption("PL001");
    await p
      .getByRole("combobox", { name: "Destination Sight", exact: true })
      .selectOption("ST0002");
    await confirmLeg("Apply");
    assert.match(
      await p.locator("#legRows button").last().innerText(),
      /Hotel → One/,
    );
    await confirmLeg("Delete");
    assert.equal(await p.locator("#legRows article").count(), 1);
    await confirmLeg("Discard changes");
    await focusLeg(2);
    await confirmLeg("Delete");
    await click("Calculate and save");
    await p.getByText("Itinerary saved.").waitFor();
    await click("Viewer");
    await p.locator("#total").waitFor();
    console.log(
      await p.locator("#total").innerText(),
      await p.locator("#map").innerText(),
    );
    await trail("Dashboard", "Viewer");
    await click("Preview selected PNG");
    await p.locator("#preview img").waitFor();
    await click("Deselect All");
    assert.ok(await p.locator("#viewerFit").isDisabled());
    console.log(await p.locator("#total").innerText());
    await click("Select All");
    const detail = p.locator("#masterDetail");
    const records = p.locator("#records");
    const select = (name) => records.getByText(name, { exact: true }).click();
    const selected = async (name) => {
      await detail.getByRole("heading", { name, exact: true }).waitFor();
      assert.equal(
        await records.locator("[aria-current] b").textContent(),
        name,
      );
    };
    await click("Planner");
    await click("Edit");
    await p.locator("[name=startSight]").selectOption("ST0002");
    await sourceEvent.selectOption("SE001");
    await click("Apply");
    await click("Calculate and save");
    await p.getByText("Itinerary saved.").waitFor();
    await click("Viewer");
    await p.locator("#details").filter({ hasText: "Check-out" }).waitFor();
    await click("Catalogue");
    await click("Sight Events");
    await click("Add Sight Event");
    await p.locator("#masterForm [name=name]").fill("Lunch");
    await click("Save");
    await selected("Lunch");
    await click("Edit");
    await p.locator("#masterForm [name=name]").fill("Meal");
    await click("Save");
    await selected("Meal");
    await confirmLeg("Delete");
    await records.getByText("Check-out", { exact: true }).waitFor();
    await p.locator("#find").fill("Check-out");
    await select("Check-out");
    await click("Edit");
    await p.locator("#masterForm [name=active]").selectOption("no");
    await click("Save");
    await detail.getByText("Inactive").waitFor();
    await click("Viewer");
    await filter.selectOption("SE001");
    assert.equal(await p.locator(".eventBadge").innerText(), "Check-out (inactive)");
    await click("Planner");
    await p.getByText("Check-out (inactive)", { exact: true }).waitFor();
    await click("Edit");
    assert.equal(await sourceEvent.inputValue(), "SE001");
    await p.locator("[name=startSight]").selectOption("");
    assert.equal(await sourceEvent.inputValue(), "");
    await click("Apply");
    await click("Calculate and save");
    await p.getByText("Itinerary saved.").waitFor();
    await click("Catalogue");
    await click("Sight Types");
    await select("Hotel");
    await detail.getByText("Associated Sights (1)").waitFor();
    await click("View Sights");
    await selected("Hotel");
    assert.equal(await p.locator("#typeFilter").inputValue(), "STY002");
    await p.locator("#parent").selectOption("PL001");
    await p.locator("#find").fill("Hot");
    await click("Edit");
    await p.getByLabel("Map link").fill("https://example.org/map");
    await p.locator("[name=roomCost]").fill("1500");
    await p.locator("[name=foodCost]").fill("0");
    await p.getByLabel("Mobile").fill("+91 1234567890");
    await p.getByLabel("Email").fill("stay@example.org");
    await p.getByLabel("Google Maps rating").fill("4.5");
    await p.getByLabel("Review count").fill("0");
    await p.getByLabel("Notes").fill("Line one\nLine two");
    await click("Save");
    await selected("Hotel");
    assert.match(await records.innerText(), /★ 4.5/);
    assert.equal(await p.locator("#typeFilter").inputValue(), "STY002");
    assert.equal(
      await detail.getByText("Open map ↗").getAttribute("href"),
      "https://example.org/map",
    );
    assert.equal(await detail.locator('a[href^="tel:"]').count(), 1);
    assert.equal(await detail.locator('a[href^="mailto:"]').count(), 1);
    await click("Edit");
    const type = p.locator("select[name=sightType]");
    p.once("dialog", (d) => d.dismiss());
    await type.selectOption("STY004");
    assert.equal(await type.inputValue(), "STY002");
    p.once("dialog", (d) => d.accept());
    await type.selectOption("STY004");
    assert.equal(await p.locator("[name=roomCost]").isVisible(), false);
    await p.locator("[name=elevationM]").fill("2637.25");
    await p.locator("[name=entryCharge]").fill("0");
    await click("Save");
    await detail.getByText("2637.25").waitFor();
    await p.getByText("Filters adjusted to show the saved record.").waitFor();
    await click("Edit");
    p.once("dialog", (d) => d.accept());
    await type.selectOption("STY007");
    assert.equal(await p.locator("[name=elevationM]").isVisible(), false);
    assert.equal(await p.locator("[name=entryCharge]").inputValue(), "0");
    p.once("dialog", (d) => d.accept());
    await type.selectOption("STY002");
    assert.equal(await p.locator("[name=roomCost]").inputValue(), "1500");
    await click("Save");
    await selected("Hotel");
    assert.equal(await p.locator("#typeFilter").inputValue(), "");
    assert.equal(await p.locator("#find").inputValue(), "Hot");
    await p.locator("#parent").selectOption("PL002");
    await records.getByText("Clear filters").waitFor();
    await click("Back to Sight Types");
    await selected("Hotel");
    await mobile();
    await click("Back to Sight Types");
    await click("Add Sight Type");
    await p.getByLabel("Name", { exact: true }).fill("Resort");
    await p.getByLabel("Attribute Group").selectOption("Accommodation");
    await click("Save");
    await selected("Resort");
    await click("Edit");
    await p.locator("select[name=active]").selectOption("no");
    await click("Save");
    await detail.getByText("Inactive", { exact: true }).waitFor();
    p.once("dialog", (d) => d.accept());
    await click("Delete");
    await desktop();
    await p.getByText("10 of 10 records").waitFor();
    await click("Sights");
    await selected("Museum");
    assert.equal(await returnButton.count(), 0);
    await click("Places");
    await selected("One");
    await select("Two");
    await selected("Two");
    await select("One");
    await click("View Sights");
    await p.locator("#parent").waitFor();
    assert.equal(await p.locator("#parent").inputValue(), "PL001");
    await p.locator("#find").fill("Muse");
    assert.equal(await records.locator("button").count(), 1);
    await trail("Dashboard", "Catalogue", "Places", "One – Sights", "Museum");
    await click("Edit");
    await trail(
      "Dashboard",
      "Catalogue",
      "Places",
      "One – Sights",
      "Edit Sight",
    );
    const sightName = p.getByLabel("Name", { exact: true });
    await sightName.fill("Draft sight");
    p.once("dialog", (d) => d.dismiss());
    await click("Back to Places");
    assert.equal(await sightName.inputValue(), "Draft sight");
    await sightName.fill("Museum");
    await mobile();
    await p.getByRole("button", { name: "Go to One – Sights" }).press("Enter");
    assert.equal(await p.locator("#find").inputValue(), "Muse");
    assert.equal(await p.locator("#parent").inputValue(), "PL001");
    await select("Museum");
    assert.equal(await records.isVisible(), false);
    await click("Back to Sights");
    assert.equal(await p.locator("#find").inputValue(), "Muse");
    await desktop();
    for (const action of ["Cancel", "Save"]) {
      await click("Edit");
      await click(action);
      await selected("Museum");
      assert.equal(await p.locator("#find").inputValue(), "Muse");
      assert.equal(await p.locator("#parent").inputValue(), "PL001");
    }
    await p.locator("#parent").selectOption("");
    await trail("Dashboard", "Catalogue", "Sights", "Museum");
    await click("Back to Places");
    await selected("One");
    await click("View Sights");
    await selected("Museum");
    await p.locator("#find").fill("absent");
    await click("Clear filters");
    await click("Go to Catalogue");
    await selected("One");
    await trail("Dashboard", "Catalogue", "Places", "One");
    await click("Edit");
    const field = p.getByLabel("Name", { exact: true });
    await field.fill("Draft");
    await p.getByLabel("Latitude").fill("91");
    await click("Save");
    await detail.locator(".warning:not(:empty)").waitFor();
    assert.equal(await field.inputValue(), "Draft");
    for (const leave of [
      () => select("Two"),
      () => click("Go to Dashboard"),
      () => click("Trips"),
    ]) {
      p.once("dialog", (d) => d.dismiss());
      await leave();
      assert.equal(await field.inputValue(), "Draft");
    }
    p.once("dialog", (d) => d.accept());
    await click("Cancel");
    await selected("One");
    p.once("dialog", (d) => d.accept());
    await click("Delete");
    await detail.getByText(/Remove this destination/).waitFor();
    await selected("One");
    for (const [kind, name] of [
      ["Place", "Hill"],
      ["Sight", "Tower"],
    ]) {
      await click("Add " + kind);
      if (kind === "Sight")
        await p.locator("[name=sightType]").selectOption("STY010");
      assert.equal(
        await p.locator("#breadcrumbs span").innerText(),
        "Add " + kind,
      );
      await field.fill(name);
      await p.getByLabel("Latitude").fill("0");
      await p.getByLabel("Longitude").fill("12.1");
      await click("Save");
      await selected(name);
      await click("Edit");
      assert.equal(await p.getByLabel("Latitude").inputValue(), "0.0000");
      await p.getByLabel("Longitude").fill("12.2");
      await click("Save");
      await detail.getByText(/12\.2/).waitFor();
      if (kind === "Place") {
        await click("View Sights");
        await returnButton.waitFor();
      }
    }
    await click("Back to Places");
    await selected("Hill");
    await detail.getByText("Associated Sights (1)").waitFor();
    await detail.getByRole("listitem").filter({ hasText: "Tower" }).waitFor();
    await click("View Sights");
    for (const name of ["Tower", "Hill"]) {
      await select(name);
      p.once("dialog", (d) => d.accept());
      await click("Delete");
      await records.getByText(name).waitFor({ state: "detached" });
      if (name === "Tower") {
        await click("Back to Places");
        await selected("Hill");
        await detail.getByText("Associated Sights (0)").waitFor();
      }
    }
    await click("Travel Modes");
    await select("Car");
    await trail("Dashboard", "Catalogue", "Travel Modes", "Car");
    assert.equal(await p.locator("#deleteMaster, #addMaster").count(), 0);
    await click("Edit");
    await field.fill("Drive");
    await p.route(
      "**/api/catalog",
      (r) =>
        r.fulfill({
          status: 503,
          json: { error: "Unavailable" },
        }),
      { times: 1 },
    );
    await click("Save");
    await click("Retry refresh");
    await selected("Drive");
    await click("Trips");
    await selected("A");
    await trail("Dashboard", "Catalogue", "Trips", "A");
    const active = await p.locator("#trip").inputValue();
    await click("Edit");
    await p.getByRole("checkbox", { name: /Hotel/ }).check();
    await click("Save");
    await selected("A");
    await click("Sights");
    await select("Hotel");
    const booking = p.locator("#bookingTrip");
    await booking.selectOption("T000001");
    await click("Edit");
    const override = p.locator("[name=roomOverride]");
    await override.fill("0");
    await p.getByLabel("Check-in").fill("2027-05-15T14:00");
    await p.getByLabel("Check-out").fill("2027-05-14T11:00");
    await click("Save");
    await detail.getByText(/Check-out must be later/).waitFor();
    p.once("dialog", (d) => d.dismiss());
    await booking.selectOption("T000002");
    assert.equal(await booking.inputValue(), "T000001");
    assert.equal(await override.inputValue(), "0");
    await p.getByLabel("Check-out").fill("2027-05-17T11:00");
    await click("Save");
    await selected("Hotel");
    await detail.getByText("0 (override)", { exact: true }).waitFor();
    await booking.selectOption("T000002");
    await detail.getByText("1500 (default)").waitFor();
    await click("Edit");
    await override.fill("2200");
    await mobile();
    await click("Save");
    await selected("Hotel");
    await detail.getByText("2200 (override)").waitFor();
    await booking.selectOption("T000001");
    await detail.getByText("2027-05-15 14:00").waitFor();
    assert.equal(await p.locator("#trip").inputValue(), active);
    await desktop();
    await click("Add Sight");
    await type.selectOption("STY001");
    await detail.getByText(/Assign this Sight to a Trip/).waitFor();
    await field.fill("Guest house");
    await p.getByLabel("Latitude").fill("10");
    await p.getByLabel("Longitude").fill("20");
    await click("Save");
    await selected("Guest house");
    await detail.getByText(/Assign this Sight to a Trip/).waitFor();
    p.once("dialog", (d) => d.accept());
    await click("Delete");
    await records.getByText("Guest house").waitFor({ state: "detached" });
    await click("Trips");
    await select("B");
    assert.equal(await p.locator("#trip").inputValue(), active);
    await click("Add Trip");
    await field.fill("New trip");
    const sight = p.getByRole("checkbox", { name: /Museum/ });
    const place = p.getByRole("checkbox", { name: /One/ });
    await sight.check();
    assert.ok(await place.isChecked());
    await p.getByLabel("Search destinations").fill("One");
    p.once("dialog", (d) => d.dismiss());
    await place.click();
    assert.ok(await sight.isChecked());
    p.once("dialog", (d) => d.accept());
    await place.click();
    assert.equal(await sight.isChecked(), false);
    await place.check();
    await p
      .locator("#assignments")
      .getByText(/1 Place · 0 Sights/)
      .waitFor();
    await click("Save");
    await selected("New trip");
    await click("Dashboard");
    await p.locator("main").getByText("New trip", { exact: true }).waitFor();
    assert.equal(await p.locator(".stat strong").first().innerText(), "3");
    await p.locator(".stat").first().click();
    await select("New trip");
    await click("Edit");
    await field.fill("Renamed");
    await click("Save");
    await selected("Renamed");
    p.once("dialog", (d) => d.accept());
    await click("Delete");
    await p.getByText("2 of 2 records").waitFor();
    await mobile();
    await click("Caches");
    await trail("Dashboard", "Caches");
    await p.getByText("Inspect", { exact: true }).first().click();
    await mobile();
    const refreshed = p.waitForResponse((r) => r.url().endsWith("/api/cache"));
    await p.getByText("Refresh", { exact: true }).first().click();
    assert.ok((await refreshed).ok());
    p.once("dialog", (d) => d.accept());
    await click("Clear all");
    await p.getByText("Both caches are empty.").waitFor();
    await click("Dashboard");
    await p.locator(".stat").first().waitFor();
    await mobile();
    await p.route("**/api/catalog", (r) =>
      r.fulfill({ json: { locations: {}, trips: {}, modes: {} } }),
    );
    await click("Dashboard");
    await p.getByText(/No trips yet/).waitFor();
    assert.deepEqual(await p.locator(".stat strong").allTextContents(), [
      "0",
      "0",
      "0",
    ]);
    await click("Catalogue");
    await records.getByText("No records yet.").waitFor();
    const locations = {};
    for (let i = 0; i < 60; i++) {
      locations["PL" + i] = {
        name: "Place " + i,
        parent: "",
        coords: ["1", "2"],
      };
      locations["ST" + i] = {
        name: "Sight " + i,
        parent: "PL35",
        coords: ["1", "2"],
      };
    }
    await p.route("**/api/catalog", (r) =>
      r.fulfill({ json: { locations, trips: {}, modes: {} } }),
    );
    await desktop();
    await click("Places");
    await p.locator("#find").fill("Place");
    await select("Place 35");
    const offset = await records.evaluate((el) => el.scrollTop);
    assert.ok(offset > 0);
    assert.ok(await detail.evaluate((el) => el.scrollHeight > el.clientHeight));
    await click("Edit");
    await click("Cancel");
    assert.equal(await records.evaluate((el) => el.scrollTop), offset);
    await click("View Sights");
    await p.locator("#parent").selectOption("PL0");
    await click("Back to Places");
    await selected("Place 35");
    assert.equal(await p.locator("#find").inputValue(), "Place");
    assert.equal(await records.evaluate((el) => el.scrollTop), offset);
    await mobile();
    await click("Back to Places");
    await records
      .getByText("Place 40", { exact: true })
      .scrollIntoViewIfNeeded();
    const position = await p.evaluate(() => scrollY);
    await select("Place 40");
    await click("View Sights");
    await returnButton.waitFor();
    await mobile();
    await click("Back to Places");
    await selected("Place 40");
    await click("Back to Places");
    assert.ok(position > 0);
    assert.equal(await p.evaluate(() => scrollY), position);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
