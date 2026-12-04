(() => {
  "use strict";

  const dialog = document.querySelector("#opening-film");
  const scenery = dialog.querySelector(".opening-art");
  const first = dialog.querySelector(".opening-line-one");
  const last = dialog.querySelector(".opening-line-two");
  const titles = dialog.querySelector(".opening-end");
  const skip = document.querySelector("#opening-skip");
  const begin = document.querySelector("#opening-start");
  const beginLabel = document.querySelector("#opening-start-label");
  const bookmark = document.querySelector("#opening-bookmark");
  const sound = document.querySelector("#opening-sound");
  const replay = document.querySelector("#replay-opening");
  const repeat = document.querySelector("#opening-repeat");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const svgNS = "http://www.w3.org/2000/svg";

  // The lighting masks use the same coordinates and crop as the original paintings.
  const shots = {
    wide: {
      size: [1672, 941],
      dim: [[826, 553, 496, 168], [826, 800, 480, 155]],
      lights: [
        [[520, 549, 137, 116], [528, 796, 112, 133]],
        [[657, 553, 137, 120], [661, 803, 108, 130]],
        [[824, 465, 112, 48], [825, 703, 73, 53]],
        [[822, 569, 108, 147], [824, 799, 118, 138]],
        [[994, 548, 133, 124], [998, 780, 108, 122]],
        [[1126, 551, 134, 118], [1131, 786, 125, 116]]
      ]
    },
    portrait: {
      size: [1054, 2280],
      dim: [[525, 1300, 420, 185], [528, 1687, 426, 245]],
      lights: [
        [[290, 1285, 130, 120], [344, 1672, 110, 207]],
        [[400, 1290, 103, 133], [439, 1695, 95, 189]],
        [[525, 1231, 106, 49], [524, 1460, 76, 74]],
        [[524, 1349, 108, 136], [534, 1674, 95, 208]],
        [[696, 1273, 131, 124], [684, 1671, 108, 211]],
        [[777, 1314, 132, 129], [763, 1690, 113, 198]]
      ]
    }
  };

  let timers = [];
  let rainEnabled = false;

  function svgElement(tag, attributes) {
    const node = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  function makeMask(id, size, areas, gradientId) {
    const [width, height] = size;
    const mask = svgElement("mask", {id, x: 0, y: 0, width, height, maskUnits: "userSpaceOnUse"});
    for (const [cx, cy, rx, ry] of areas) {
      mask.append(svgElement("ellipse", {cx, cy, rx, ry, fill: "url(#" + gradientId + ")"}));
    }
    return mask;
  }

  function buildShot(name, {size, dim, lights}) {
    const [width, height] = size;
    const svg = svgElement("svg", {
      "data-shot": name,
      viewBox: "0 0 " + width + " " + height,
      preserveAspectRatio: "xMidYMid slice"
    });
    const definitions = svgElement("defs", {});
    const imageId = "opening-store-" + name;
    const gradientId = "opening-light-" + name;
    const unlitId = "opening-unlit-" + name;
    const image = svgElement("image", {
      id: imageId, width, height, href: "assets/scenes/opening-" + name + ".jpg"
    });
    const gradient = svgElement("radialGradient", {id: gradientId});
    for (const [offset, opacity] of [[0, 1], [.54, .98], [.76, .71], [1, 0]]) {
      gradient.append(svgElement("stop", {offset, "stop-color": "white", "stop-opacity": opacity}));
    }
    definitions.append(image, gradient, makeMask(unlitId, size, dim, gradientId));

    const exposed = svgElement("g", {class: "opening-exposure"});
    const href = "#" + imageId;
    exposed.append(
      svgElement("use", {href, class: "opening-dim"}),
      svgElement("rect", {
        width, height, class: "opening-unlit", fill: "#081119", mask: "url(#" + unlitId + ")"
      })
    );

    for (const [index, areas] of lights.entries()) {
      const maskId = "opening-lamp-" + name + "-" + index;
      definitions.append(makeMask(maskId, size, areas, gradientId));
      exposed.append(svgElement("use", {
        href, class: "opening-fixture", "data-lamp": index, mask: "url(#" + maskId + ")"
      }));
    }
    svg.append(definitions, exposed);
    return svg;
  }

  function reducedMotion() {
    return reduceMotion.matches || document.body.classList.contains("reduce-motion");
  }

  function clearTimeline() {
    timers.forEach(window.clearTimeout);
    timers = [];
  }

  function after(delay, handler) {
    timers.push(window.setTimeout(handler, delay));
  }

  function lightUp(limit) {
    dialog.dataset.lights = String(limit);
    scenery.querySelectorAll("[data-lamp]").forEach(lamp => {
      lamp.classList.toggle("is-lit", Number(lamp.dataset.lamp) < limit);
    });
  }

  function setRain(enabled) {
    rainEnabled = enabled;
    sound.setAttribute("aria-pressed", String(enabled));
    sound.textContent = enabled ? "关闭雨声" : "开启雨声";
    window.GameAudio?.setOpeningRain(enabled);
  }

  function showTitle(focus = false) {
    clearTimeline();
    first.hidden = true;
    last.hidden = true;
    lightUp(6);
    dialog.dataset.phase = "title";
    titles.hidden = false;
    repeat.hidden = false;
    const returning = !elements.continueGameButton.disabled;
    beginLabel.textContent = returning ? elements.continueGameLabel.textContent : "开始营业";
    bookmark.hidden = !returning;
    bookmark.textContent = returning ? elements.continueGameMeta.textContent : "";
    if (returning) begin.setAttribute("aria-describedby", bookmark.id);
    else begin.removeAttribute("aria-describedby");
    skip.textContent = "主菜单";
    if (focus) begin.focus({preventScroll: true});
  }

  function play() {
    clearTimeline();
    first.classList.remove("is-leaving");
    last.classList.remove("is-leaving");
    if (reducedMotion()) {
      showTitle(true);
      return;
    }

    dialog.dataset.phase = "rain";
    for (const node of [first, last, titles, repeat]) node.hidden = true;
    skip.textContent = "跳过动画";
    lightUp(0);
    skip.focus({preventScroll: true});

    after(1700, () => {
      dialog.dataset.phase = "first";
      first.hidden = false;
      if (rainEnabled) window.GameAudio?.playSfx("door");
    });
    after(4220, () => first.classList.add("is-leaving"));
    after(4570, () => {
      first.hidden = true;
      last.hidden = false;
      dialog.dataset.phase = "second";
    });
    after(7120, () => last.classList.add("is-leaving"));
    after(7470, () => {
      last.hidden = true;
      dialog.dataset.phase = "lights";
    });
    for (let i = 1; i <= 6; i += 1) after(7470 + (i - 1) * 256, () => lightUp(i));
    after(9070, () => showTitle(document.activeElement === skip));
  }

  function show(replayRequested = false) {
    if (dialog.open || document.querySelector("#title-screen")?.hidden !== false) return;
    if (!scenery.children.length) {
      for (const [name, shot] of Object.entries(shots)) scenery.append(buildShot(name, shot));
    }
    sound.hidden = !window.GameAudio || !(window.AudioContext || window.webkitAudioContext);
    setRain(false);
    if (settings.muted) {
      sound.disabled = true;
      sound.textContent = "已静音";
    } else {
      sound.disabled = false;
    }
    dialog.showModal();
    if (!replayRequested && !elements.continueGameButton.disabled) showTitle(true);
    else play();
  }

  function close(startGame = false) {
    if (!dialog.open) return;
    clearTimeline();
    dialog.close();
    window.GameAudio?.setOpeningRain(null);
    const primary = elements.continueGameButton.disabled ? elements.newGameButton : elements.continueGameButton;
    primary.focus({preventScroll: true});
    if (!startGame) return;
    if (primary === elements.continueGameButton) continueGame();
    else requestNewGame();
  }

  skip.addEventListener("click", () => close());
  sound.addEventListener("click", () => {
    window.GameAudio?.unlock();
    setRain(!rainEnabled);
  });
  begin.addEventListener("click", () => close(true));
  replay.addEventListener("click", () => show(true));
  repeat.addEventListener("click", play);
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    close();
  });
  reduceMotion.addEventListener("change", () => {
    if (dialog.open && reducedMotion()) showTitle(true);
  });

  if (!new URLSearchParams(location.search).has("preview")) show();
})();
