async (sourcePage) => {
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const appUrl = new URL("index.html", /^(file:|https?:)/.test(sourcePage.url())
    ? sourcePage.url() : "http://127.0.0.1:8765/");
  const browser = sourcePage.context().browser();
  const saveKey = "world-end-store-chapter-one-v6";

  async function play(deal, viewport, touch) {
    const choice = { claim: "ask", normal: "leave", hold: "boundary" }[deal];
    const context = await browser.newContext({
      viewport,
      isMobile: touch,
      hasTouch: touch,
      offline: appUrl.protocol === "file:",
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
    const umbrellaScan = page.locator("[data-v7-scan-umbrella]");
    const umbrellaRegister = page.locator("#trade-body .v7-umbrella-register-display");
    const umbrellaDecision = id => page.locator('[data-v7-umbrella-deal="' + id + '"]');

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
      const resume = page.getByRole("button", {name: "继续游戏", exact: true});
      assert(await page.locator("#opening-film").getAttribute("data-phase") === "title",
        "a returning player had to wait through the opening");
      assert(await resume.getAttribute("aria-describedby") === "opening-bookmark",
        "the opening did not identify the saved journey");
      await activate(resume);
      assert(!await page.locator("#new-game-dialog").isVisible(), "the main opening action offered to overwrite a save");
    }

    async function setGuide(mode) {
      await click("#v7-open-settings");
      await page.locator("#setting-guide-mode").selectOption(mode);
      await activate(page.locator('[data-close="settings-dialog"]').last());
      assert(await guidance.getAttribute("data-guide-mode") === mode, "guide mode did not update: " + mode);
    }

    async function openUmbrellaCheckout() {
      if (!await page.locator("#trade-dialog").isVisible()) await click("#customer-actions button");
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
      assert((await page.locator(".pos-display").innerText()).includes("待扫码"),
        "the idle register does not show what it is waiting for");
      assert(!(await change(30).isVisible()), "change is available before scanning items");
      const scanOrder = choice === "boundary" ? ["bag", "coffee", "umbrella"] : ["umbrella", "coffee", "bag"];
      await activate(scan(scanOrder[0]));
      assert(await page.locator("[data-v7-tray-item]").count() === 1, "the scanned prop did not move to the tray");
      assert((await page.locator(".pos-display").innerText()).includes(choice === "boundary" ? "¥4" : "¥10"),
        "the display did not register the first item");
      if (choice === "ask") {
        // A saved game should bypass the film even with full motion enabled.
        await page.emulateMedia({reducedMotion: "no-preference"});
        await reloadAndContinue();
        await page.emulateMedia({reducedMotion: "reduce"});
        assert(await page.locator("[data-v7-tray-item]").count() === 1, "the scanned prop was lost after refresh");
      }
      for (const id of scanOrder.slice(1)) await activate(scan(id));
      const trayOrder = await page.locator("[data-v7-tray-item]").evaluateAll(items => items.map(item => item.dataset.v7TrayItem));
      assert(trayOrder.join() === scanOrder.join(), "the tray did not keep the order in which goods were scanned");
      const slip = page.locator(".counter-slip");
      const slipLines = () => slip.locator("[data-receipt-line]").evaluateAll(rows => rows.map(row => [row.dataset.receiptLine, row.querySelector("b").textContent]));
      const prices = { umbrella: "¥10", coffee: "¥6", bag: "¥4" };
      assert(JSON.stringify(await slipLines()) === JSON.stringify(scanOrder.map(id => [id, prices[id]])), "the till slip does not match the scanned items and prices");
      const slipBox = await slip.boundingBox();
      const sceneBox = await page.locator("#counter-stage").boundingBox();
      assert(touch ? slipBox.y >= sceneBox.y + sceneBox.height - 1 : slipBox.x >= sceneBox.x + sceneBox.width - 1,
        "the till slip covers the countertop");
      assert((await page.locator(".pos-display").innerText()).includes("¥20"), "the display did not total the items");
      assert(!(await receipt.isVisible()) && !(await change(30).isVisible()), "receipt or change appeared before payment");
      const cashFace = tender.locator("img");
      assert(await cashFace.evaluate(image => {
        const box = image.getBoundingClientRect();
        return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.closest("[data-v7-tender]") === image.parentElement;
      }), "the banknote on the counter cannot be picked up directly");
      const hitArea = await tender.boundingBox();
      assert(hitArea.width >= 44 && hitArea.height >= 44, "the offered banknote has a small touch target");
      assert(await tender.evaluate(button => button === document.activeElement), "the scanner did not hand keyboard focus to the banknote");
      if (touch) await cashFace.tap();
      else await tender.press("Enter");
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
      assert((await slip.innerText()).includes("已结清") && !(await slip.innerText()).includes("00:17"),
        "the store copy should record settlement and leave the printed anomaly for inspection");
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
      assert(JSON.stringify(await slipLines()) === JSON.stringify(scanOrder.map(id => [id, prices[id]])),
        "the customer receipt lost the scan order or prices");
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
      assert(!await umbrellaDecision("normal").isVisible(), "the umbrella could be sold before scanning it");
      assert(!await umbrellaDecision("claim").isVisible(), "unverified umbrella could be claimed");
      await activate(umbrellaScan);
      await umbrellaDecision("normal").waitFor();
      assert(/寄存\s*·\s*00:17\s*·\s*未领取/.test(await umbrellaRegister.innerText()),
        "the scanner did not reveal the unclaimed 00:17 deposit record");
      const scannedUmbrella = await save();
      assert(scannedUmbrella.firstNightExperience.umbrellaCheckout === "scanned" && economy(scannedUmbrella) === economy(filed),
        "scanning the umbrella did not save a draft or changed the till");
      assert(!await umbrellaDecision("claim").isVisible(), "scanning alone unlocked the claim");

      if (deal === "claim") {
        await reloadAndContinue();
        await openUmbrellaCheckout();
        assert(await umbrellaDecision("normal").isVisible() && !await umbrellaDecision("claim").isVisible(),
          "the unverified deposit was lost or confirmed on refresh");
      } else if (deal === "normal") {
        await click('[data-close="trade-dialog"]');
        await openUmbrellaCheckout();
        assert(await umbrellaDecision("normal").isVisible(), "closing the dialogue discarded the scanned umbrella");
      }
      if (deal !== "normal") {
        await click("[data-v7-verify-umbrella]");
        await umbrellaDecision("claim").waitFor();
        assert(await page.locator(".v7-umbrella-proof").isVisible(), "verification did not show the taped-handle evidence");
        const verifiedUmbrella = await save();
        assert(verifiedUmbrella.firstNightExperience.umbrellaCheckout === "verified" &&
          verifiedUmbrella.firstNightExperience.clues.includes("umbrella"), "the taped-handle evidence did not persist");
        assert(economy(verifiedUmbrella) === economy(filed) && !verifiedUmbrella.served["acheng-1"],
          "verification was treated as the deal");
        if (deal === "claim") {
          await reloadAndContinue();
          await openUmbrellaCheckout();
          assert(await umbrellaDecision("claim").isVisible(), "the verified claim was lost on refresh");
        }
      }
      await noOverflow("umbrella register");
      const beforeReply = await save();
      if (touch) await activate(umbrellaDecision(deal));
      else await umbrellaDecision(deal).dblclick();
      const reply = page.locator('.v7-umbrella-reply[data-reply="' + choice + '"]');
      const reaction = await reply.innerText();
      const outcome = page.locator(`.v7-door-outcome [data-placement="${choice}"]`);
      assert(await outcome.isVisible(), "the chosen umbrella placement did not appear in the doorway");
      assert(await outcome.locator(".ex-left-umbrella-tape").isVisible() === (deal !== "normal"),
        "the dialogue cut did not preserve the verified handle detail");
      const afterReply = await save();
      assert(afterReply.firstNightExperience.umbrellaDeal === deal && afterReply.firstNightExperience.umbrellaInteraction === choice,
        "阿澄's deal and placement did not persist");
      assert(afterReply.memories.length > beforeReply.memories.length, "the umbrella outcome was missing from the memory book");
      assert(afterReply.firstNightExperience.clues.includes("umbrella") === (deal !== "normal"),
        "the umbrella clue did not reflect whether the handle was verified");
      const amount = deal === "normal" ? 10 : 0;
      const record = afterReply.transactions.at(-1);
      assert(afterReply.served["acheng-1"] && afterReply.cash === filed.cash + amount &&
        afterReply.stock.umbrella === filed.stock.umbrella - 1 && afterReply.time === filed.time - 1 &&
        afterReply.transactions.length === filed.transactions.length + 1 && record.amount === amount,
        "the umbrella deal did not settle exactly once with the expected cash, stock and action cost");
      const receiptLabel = { claim: "凭标记领回", hold: "留存未领", normal: "售出" }[deal];
      assert(record.label.endsWith(receiptLabel), "the receipt does not distinguish the three umbrella outcomes");
      if (deal === "hold") assert(!afterReply.flags.doorUmbrella, "the held umbrella was offered as a customer keepsake");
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
      assert(await umbrella.locator(".ex-left-umbrella-tape").isVisible() === (deal !== "normal"),
        "exploration did not preserve the verified handle detail");
      assert(await page.locator('[data-scene-action="go-shelf"]').first().isVisible(), "legacy shelf exploration is not reachable");
      await noNarrator();
      await noOverflow("exploration handoff");
      assert(errors.length === 0, "uncaught browser errors: " + errors.join(", "));
      return { deal, choice, viewport, touch, reaction };
    } finally {
      await context.close();
    }
  }

  const desktop = await play("claim", { width: 1366, height: 768 }, false);
  const mobile = await play("normal", { width: 390, height: 844 }, true);
  const compact = await play("hold", { width: 320, height: 640 }, true);
  const results = [desktop, mobile, compact];
  assert(new Set(results.map(result => result.reaction)).size === 3, "阿澄's three response texts are identical");
  return results.map(({ deal, choice, viewport, touch }) => ({ deal, choice, viewport, touch, handoff: "shelf" }));
}
