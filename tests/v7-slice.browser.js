async (sourcePage) => {
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const appUrl = new URL("index.html", /^(file:|https?:)/.test(sourcePage.url())
    ? sourcePage.url() : "http://127.0.0.1:8765/");
  const browser = sourcePage.context().browser();
  const saveKey = "world-end-store-chapter-one-v6";

  async function play(choice, viewport, touch) {
    const context = await browser.newContext({
      viewport,
      isMobile: touch,
      hasTouch: touch,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const activate = target => touch ? target.tap() : target.click();
    const click = selector => activate(page.locator(selector).first());
    const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
    const economy = state => JSON.stringify([state.cash, state.stock, state.time, state.transactions]);
    const witness = () => page.getByRole("button", { name: "接待阿澄", exact: true }).first();
    const door = page.locator('[data-scene-action="open-door"]');
    const guidance = page.locator('.ex-shell[data-phase="opening"]');
    const receipt = page.locator("#inspect-first-receipt");
    const collect = page.locator("[data-v7-take-receipt]");
    const tender = page.locator("[data-v7-tender]");
    const scan = id => page.locator('[data-first-scan="' + id + '"]');
    const change = amount => page.locator('[data-first-change="' + amount + '"]');

    async function noOverflow(step) {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        step + " overflows the " + viewport.width + "px viewport");
    }

    async function noNarrator() {
      const labels = await page.getByText("旁白", { exact: true }).all();
      for (const label of labels) assert(!await label.isVisible(), "a narrator label is visible");
    }

    async function reloadAndContinue() {
      await page.reload();
      if (await page.locator("#opening-skip").isVisible()) await click("#opening-skip");
      await click("#continue-game-button");
    }

    async function setGuide(mode) {
      await click("#v7-open-settings");
      await page.locator("#setting-guide-mode").selectOption(mode);
      await activate(page.locator('[data-close="settings-dialog"]').last());
      assert(await guidance.getAttribute("data-guide-mode") === mode, "guide mode did not update: " + mode);
    }

    try {
      if (choice === "ask") await page.clock.install();
      await page.goto(appUrl.href);
      await click("#opening-skip");
      await click("#new-game-button");
      await door.waitFor();
      const initial = await save();
      assert(initial.firstNightExperience.rules === 7 && initial.firstNightExperience.phase === "opening",
        "new games did not start in the V7 scene");
      assert(initial.time === 6, "opening did not start with six action slots");
      assert(!await page.locator("#intro-dialog").isVisible() && !await page.locator("#finale-dialog").isVisible(),
        "opening displayed mandatory instructions or a blocking dialogue");
      assert(await page.getByText("老板，又营业了？", { exact: false }).first().isVisible(), "first guest did not speak");
      assert(await guidance.getAttribute("data-guide-mode") === "natural", "default guidance is incorrect");
      await noNarrator();
      await noOverflow("opening");

      if (choice === "ask") {
        const hint = guidance.locator(".ex-hint");
        assert(!await hint.isVisible(), "natural guidance was visible before waiting");
        await page.clock.fastForward(31000);
        assert(await hint.textContent() === "门外有人在等。", "early natural hint is missing");
        await page.clock.fastForward(30000);
        assert(await hint.textContent() === "玻璃门还关着。" && await door.evaluate(node => node.classList.contains("is-hinted")),
          "second natural hint did not mark the door");
        await page.clock.fastForward(30000);
        assert(await hint.textContent() === "点玻璃门的把手，请客人进来。", "last natural hint did not explain how to open the door");
        await setGuide("detailed");
        assert(await guidance.getByText("点玻璃门的把手，请客人进来。").isVisible(), "detailed hint is missing");
        await setGuide("off");
        assert(!await guidance.locator(".ex-hint").isVisible(), "disabled guidance still shows a hint");
        await reloadAndContinue();
        await door.waitFor();
        assert(await guidance.getAttribute("data-guide-mode") === "off", "guide setting was lost after refresh");
        assert(economy(await save()) === economy(initial), "guidance changed the game economy");
        await setGuide("natural");
        await door.press("Enter");
      } else {
        await activate(door);
      }
      await scan("umbrella").waitFor();
      assert(!(await change(30).isVisible()), "change is available before scanning items");
      const scanOrder = choice === "boundary" ? ["bag", "coffee", "umbrella"] : ["umbrella", "coffee", "bag"];
      await activate(scan(scanOrder[0]));
      assert(await page.locator("[data-v7-tray-item]").count() === 1, "the scanned prop did not move to the tray");
      assert((await page.locator(".pos-display").innerText()).includes(choice === "boundary" ? "¥4" : "¥10"),
        "the display did not register the first item");
      if (choice === "ask") {
        await reloadAndContinue();
        assert(await page.locator("[data-v7-tray-item]").count() === 1, "the scanned prop was lost after refresh");
      }
      for (const id of scanOrder.slice(1)) await activate(scan(id));
      const trayOrder = await page.locator("[data-v7-tray-item]").evaluateAll(items => items.map(item => item.dataset.v7TrayItem));
      assert(trayOrder.join() === scanOrder.join(), "the tray did not keep the order in which goods were scanned");
      assert((await page.locator(".pos-display").innerText()).includes("¥20"), "the display did not total the items");
      assert(!(await receipt.isVisible()) && !(await change(30).isVisible()), "receipt or change appeared before payment");
      await activate(tender);
      await change(30).waitFor();
      assert(economy(await save()) === economy(initial), "receiving tender settled the transaction prematurely");

      if (choice === "ask") {
        await reloadAndContinue();
        await change(30).waitFor();
        await activate(change(20));
        assert((await save()).firstNightExperience.changeErrors === 1, "wrong change was not registered");
        assert(!await receipt.isVisible(), "wrong change issued a receipt");
        await activate(change(40));
        assert((await save()).firstNightExperience.changeErrors === 2, "second wrong change was not registered");
        assert(economy(await save()) === economy(initial), "wrong change altered balance, action slots, stock or transactions");
        assert(await page.getByText(/实收 ¥50\s*[−-]\s*应收 ¥20/).first().isVisible(), "second error did not show the arithmetic hint");
      }
      await noOverflow("change selection");
      if (touch) {
        await activate(change(30));
      } else {
        await change(30).dblclick();
      }
      await receipt.waitFor();
      const paid = await save();
      assert(paid.time === initial.time && paid.cash === initial.cash + 20 && paid.transactions.length === 1,
        "first sale settled twice or consumed an action slot");
      assert(paid.stock.umbrella === initial.stock.umbrella - 1 && paid.stock.coffee === initial.stock.coffee - 1,
        "first sale deducted the wrong stock");
      assert(!paid.flags.futureReceiptFound && !await witness().isVisible(), "future receipt or second guest unlocked before investigation");

      if (choice === "ask") {
        await reloadAndContinue();
        await receipt.waitFor();
        assert(economy(await save()) === economy(paid), "refresh rebooked the first sale");
      }
      await activate(receipt);
      await collect.waitFor();
      const inspected = await save();
      assert(inspected.firstNightExperience.receiptRead && !inspected.flags.futureReceiptFound, "viewing the receipt filed it too early");
      const documentText = await page.locator("#customer-scene").innerText();
      for (const fragment of ["¥20", "¥50", "¥30", "00:17", "第三次门铃"]) {
        assert(documentText.includes(fragment), "first receipt is missing " + fragment);
      }
      assert(/明天|明日/.test(documentText), "first receipt does not show tomorrow's date");
      assert(!documentText.includes("日期不对"), "receipt narration gave away the anomaly");
      await noNarrator();
      await noOverflow("receipt");
      if (choice === "ask") {
        await reloadAndContinue();
        await collect.waitFor();
      }
      await activate(collect);
      const filed = await save();
      assert(filed.flags.futureReceiptFound && filed.firstNightExperience.clues.includes("receipt"),
        "filing the receipt did not unlock the clue");
      assert(economy(filed) === economy(paid), "inspecting the receipt cost resources");
      await activate(witness());
      assert(!await page.locator("[data-v7-umbrella]").first().isVisible(), "阿澄 reacted to an umbrella before buying it");
      await click('[data-trade-price="normal"]');
      const umbrellaOption = page.locator('[data-v7-umbrella="' + choice + '"]');
      await umbrellaOption.waitFor();
      if (choice === "leave") {
        await click('[data-close="trade-dialog"]');
        await activate(page.getByRole("button", { name: "听阿澄说完", exact: true }));
        await umbrellaOption.waitFor();
      }
      assert(await page.locator("[data-v7-umbrella]").count() === 3, "the post-sale conversation does not have three choices");
      const beforeReply = await save();
      await activate(umbrellaOption);
      const reply = page.locator('.v7-umbrella-reply[data-reply="' + choice + '"]');
      const reaction = await reply.innerText();
      const outcome = page.locator(`.v7-door-outcome [data-placement="${choice}"]`);
      assert(await outcome.isVisible(), "the chosen umbrella placement did not appear in the doorway");
      if (choice === "ask") assert(await outcome.locator(".ex-left-umbrella-tape").isVisible(), "the dialogue cut did not show the taped handle");
      const afterReply = await save();
      assert(afterReply.firstNightExperience.umbrellaInteraction === choice, "阿澄's response did not persist");
      assert(afterReply.memories.length === beforeReply.memories.length + 1, "the umbrella response was missing from the memory book");
      assert(afterReply.firstNightExperience.clues.includes("umbrella") === (choice === "ask"),
        "the umbrella clue did not reflect the selected response");
      assert(economy(afterReply) === economy(beforeReply), "responding to 阿澄 changed the sale");
      if (choice === "ask") {
        await reloadAndContinue();
        await page.locator("#trade-continue").waitFor();
        assert(economy(await save()) === economy(afterReply), "refresh duplicated 阿澄's sale");
        assert((await reply.innerText()) === reaction, "阿澄's response was lost after refresh");
        assert(await outcome.isVisible(), "the doorway outcome was lost after refresh");
      } else if (choice === "leave") {
        await click('[data-close="trade-dialog"]');
        await activate(page.getByRole("button", { name: "看看门边", exact: true }));
        await outcome.waitFor();
        assert(economy(await save()) === economy(afterReply), "resuming the doorway outcome changed the sale");
      }
      await noOverflow("umbrella conversation");
      await click("#trade-continue");
      const umbrella = page.locator('#exploration-root .ex-left-umbrella[data-placement="' + choice + '"]');
      await umbrella.waitFor();
      if (!touch) {
        assert(await page.locator("#exploration-root .ex-title:focus").count() === 1,
          "focus did not move to the shop after leaving the dialogue");
      }
      assert((await save()).firstNightExperience.phase === "shelf", "the conversation did not return to exploration");
      if (choice === "ask") assert(await umbrella.locator(".ex-left-umbrella-tape").isVisible(), "asking did not expose the taped handle");
      assert(await page.locator('[data-scene-action="go-shelf"]').first().isVisible(), "legacy shelf exploration is not reachable");
      await noNarrator();
      await noOverflow("exploration handoff");
      assert(errors.length === 0, "uncaught browser errors: " + errors.join(", "));
      return { choice, viewport, touch, reaction };
    } finally {
      await context.close();
    }
  }

  const desktop = await play("ask", { width: 1366, height: 768 }, false);
  const mobile = await play("leave", { width: 390, height: 844 }, true);
  const compact = await play("boundary", { width: 320, height: 640 }, true);
  const results = [desktop, mobile, compact];
  assert(new Set(results.map(result => result.reaction)).size === 3, "阿澄's three response texts are identical");
  return results.map(({ choice, viewport, touch }) => ({ choice, viewport, touch, handoff: "shelf" }));
}
