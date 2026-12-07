async (page) => {
  const assert = (condition, msg) => { if (!condition) throw new Error(msg); };
  const click = s => page.locator(s).first().click({ timeout: 4000 });
  const original = () => page.evaluate(() => localStorage.getItem("world-end-store-chapter-one-v6"));
  async function story() {
    for (let i = 0; i < 60 && await page.locator("#finale-dialog[open]").count(); i++) await click("#finale-continue");
  }
  async function scene(a) { await click(`[data-scene-action="${a}"]`); }
  await page.setViewportSize({width:390,height:844});
  await page.goto("http://127.0.0.1:8765/index.html?preview=1");
  await page.emulateMedia({reducedMotion:"reduce"});
  await click("#continue-game-button");
  await click("#open-closing");
  const earlyClosing = page.getByRole("button", {name:/仍然打烊/});
  if (await earlyClosing.isVisible()) await earlyClosing.click();
  await click("#keepsake-list button");
  assert(JSON.parse(await original()).nightClosed, "first night did not close");
  await click('[data-next-route="station"]');
  if (await page.locator("[data-chapter-skip]").count()) await click("[data-chapter-skip]");
  await story();
  assert(JSON.parse(await original()).nightIndex === 1, "transition did not reach night 2");
  await click("[data-night-two-trace]");
  const beforeWage = JSON.parse(await original());
  await page.getByRole("button",{name:"接待 0217",exact:true}).click();
  await click('[data-special-choice="pay-for-a-break"]');
  const wage = JSON.parse(await original());
  assert(wage.cash === beforeWage.cash - 24 && wage.flags.clerkPaidBreak &&
    wage.transactions.at(-1).amount === -24, "night-two expense was not booked");
  await click("#trade-continue");
  await story();
  const base = await original();
  assert(JSON.parse(base).flags.doorTraceRead, "trace not stored");
  await page.evaluate(() => document.querySelector("#open-settings-nav").click());
  await click("#open-chapter-replay");
  await page.getByRole("button",{name:/重玩第 1 夜/}).click();
  await story();
  const v7 = JSON.parse(base).firstNightExperience.rules === 7;
  await click(v7 ? '[data-scene-action="open-door"]' : "#counter-stage [data-v6-register]");
  for (const id of ["umbrella","coffee","bag"]) await click(`[data-first-scan="${id}"]`);
  if (v7) await click("[data-v7-tender]");
  await click('[data-first-change="30"]');
  await click("#inspect-first-receipt");
  if (v7) await click("[data-v7-take-receipt]");
  await page.getByRole("button", {name:"接待阿澄", exact:true}).first().click();
  if (v7) {
    await click("[data-v7-scan-umbrella]");
    await click('[data-v7-umbrella-deal="hold"]');
  } else {
    await click('[data-v6-umbrella="leave"]');
    await click('[data-trade-price="gift"]');
  }
  await click("#trade-continue");
  await story();
  await scene("go-shelf"); await scene("tidy"); await scene("sort-umbrella"); await scene("sort-lunchbox"); await scene("commit-tidy");
  await scene("back");
  if (v7) {
    await scene("go-door"); await scene("station"); await scene("record-station"); await scene("detail-close");
    assert(await page.locator(".ex-current strong").textContent() === "找同一处站台", "station-first path lost the recorder lead");
    assert(await page.locator(".ex-next-button").getAttribute("data-scene-action") === "back", "station-first guide did not lead back through the store");
    await scene("book");
    assert(await page.locator('[data-scene-action="compare-ahead"]').count() === 0, "the station alone offered an answer");
    await scene("detail-close"); await scene("back");
  }
  await scene("go-till"); await scene("go-cctv"); await scene("recorder");
  if (v7) {
    const replay = page.locator(".ex-replay-range");
    assert(await replay.isVisible(), "monitor has no seek control");
    assert(!await page.locator(".ex-rail").isVisible(), "the task strip obscures the camera inspection");
    await replay.press("Home");
    await scene("capture-frame");
    assert((await page.locator('.ex-record-stamp:visible').textContent()).includes('00:16:56'), "the saved frame had no timestamp on the monitor");
    await scene("book"); await scene("evidence-show-camera");
    const camera = page.locator('.ex-evidence-page [data-source="camera"]');
    assert(await camera.isVisible(), "mobile could not show the recorded camera frame");
    await scene("compare-ahead");
    assert(await page.locator('[data-scene-action="select-camera"]').count() === 0, "an empty camera frame unlocked the clue");
    await scene("evidence-show-station");
    await scene("compare-same");
    assert((await page.locator("#ex-evidence-feedback:focus").textContent()).includes("长椅前都空着"), "a true observation of two empty frames was rejected");
    assert(await page.locator('[data-scene-action="select-camera"]').count() === 0, "matching two empty pictures unlocked the clue");
    assert(await page.locator('[data-scene-action="evidence-replay"]:visible').count() === 1, "the station page had no direct way to replace the empty frame");
    await scene("evidence-replay");
    await replay.press("End");
    await scene("capture-frame");
    await scene("book");
    assert(await page.locator('.ex-evidence-page .ex-record-time').allTextContents().then(times =>
      times.includes("00:17:00") && times.includes("00:16:43")), "recorded timestamps do not match");
    await scene("evidence-show-station");
    assert(await page.locator('.ex-evidence-page [data-source="station"]').isVisible(), "mobile could not show the physical station");
    await scene("compare-late");
    assert(await page.locator('[data-scene-action="select-camera"]').count() === 0, "an incorrect comparison unlocked the clue");
    assert(await page.locator('#ex-evidence-feedback:focus').isVisible(), "comparison feedback did not stay by the decision");
    await scene("compare-ahead");
    await scene("evidence-show-camera");
    await scene("evidence-replay");
    await replay.press("Home");
    assert(await page.locator('[data-scene-action="capture-frame"]').isDisabled(), "a replay could replace verified proof");
    await scene("book");
    assert(await page.locator('.ex-evidence-page[data-evidence="camera"] .ex-record-time').textContent() === '00:17:00', "replaying erased the verified frame");
    await scene("select-camera"); await scene("select-receipt"); await scene("connect");
    assert(await page.locator('[data-scene-action="continue"]').count() === 0, "door opened from the CCTV room");
    await scene("back"); await scene("back"); await scene("go-door");
  } else {
    await scene("camera-compare"); await scene("book"); await scene("select-camera"); await scene("select-receipt"); await scene("connect");
    assert(await page.locator('[data-scene-action="continue"]').count() === 0, "door opened from the CCTV room");
    await scene("back"); await scene("back"); await scene("go-door");
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "mobile overflow");
  await scene("continue");
  await click('[data-visitor-choice="verify"]');
  if (v7) assert(await page.locator(".v7-bell-proof .ex-record-time").textContent() === "00:17:00", "verification did not show the recorded frame");
  await click("#continue-after-third-visitor");
  assert(await original() === base, "replay overwrote original");
  await click("#chapter-replay-active");
  await page.getByRole("button", {name:"另存为新旅途"}).click();
  const fork = await page.evaluate(() => {
    const key = "world-end-store-chapter-one-v6";
    const dir = JSON.parse(localStorage.getItem(key+"-journeys"));
    return JSON.parse(localStorage.getItem(key+"-fork-"+dir.active));
  });
  assert(fork.firstNightExperience.decision === "verify" && fork.nightIndex === 0, "fork did not preserve changed decision");
  if (v7) assert(fork.firstNightExperience.umbrellaDeal === "hold", "fork did not preserve the held umbrella");
  assert(await original() === base, "fork overwrote original");
  return {originalNight:2, forkNight:1, decision:fork.firstNightExperience.decision, originalUnchanged:true};
}
