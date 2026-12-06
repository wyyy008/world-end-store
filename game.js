const CONTENT = window.GAME_CONTENT;
const LEGACY_SAVE_KEY = "world-end-store-chapter-one-v5";
const SAVE_KEY = "world-end-store-chapter-one-v6";
const JOURNEY_KEY = SAVE_KEY + "-journeys";
const SETTINGS_KEY = "world-end-store-settings-v1";
const DEFAULT_SETTINGS = {
  master: 0.8,
  bgm: 0.55,
  sfx: 0.7,
  muted: false,
  reducedMotion: false,
  textSpeed: "normal",
  guideMode: "natural"
};
const V7_UMBRELLA_DEALS = {
  normal: {
    placement: "leave", label: "按标价卖出", receipt: "透明雨伞 · 售出",
    quote: "“十块。先靠在玻璃边吧，从站牌那边认得出来。”",
    memory: "阿澄付了十元，把伞靠在玻璃边。收银机里的寄存记录还亮着。"
  },
  hold: {
    placement: "boundary", label: "留在寄存处", amount: 0, receipt: "透明雨伞 · 留存未领",
    quote: "“那你先收着。要是有人来问，麻烦告诉她我在站牌那儿。”",
    memory: "你把还没领走的伞收在门后。阿澄没付钱，独自走向站牌。"
  },
  claim: {
    placement: "ask", label: "按寄存交还", amount: 0, receipt: "透明雨伞 · 凭标记领回",
    quote: "“是它。两圈都是我缠的……我不拿走。能让它在玻璃边再待一会儿吗？”",
    memory: "阿澄认出了伞柄上的两道白胶。你按寄存把伞交给她，她把它靠回玻璃边。"
  }
};
const SHIFT_LENGTH = CONTENT.shiftLength;
const products = CONTENT.products;
const fallbackShelf = ["umbrella", "coffee", "lunchbox"];
const emptyStock = Object.fromEntries(Object.keys(products).map((key) => [key, 0]));
const PAST_UNLOCK_RULES = {
  acheng: {
    flags: [
      "doorUmbrella",
      "oldPhoto",
      "achengLetGo",
      "achengRoad",
      "achengForward",
      "achengLetter",
      "achengOldUmbrella",
      "achengSummerScarf",
      "achengSummerPhoto",
      "achengSummerRest",
      "achengClosure",
      "achengStillWaiting"
    ],
    hint: "替阿澄留下伞、收下旧照片，或在无名公路听她说完。",
    done: "你已经替阿澄留住过一个位置。"
  },
  shen: {
    flags: [
      "unopenedCoffee",
      "shenReunion",
      "shenClosed",
      "blankSign",
      "shenOffDuty",
      "shenHasTicket",
      "shenSits",
      "shenClosedLoop",
      "shenTicketLit",
      "shenPostcard",
      "shenSecondCoffee",
      "shenDrives",
      "shenBadgeKept",
      "shenStillWaiting"
    ],
    hint: "把沈伯的第二罐咖啡留在柜台，或陪他等完一班车。",
    done: "你已经替沈伯留住了第二罐咖啡的位置。"
  },
  clerk: {
    flags: [
      "wageCoin",
      "shelfTidy",
      "clerkLunchbox",
      "clerkNote",
      "clerkRested",
      "candleRoad",
      "saltRoad",
      "clerkRoadRest",
      "clerkPayslip",
      "clerkTunnel",
      "clerkSlept",
      "clerkBadge",
      "clerkOffDuty",
      "clerkLeaves",
      "clerkClosure",
      "clerkNamed",
      "clerkStillWorking"
    ],
    hint: "别只完成一笔交易。收下 0217 的工资币、替她整理货架、收下字条或工牌，或让她真正休息一次。",
    done: "你看见过编号 0217 背后的那个人。"
  },
  xiaoman: {
    flags: [
      "sunnyPromise",
      "honestRain",
      "xiaomanWarmStart",
      "warmMeal",
      "tomorrowAccepted",
      "xiaomanSawSun",
      "xiaomanRadio",
      "sunnyChannel",
      "quietRadio",
      "xiaomanWarmFinal",
      "lastWeather",
      "summerBottle",
      "xiaomanSummerSix",
      "summerAccepted",
      "xiaomanClosure",
      "xiaomanAte",
      "xiaomanToday",
      "xiaomanStillWaiting"
    ],
    hint: "认真回答小满一次天气，或先问她今天有没有吃饭。",
    done: "你已经陪小满把今天过完了一次。"
  },
  traveler: {
    flags: [
      "travelerPostcard",
      "travelerOwesAddress",
      "travelerVoice",
      "travelerBottleGift",
      "travelerFinal",
      "travelerClosure",
      "parcelNamed",
      "parcelAddress"
    ],
    hint: "买下或收下无名旅人的明信片，或让他听见瓶子里那句“我到了”。",
    done: "你已经替无名旅人留下过一个收件人位置。"
  }
};
const dialogIds = [
  "intro-dialog",
  "finale-dialog",
  "trade-dialog",
  "interlude-dialog",
  "item-dialog",
  "closing-dialog",
  "summary-dialog",
  "memory-dialog",
  "nav-dialog",
  "new-game-dialog",
  "help-dialog",
  "chapter-replay-dialog",
  "achievement-dialog"
];

let toastTimer;
let audioUnlocked = false;
let saveWriteBlocked = false;
let saveStatus = { ok: true, message: "还没有开始新的旅程。" };
let chapterReplay = false;
let journeySlot = null;
const replayCheckpoints = new Map();
let state = loadState();
let settings = loadSettings();
let prologueIndex = 0;
let prologueBranch = null;
let typeTimer;
let typeComplete = false;
let currentPrologueText = "";
let prologueLines = [];
let prologueLineIndex = 0;
let finaleSteps = [];
let finaleIndex = 0;
let finaleChoice = null;
let finaleMode = "finale";
let currentPastArc = null;
let currentPastSegment = null;
let pastReturnDialogId = null;
let finaleTimer;
let finaleTypeComplete = false;
let finaleCurrentText = "";
const vnHistory = [...state.vnHistory];

const elements = {
  titleScreen: document.querySelector("#title-screen"),
  newGameButton: document.querySelector("#new-game-button"),
  newGameMeta: document.querySelector("#new-game-meta"),
  continueGameButton: document.querySelector("#continue-game-button"),
  continueGameLabel: document.querySelector("#continue-game-label"),
  continueGameMeta: document.querySelector("#continue-game-meta"),
  vnStage: document.querySelector("#vn-stage"),
  vnSceneLabel: document.querySelector("#vn-scene-label"),
  vnCharacter: document.querySelector("#vn-character"),
  vnCharacterInitial: document.querySelector("#vn-character-initial"),
  vnCharacterRole: document.querySelector("#vn-character-role"),
  vnCharacterPortrait: document.querySelector("#vn-character-portrait"),
  vnSpeaker: document.querySelector("#vn-speaker"),
  vnHint: document.querySelector("#vn-hint"),
  vnText: document.querySelector("#vn-text"),
  vnNext: document.querySelector("#vn-next"),
  vnTips: document.querySelector("#vn-tips"),
  vnChoices: document.querySelector("#vn-choices"),
  vnDialogue: document.querySelector("#vn-dialogue"),
  vnHistory: document.querySelector("#vn-history"),
  vnSettings: document.querySelector("#vn-settings"),
  vnSkip: document.querySelector("#vn-skip"),
  startShift: document.querySelector("#start-shift"),
  finaleDialog: document.querySelector("#finale-dialog"),
  finaleDialogue: document.querySelector("#finale-dialogue"),
  finaleStage: document.querySelector("#finale-stage"),
  finaleSpeaker: document.querySelector("#finale-speaker"),
  finaleHint: document.querySelector("#finale-hint"),
  finaleText: document.querySelector("#finale-text"),
  finaleNext: document.querySelector("#finale-next"),
  finaleContinue: document.querySelector("#finale-continue"),
  finaleCharacter: document.querySelector("#finale-character"),
  finaleCharacterInitial: document.querySelector("#finale-character-initial"),
  finaleCharacterRole: document.querySelector("#finale-character-role"),
  finaleCharacterPortrait: document.querySelector("#finale-character-portrait"),
  finaleSceneLabel: document.querySelector("#finale-scene-label"),
  interludeDialog: document.querySelector("#interlude-dialog"),
  interludeTitle: document.querySelector("#interlude-title"),
  interludeBody: document.querySelector("#interlude-body"),
  historyDialog: document.querySelector("#history-dialog"),
  historyList: document.querySelector("#history-list"),
  characterDialog: document.querySelector("#character-dialog"),
  characterList: document.querySelector("#character-list"),
  characterNavCount: document.querySelector("#character-nav-count"),
  settingsDialog: document.querySelector("#settings-dialog"),
  settingMaster: document.querySelector("#setting-master"),
  settingMasterValue: document.querySelector("#setting-master-value"),
  settingBgm: document.querySelector("#setting-bgm"),
  settingBgmValue: document.querySelector("#setting-bgm-value"),
  settingSfx: document.querySelector("#setting-sfx"),
  settingSfxValue: document.querySelector("#setting-sfx-value"),
  settingMuted: document.querySelector("#setting-muted"),
  settingReducedMotion: document.querySelector("#setting-reduced-motion"),
  pageTitle: document.querySelector("#page-title"),
  pageSubtitle: document.querySelector("#page-subtitle"),
  goalProgress: document.querySelector("#goal-progress"),
  goalRoute: document.querySelector("#goal-route"),
  topbarScope: document.querySelector("#topbar-scope"),
  explorationClock: document.querySelector("#ex-toolbar-clock"),
  topbarStatus: document.querySelector("#topbar-status-text"),
  sideNight: document.querySelector("#side-night"),
  sideNightDetail: document.querySelector("#side-night-detail"),
  routeNavLabel: document.querySelector("#route-nav-label"),
  routeNavNote: document.querySelector("#route-nav-note"),
  mobileRouteNav: document.querySelector("#mobile-route-nav"),
  navTitle: document.querySelector("#nav-title"),
  shopInterior: document.querySelector(".shop-interior"),
  shopPlace: document.querySelector("#shop-place"),
  shopWeather: document.querySelector("#shop-weather"),
  timeLamps: document.querySelector("#time-lamps"),
  timeCopy: document.querySelector("#time-copy"),
  nightProgressFill: document.querySelector("#night-progress-fill"),
  cash: document.querySelector("#cash-value"),
  tickets: document.querySelector("#ticket-value"),
  ticketHint: document.querySelector("#ticket-hint"),
  memoryCount: document.querySelector("#memory-count"),
  memoryNavCount: document.querySelector("#memory-nav-count"),
  shelfGrid: document.querySelector("#shelf-grid"),
  counterStage: document.querySelector("#counter-stage"),
  customerScene: document.querySelector("#customer-scene"),
  customerActions: document.querySelector("#customer-actions"),
  counterClock: document.querySelector("#counter-clock"),
  taskList: document.querySelector("#task-list"),
  memoryPreview: document.querySelector("#memory-preview"),
  shopStatus: document.querySelector("#shop-status"),
  closingTitle: document.querySelector("#closing-title"),
  closingIntro: document.querySelector("#closing-intro"),
  toast: document.querySelector("#toast")
};

function createInitialState() {
  const firstNight = CONTENT.firstNight;
  return {
    version: 6,
    journeyId: null,
    exploration: null,
    revisitingShop: false,
    departure: null,
    reading: null,
    pendingFeedback: null,
    pastProgress: {},
    vnHistory: [],
    savedAt: null,
    nightIndex: 0,
    route: null,
    time: SHIFT_LENGTH,
    cash: CONTENT.startingCash,
    tickets: CONTENT.startingTickets,
    suppliesCost: 0,
    stock: { ...emptyStock, ...CONTENT.startingStock },
    introducedProducts: Object.keys(CONTENT.startingStock),
    introSeen: false,
    stage: firstNight.cast[0].id,
    served: {},
    memories: [],
    transactions: [],
    flags: {},
    achievements: [],
    keptItems: [],
    metCharacters: [],
    awardedTicketNights: [],
    interludeReturnStage: null,
    interludesSeen: [],
    openedNights: [],
    firstNightExperience: {
      rules: 5,
      tenderReceived: false,
      receiptRead: false,
      registerOpen: false,
      registerAnomalySeen: false,
      umbrellaCheckout: null,
      umbrellaDeal: null,
      umbrellaInteraction: null,
      combinedClues: null,
      phase: "sale",
      scanned: [],
      changeErrors: 0,
      clues: [],
      inferenceSolved: false,
      directDoor: false,
      anomalyChoice: null,
      decision: null
    },
    pastSeen: [],
    skippedGuest: null,
    skippedGuests: [],
    closingChoice: null,
    nightClosed: false,
    finished: false
  };
}

// One validator is shared by local saves and imported backups. Older v5 saves
// receive defaults for newly added fields; malformed values never reach rendering.
function normalizeSavedState(saved) {
  const record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const text = (value, max = 4000) => typeof value === "string" && value.length <= max && !/[<>]/.test(value);
  const safeKey = (value) => typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
  if (!record(saved) || ![5, 6, 7].includes(saved.version) || !integer(saved.nightIndex, 0, 7) ||
      !integer(saved.time, 0, SHIFT_LENGTH) || !record(saved.stock) || !record(saved.flags)) {
    return null;
  }
  if (saved.nightIndex > 0 && !Object.hasOwn(CONTENT.routes, saved.route)) return null;
  if (saved.route !== undefined && saved.route !== null && !Object.hasOwn(CONTENT.routes, saved.route)) return null;
  const normalized = createInitialState();
  normalized.version = saved.version === 7 ? 7 : 6;
  normalized.journeyId = typeof saved.journeyId === "string" && /^[a-z0-9-]{1,64}$/.test(saved.journeyId) ? saved.journeyId : null;
  normalized.nightIndex = saved.nightIndex;
  normalized.route = saved.route || null;
  normalized.time = saved.time;
  for (const field of ["cash", "tickets", "suppliesCost"]) {
    if (saved[field] !== undefined && !integer(saved[field], field === "cash" ? -1000000 : 0, 1000000)) return null;
    normalized[field] = saved[field] ?? normalized[field];
  }
  normalized.stock = { ...emptyStock };
  for (const [key, value] of Object.entries(saved.stock)) {
    if (!Object.hasOwn(products, key) || !integer(value, 0, 1000000)) return null;
    normalized.stock[key] = value;
  }
  normalized.flags = {};
  for (const [key, value] of Object.entries(saved.flags)) {
    if (!safeKey(key) || ["__proto__", "constructor", "prototype"].includes(key) || typeof value !== "boolean") return null;
    normalized.flags[key] = value;
  }
  const night = nightAtIndex(saved.nightIndex, normalized.route);
  const stages = new Set(["end", ...night.cast.map((guest) => guest.id)]);
  if (night.interlude) stages.add("interlude");
  const stage = saved.stage ?? night.cast[0].id;
  if (!stages.has(stage)) return null;
  normalized.stage = stage;
  if (saved.exploration != null) {
    normalized.exploration = SceneManager.normalize(saved.exploration);
    if (!normalized.exploration) return null;
  }
  normalized.revisitingShop = Boolean(normalized.exploration && (normalized.exploration.solved || saved.firstNightExperience?.combinedClues) && saved.revisitingShop === true && !saved.nightClosed && saved.nightIndex === 0);
  if (saved.departure != null) {
    if (!normalized.exploration || saved.nightIndex !== 0 || saved.nightClosed !== true ||
        !Object.hasOwn(CONTENT.routes, saved.departure)) return null;
    normalized.departure = saved.departure;
  }
  if (saved.firstNightExperience !== undefined) {
    const experience = saved.firstNightExperience;
    if (!record(experience) || !["opening", "sale", "receipt", "acheng", "shelf", "investigate", "anomaly", "anomaly-result", "visitor", "visitor-result", "done"].includes(experience.phase) ||
        !Array.isArray(experience.scanned) || experience.scanned.length > 3 || !experience.scanned.every((id) => ["umbrella", "coffee", "bag"].includes(id)) ||
        new Set(experience.scanned).size !== experience.scanned.length || !integer(experience.changeErrors, 0, Number.MAX_SAFE_INTEGER) ||
        !Array.isArray(experience.clues) || experience.clues.length > 5 || !experience.clues.every((id) => ["receipt", "camera", "timetable", "umbrella", "lunchbox"].includes(id)) ||
        new Set(experience.clues).size !== experience.clues.length ||
        (experience.inferenceSolved !== undefined && typeof experience.inferenceSolved !== "boolean") ||
        (experience.anomalyChoice !== undefined && experience.anomalyChoice !== null && !["cancel", "force", "print"].includes(experience.anomalyChoice)) ||
        (experience.anomalyChoice == null && experience.phase === "anomaly-result") ||
        (experience.decision !== null && !["open", "wait", "verify"].includes(experience.decision)) ||
        (experience.phase === "visitor-result" && experience.decision === null)) return null;
    normalized.firstNightExperience = {
      rules: saved.version === 7 && experience.rules === 7 ? 7
        : saved.version === 6 && experience.rules === 6 ? 6 : 5,
      tenderReceived: experience.tenderReceived === true,
      receiptRead: experience.receiptRead === true,
      registerOpen: experience.registerOpen === true,
      registerAnomalySeen: experience.registerAnomalySeen === true,
      umbrellaCheckout: ["scanned", "verified"].includes(experience.umbrellaCheckout) ? experience.umbrellaCheckout : null,
      umbrellaDeal: Object.hasOwn(V7_UMBRELLA_DEALS, experience.umbrellaDeal) ? experience.umbrellaDeal : null,
      umbrellaInteraction: ["ask", "leave", "boundary"].includes(experience.umbrellaInteraction) ? experience.umbrellaInteraction : null,
      combinedClues: null,
      phase: experience.phase,
      scanned: [...experience.scanned],
      changeErrors: Math.min(experience.changeErrors, 100),
      clues: [...experience.clues],
      inferenceSolved: experience.inferenceSolved ?? false,
      directDoor: experience.directDoor === true || experience.inferenceSolved === undefined,
      anomalyChoice: experience.anomalyChoice ?? null,
      decision: experience.decision
    };
    const first = normalized.firstNightExperience;
    if (saved.version === 7 && (first.rules !== 7 ||
        (experience.tenderReceived !== undefined && typeof experience.tenderReceived !== "boolean") ||
        (experience.receiptRead !== undefined && typeof experience.receiptRead !== "boolean") ||
        (experience.umbrellaCheckout != null && !first.umbrellaCheckout) ||
        (experience.umbrellaDeal != null && !first.umbrellaDeal))) return null;
    if (first.umbrellaDeal && (first.rules !== 7 || !first.umbrellaCheckout ||
        first.umbrellaInteraction !== V7_UMBRELLA_DEALS[first.umbrellaDeal].placement ||
        (first.umbrellaDeal === "claim" && first.umbrellaCheckout !== "verified"))) return null;
    if (first.rules >= 6) {
      const pair = experience.combinedClues;
      if (typeof pair === "string" && /^(camera\+receipt|camera\+timetable|receipt\+timetable)$/.test(pair) &&
          pair.split("+").every(id => first.clues.includes(id))) first.combinedClues = pair;
      if (!normalized.exploration || ["anomaly", "anomaly-result"].includes(first.phase)) return null;
      if ((first.rules === 6 && first.phase === "opening") ||
          (["visitor", "visitor-result", "done"].includes(first.phase) && !first.combinedClues)) return null;
    } else if (["opening", "shelf"].includes(first.phase)) return null;
  } else if (saved.version === 7) {
    return null;
  } else if (saved.served?.["acheng-1"] || (saved.transactions || []).length > 0 || saved.nightIndex > 0 || saved.nightClosed) {
    // Existing saves continue from their original position without replaying a new opening.
    normalized.firstNightExperience.phase = "done";
  } else if (saved.introSeen) {
    normalized.firstNightExperience.phase = "acheng";
  }
  if (saved.interludeReturnStage != null && !stages.has(saved.interludeReturnStage)) return null;
  normalized.interludeReturnStage = saved.interludeReturnStage ?? null;
  if (saved.served !== undefined && !record(saved.served)) return null;
  normalized.served = {};
  for (const [key, value] of Object.entries(saved.served || {})) {
    if (!night.cast.some((guest) => guest.id === key) || typeof value !== "boolean") return null;
    normalized.served[key] = value;
  }
  for (const field of ["introSeen", "nightClosed", "finished"]) {
    if (saved[field] !== undefined && typeof saved[field] !== "boolean") return null;
    normalized[field] = saved[field] ?? false;
  }
  if (saved.pendingFeedback != null) {
    const feedback = saved.pendingFeedback;
    if (!record(feedback) || feedback.night !== night.number || !["purchase", "special", "quick"].includes(feedback.kind) ||
        !safeKey(feedback.guestId) || !safeKey(feedback.option) || normalized.served[feedback.guestId] !== true) return null;
    const guest = night.cast.find((item) => item.id === feedback.guestId);
    if (!guest || guest.mode !== feedback.kind) return null;
    const umbrellaFeedback = guest.id === "acheng-1" && normalized.firstNightExperience.rules === 7
      && normalized.firstNightExperience.umbrellaDeal === feedback.option;
    if (feedback.kind === "purchase" && !umbrellaFeedback && (!["gift", "low", "normal", "high"].includes(feedback.option) ||
        (feedback.option !== "gift" && !Number.isFinite(guest.prices?.[feedback.option])))) return null;
    if (feedback.kind === "special" && !guest.choices?.some((choice) => choice.id === feedback.option)) return null;
    if (feedback.kind === "quick" && feedback.option !== "normal" &&
        !(guest.id === "commuter-1" && feedback.option === "station-gift" && normalized.firstNightExperience.rules >= 6)) return null;
    // Closed-night saves predate acknowledgement cleanup in some versions.
    // Their receipts are authoritative; an old response must not cover them.
    normalized.pendingFeedback = normalized.nightClosed || normalized.finished ? null : {
      night: feedback.night, guestId: feedback.guestId, kind: feedback.kind, option: feedback.option
    };
  }
  const stringArrays = ["introducedProducts", "keptItems", "achievements", "metCharacters", "pastSeen", "skippedGuests"];
  for (const field of stringArrays) {
    if (saved[field] !== undefined && (!Array.isArray(saved[field]) || saved[field].length > 200 || !saved[field].every((value) => text(value, 120)))) return null;
    normalized[field] = [...new Set(saved[field] || [])];
  }
  if (saved.introducedProducts === undefined) normalized.introducedProducts = Object.keys(products).filter((key) => normalized.stock[key] > 0);
  if (normalized.introducedProducts.some((key) => !Object.hasOwn(products, key))) return null;
  if ([...normalized.metCharacters, ...normalized.pastSeen].some((key) => !Object.hasOwn(CONTENT.characterArcs, key))) return null;
  if (saved.pastProgress !== undefined && !record(saved.pastProgress)) return null;
  for (const [id, progress] of Object.entries(saved.pastProgress || {})) {
    if (!Object.hasOwn(CONTENT.characterArcs, id) || !integer(progress, 0, 3)) return null;
  }
  normalized.pastProgress = Object.fromEntries(Object.keys(CONTENT.characterArcs).map((id) => [
    id, normalized.pastSeen.includes(id) ? 3 : (saved.pastProgress?.[id] ?? 0)
  ]));
  for (const [id, progress] of Object.entries(normalized.pastProgress)) {
    if (progress === 3 && !normalized.pastSeen.includes(id)) normalized.pastSeen.push(id);
  }
  normalized.achievements = normalized.achievements.filter((id) => CONTENT.achievements.some((item) => item.id === id));
  for (const field of ["awardedTicketNights", "interludesSeen", "openedNights"]) {
    if (saved[field] !== undefined && (!Array.isArray(saved[field]) || saved[field].length > 8 || !saved[field].every((number) => integer(number, 1, 8)))) return null;
    normalized[field] = [...new Set(saved[field] || [])];
  }
  for (const field of ["skippedGuest", "closingChoice"]) {
    if (saved[field] != null && !text(saved[field], 120)) return null;
    normalized[field] = saved[field] ?? null;
  }
  if (normalized.finished && (normalized.nightIndex !== 7 || !normalized.nightClosed || !["openParcel", "sealParcel"].includes(normalized.closingChoice))) return null;
  if (saved.memories !== undefined && (!Array.isArray(saved.memories) || saved.memories.length > 2000)) return null;
  normalized.memories = [];
  for (const item of saved.memories || []) {
    if (!record(item) || !text(item.text) || (item.time !== undefined && !text(item.time, 20)) ||
        (item.place !== undefined && !text(item.place, 120)) || (item.night !== undefined && !integer(item.night, 1, 8))) return null;
    normalized.memories.push({ text: item.text, time: item.time || "", place: item.place || "雾港公交站", night: item.night || 1 });
  }
  if (saved.transactions !== undefined && (!Array.isArray(saved.transactions) || saved.transactions.length > 2000)) return null;
  normalized.transactions = [];
  for (const item of saved.transactions || []) {
    if (!record(item) || !text(item.label, 1000) || !Number.isFinite(item.amount) ||
        Math.abs(item.amount) > 1000000 || !text(item.customer, 120) || !integer(item.night, 1, 8)) return null;
    normalized.transactions.push({ label: item.label, amount: item.amount, customer: item.customer, night: item.night });
  }
  if (saved.vnHistory !== undefined && (!Array.isArray(saved.vnHistory) || saved.vnHistory.length > 300)) return null;
  normalized.vnHistory = [];
  for (const entry of saved.vnHistory || []) {
    if (!record(entry) || !["line", "choice"].includes(entry.type) || !text(entry.speaker, 120) || !text(entry.text) ||
        (entry.sceneLabel !== undefined && !text(entry.sceneLabel, 200))) return null;
    normalized.vnHistory.push({ type: entry.type, speaker: entry.speaker, text: entry.text, sceneLabel: entry.sceneLabel || "" });
  }
  if (saved.reading != null) {
    const reading = saved.reading;
    if (!record(reading) || !["prologue", "night-open", "past", "finale"].includes(reading.kind) || !integer(reading.step, 0, 500)) return null;
    normalized.reading = { kind: reading.kind, step: reading.step };
    if (reading.kind === "prologue") {
      if (normalized.introSeen || reading.step >= CONTENT.prologue.steps.length || !integer(reading.line ?? 0, 0, 100)) return null;
      if (reading.branch != null && !["shelf", "door", "hands"].includes(reading.branch)) return null;
      normalized.reading.line = reading.line ?? 0;
      normalized.reading.branch = reading.branch ?? null;
      const step = CONTENT.prologue.steps[reading.step];
      if (step.branch && !normalized.reading.branch) return null;
      const lines = splitVnLines((step.branch ? step.branch[normalized.reading.branch] : step.text) || "");
      if (normalized.reading.line >= Math.max(1, lines.length)) return null;
    } else if (reading.kind === "past") {
      if (!Object.hasOwn(CONTENT.characterArcs, reading.arc) || !normalized.introSeen) return null;
      if (reading.segment != null && !integer(reading.segment, 0, 2)) return null;
      normalized.reading.segment = reading.segment ?? null;
      normalized.reading.arc = reading.arc;
      normalized.reading.returnDialog = ["character-dialog", "trade-dialog", "mainline"].includes(reading.returnDialog) ? reading.returnDialog : null;
    } else if (reading.kind === "finale") {
      if (!normalized.finished || !["openParcel", "sealParcel"].includes(reading.choice)) return null;
      normalized.reading.choice = reading.choice;
    } else if (!normalized.introSeen || normalized.nightClosed || normalized.finished) {
      return null;
    }
  }
  // Pre-checkpoint v5 saves did not record introSeen reliably. A live prologue
  // checkpoint always wins, so its history can never accidentally skip the intro.
  if (!normalized.introSeen && normalized.reading?.kind !== "prologue" &&
      (normalized.nightIndex > 0 || normalized.time < SHIFT_LENGTH || normalized.transactions.length > 0 || normalized.memories.length > 0)) {
    normalized.introSeen = true;
  }
  normalized.savedAt = typeof saved.savedAt === "string" && Number.isFinite(Date.parse(saved.savedAt)) ? saved.savedAt : null;
  return normalized;
}

function getSaveStatus() {
  return { ...saveStatus };
}

function updateSaveStatus() {
  const warning = document.querySelector("#save-warning");
  if (warning) {
    warning.hidden = saveStatus.ok;
    warning.textContent = saveStatus.ok ? "" : saveStatus.message;
  }
  const output = document.querySelector("#save-status");
  if (output) {
    output.textContent = saveStatus.message;
    output.dataset.state = saveStatus.ok ? "saved" : "error";
  }
}

function loadState() {
  try {
    journeySlot = journeyDirectory().active;
    const raw = readJourneyRaw(journeySlot);
    if (raw === null) {
      saveWriteBlocked = false;
      saveStatus = { ok: true, message: "还没有开始新的旅程。" };
      return createInitialState();
    }
    const saved = normalizeSavedState(JSON.parse(raw));
    if (saved) {
      saveWriteBlocked = false;
      saveStatus = { ok: true, message: "已找到本地进度，可以继续旅程。" };
      return saved;
    }
  } catch (error) {
    console.warn("未能读取本地进度。", error);
  }
  saveWriteBlocked = true;
  saveStatus = { ok: false, message: "本地存档无法读取，原数据仍保留。可导入有效存档，或选择重新开始。" };
  return createInitialState();
}

function saveState() {
  if (chapterReplay) {
    state.vnHistory = [...vnHistory];
    return true;
  }
  if (saveWriteBlocked) {
    updateSaveStatus();
    return false;
  }
  state.vnHistory = [...vnHistory];
  state.savedAt = new Date().toISOString();
  try {
    localStorage.setItem(journeySaveKey(journeySlot), JSON.stringify(state));
    saveStatus = { ok: true, message: "进度已自动保存，可以随时回来。" };
    updateSaveStatus();
    return true;
  } catch (error) {
    console.warn("未能保存本地进度。", error);
    saveStatus = { ok: false, message: "自动保存失败。请导出备份，保留这一段旅程。" };
    updateSaveStatus();
    return false;
  }
}

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    if (!saved || typeof saved !== "object") {
      return { ...DEFAULT_SETTINGS };
    }
    const textSpeed = ["slow", "normal", "fast", "instant"].includes(saved.textSpeed)
      ? saved.textSpeed
      : DEFAULT_SETTINGS.textSpeed;
    return {
      master: clampVolume(saved.master, DEFAULT_SETTINGS.master),
      bgm: clampVolume(saved.bgm, DEFAULT_SETTINGS.bgm),
      sfx: clampVolume(saved.sfx, DEFAULT_SETTINGS.sfx),
      muted: Boolean(saved.muted),
      reducedMotion: Boolean(saved.reducedMotion),
      textSpeed,
      guideMode: ["natural", "off", "detailed"].includes(saved.guideMode) ? saved.guideMode : DEFAULT_SETTINGS.guideMode
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function clampVolume(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(1, Math.max(0, number));
}

function applyAudioSettings() {
  window.GameAudio?.setVolumes({
    master: settings.master,
    bgm: settings.bgm,
    sfx: settings.sfx,
    muted: settings.muted
  });
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn("未能保存声音设置。", error);
  }
  applyAudioSettings();
  applyMotionSetting();
}

function applyMotionSetting() {
  document.body.classList.toggle("reduce-motion", settings.reducedMotion);
}

function playSfx(name) {
  if (!audioUnlocked) {
    return;
  }
  window.GameAudio?.playSfx(name);
}

function commit() {
  saveState();
  render();
}

function achievementDefinition(id) {
  return CONTENT.achievements.find((achievement) => achievement.id === id) || null;
}

function unlockAchievement(id, quiet = false) {
  const achievement = achievementDefinition(id);
  if (!achievement || state.achievements.includes(id)) {
    return false;
  }
  state.achievements.push(id);
  saveState();
  if (!quiet) {
    showToast(`成就解锁：${achievement.name}`);
    playSfx("success");
  }
  return true;
}

function renderAchievements() {
  const list = document.querySelector("#achievement-list");
  const count = document.querySelector("#achievement-count");
  if (!list || !count) {
    return;
  }
  count.textContent = `${state.achievements.length} / ${CONTENT.achievements.length}`;
  list.replaceChildren();
  CONTENT.achievements.forEach((achievement) => {
    const unlocked = state.achievements.includes(achievement.id);
    const item = document.createElement("div");
    item.className = `achievement-row${unlocked ? " is-unlocked" : ""}`;
    item.innerHTML = `
      <span class="achievement-mark">${unlocked ? "已解锁" : "未解锁"}</span>
      <span>
        <strong>${achievement.name}</strong>
        <small>${achievement.description}</small>
      </span>
    `;
    list.append(item);
  });
}

function readSavedState() {
  try {
    return normalizeSavedState(JSON.parse(readJourneyRaw()));
  } catch {
    return null;
  }
}

function hasPlayableSave(saved = readSavedState()) {
  const valid = normalizeSavedState(saved);
  return Boolean(valid && (
    valid.reading || valid.introSeen || valid.nightIndex > 0 || valid.nightClosed ||
    valid.finished || valid.time < SHIFT_LENGTH || valid.memories.length > 0 || valid.transactions.length > 0
  ));
}

function savedJourneyBookmark(saved, night) {
  if (saved.reading?.kind === "prologue") return "序章 · 从上次读到的地方继续";
  if (saved.reading?.kind === "past") return `人物过去 · ${CONTENT.characterArcs[saved.reading.arc].name}`;
  const place = `第 ${night.number} 夜 · ${night.place}`;
  if (saved.nightClosed || saved.finished || saved.reading || saved.nightIndex !== 0) return place;
  const shift = saved.firstNightExperience;
  if (shift.rules !== 7) return place;
  if (shift.phase === "sale") {
    if (shift.tenderReceived) return "第 1 夜 · 柜台找零";
    return `第 1 夜 · 收银台 · 已扫 ${shift.scanned.length}/${FIRST_SALE_ITEMS.length} 件`;
  }
  if (shift.phase === "receipt") return "第 1 夜 · 柜台小票";
  return place;
}

function renderTitleScreen() {
  updateSaveStatus();
  const saved = readSavedState();
  const playable = hasPlayableSave(saved);
  const night = playable ? nightAtIndex(saved.nightIndex, saved.route) : CONTENT.firstNight;
  preloadNightOpeningArt(night);
  elements.continueGameButton.disabled = !playable;
  elements.continueGameButton.hidden = !playable && saveStatus.ok;
  const primary = playable ? elements.continueGameButton : elements.newGameButton;
  const secondary = playable ? elements.newGameButton : elements.continueGameButton;
  primary.classList.add("primary-button");
  primary.classList.remove("secondary-button");
  secondary.classList.add("secondary-button");
  secondary.classList.remove("primary-button");
  if (primary.parentElement.firstElementChild !== primary) primary.parentElement.prepend(primary);
  document.querySelector("#new-game-label").textContent = playable ? "重新开始" : "推门进去";
  elements.newGameMeta.textContent = playable ? "会覆盖当前进度" : "从第一夜开始";

  if (!playable) {
    elements.continueGameLabel.textContent = "继续游戏";
    elements.continueGameMeta.textContent = saveStatus.ok ? "暂无存档" : "存档需要检查";
    return;
  }

  elements.continueGameLabel.textContent = saved.reading ? "继续阅读" : saved.finished ? "查看结局" : "继续游戏";
  elements.continueGameMeta.textContent = savedJourneyBookmark(saved, night);
  renderAchievements();
}

function showTitleScreen() {
  if (chapterReplay) {
    chapterReplay = false;
    replayCheckpoints.clear();
    state = loadState();
    vnHistory.splice(0, vnHistory.length, ...state.vnHistory);
  }
  SceneManager.deactivate();
  ChapterTransition.stop();
  dialogIds.forEach((id) => closeDialog(document.querySelector(`#${id}`)));
  closeDialog(elements.characterDialog);
  closeDialog(elements.historyDialog);
  closeDialog(elements.settingsDialog);
  window.GameAudio?.restoreAmbience();
  window.GameAudio?.setShopMood("normal");
  clearTimeout(typeTimer);
  clearTimeout(finaleTimer);
  document.body.classList.remove("finale-active");
  document.body.classList.remove("intro-active");
  document.body.classList.add("title-active");
  elements.titleScreen.hidden = false;
  renderTitleScreen();
}

function continueGame() {
  if (!hasPlayableSave()) {
    return;
  }
  state = loadState();
  resumeJourney();
}

function resumeJourney() {
  updateSaveStatus();
  vnHistory.splice(0, vnHistory.length, ...state.vnHistory);
  closeDialog(document.querySelector("#intro-dialog"));
  elements.titleScreen.hidden = true;
  document.body.classList.remove("title-active", "intro-active");
  render();
  if (state.departure) {
    playDeparture();
    return;
  }
  if (resumeReading()) {
    return;
  }
  if (state.pendingFeedback && restorePendingFeedback()) {
    return;
  }
  if (state.finished || state.nightClosed) {
    showSummary();
  } else if (!state.introSeen) {
    openIntroDialog();
  } else if (!state.openedNights.includes(currentNight().number)) {
    startNightOpening();
  } else if (state.flags.pendingInterlude && currentNight().interlude && !state.interludesSeen.includes(currentNight().number)) {
    openInterlude();
  } else if (v7FirstNight() && exploringShop()) {
    const sceneTarget = document.querySelector("#ex-detail-title")
      || document.querySelector('#exploration-root [data-scene-action="open-door"], #exploration-root .ex-title[tabindex]');
    sceneTarget?.focus({ preventScroll: true });
  } else if (v7FirstNight() && ["sale", "receipt"].includes(firstNightPhase())) {
    focusFirstNightScene();
  } else {
    elements.customerActions.querySelector("button")?.focus({ preventScroll: true });
  }
}

function startNewGameFromTitle() {
  if (chapterReplay) return;
  vnHistory.length = 0;
  window.GameAudio?.restoreAmbience();
  state = createInitialState();
  state.version = 7;
  state.exploration = SceneManager.createState();
  state.firstNightExperience.rules = 7;
  state.firstNightExperience.phase = "opening";
  state.openedNights.push(1);
  state.journeyId = newJourneyId();
  state.introSeen = true;
  saveWriteBlocked = false;
  clearTimeout(typeTimer);
  clearTimeout(finaleTimer);
  dialogIds.forEach((id) => closeDialog(document.querySelector(`#${id}`)));
  elements.titleScreen.hidden = true;
  document.body.classList.remove("finale-active");
  document.body.classList.remove("title-active", "intro-active");
  captureChapterEntry();
  commit();
  playSfx("door");
  document.querySelector('#exploration-root [data-scene-action="open-door"]')?.focus({ preventScroll: true });
}

function requestNewGame() {
  if (hasPlayableSave() || !getSaveStatus().ok) {
    const dialog = document.querySelector("#new-game-dialog");
    if (!dialog.open) dialog.showModal();
    return;
  }
  startNewGameFromTitle();
}

function nightAtIndex(index, routeId = state.route) {
  if (index === 0 || !routeId) {
    return CONTENT.firstNight;
  }
  if (index <= 2) {
    return CONTENT.routes[routeId].nights[index - 1];
  }
  if (index === 5 && CONTENT.finalArc.routeSix?.[routeId]) {
    return CONTENT.finalArc.routeSix[routeId];
  }
  return CONTENT.finalArc.nights[index - 3];
}

function currentNight() {
  return nightAtIndex(state.nightIndex, state.route);
}

function currentRoute() {
  return state.route ? CONTENT.routes[state.route] : null;
}

function characterArcEntries() {
  return Object.entries(CONTENT.characterArcs).map(([id, arc]) => ({ id, ...arc }));
}

function resolvedCharacterArcs() {
  return characterArcEntries().filter((arc) => state.flags[arc.closureFlag]);
}

function unresolvedCharacterArcs() {
  return characterArcEntries().filter((arc) => !state.flags[arc.closureFlag]);
}

function hasAnyFlag(flags) {
  return flags.some((flag) => Boolean(state.flags[flag]));
}

function nightPassRequirement(night = currentNight()) {
  const routeId = currentRoute()?.id || null;
  const number = night.number;

  if (number === 1) {
    return {
      id: "first-keepsake",
      label: "在柜台留下第一件不属于货架的东西",
      detail: "让阿澄把伞留下、让沈伯留下第二罐咖啡，或把保温饭盒搬到柜台旁。",
      channel: "收银台下的旧票机",
      met: hasAnyFlag(["doorUmbrella", "unopenedCoffee", "featuredLunchbox"])
    };
  }

  if (number === 2 && routeId === "station") {
    return {
      id: "station-clock",
      label: "让停摆的钟重新映出店里的灯",
      detail: "擦亮那只钟，或让 0217 / 沈伯留下一样能证明今夜发生过的东西。",
      channel: "停摆的钟后面",
      met: hasAnyFlag(["clockClean", "wageCoin", "shenReunion"])
    };
  }

  if (number === 2) {
    return {
      id: "summer-window",
      label: "让门外先出现一点能看见的晴天",
      detail: "擦掉玻璃上的雨，或让 小满 / 阿澄把天气与照片留下来。",
      channel: "擦干净的玻璃",
      met: hasAnyFlag(["clearGlass", "sunnyPromise", "honestRain", "oldPhoto"])
    };
  }

  if (number === 3 && routeId === "station") {
    return {
      id: "station-parcel",
      label: "让包裹或一位客人的话在打烊前留在柜台上",
      detail: "把包裹放上柜台，或让 0217 / 沈伯把今晚的话说完。",
      channel: "包裹的夹层",
      met: hasAnyFlag([
        "parcelOnCounter",
        "clerkLunchbox",
        "clerkNote",
        "clerkRested",
        "shenClosed",
        "blankSign",
        "xiaomanCameo"
      ])
    };
  }

  if (number === 3) {
    return {
      id: "summer-postcard",
      label: "让明信片或一位客人的选择指向明天",
      detail: "翻过明信片，或让小满 / 阿澄带走一个不再等待的理由。",
      channel: "明信片的背面",
      met: hasAnyFlag([
        "postcardRead",
        "warmMeal",
        "lightOutside",
        "tomorrowAccepted",
        "achengLetGo",
        "shenCameo"
      ])
    };
  }

  if (number === 4) {
    return {
      id: "road-direction",
      label: "在无名公路上留下一个方向",
      detail: "把车灯转向没有名字的地方，或让任意一位客人在路上留下标记。",
      channel: "车灯照出的路标",
      met: hasAnyFlag([
        "roadLight",
        "travelerPostcard",
        "achengRoad",
        "candleRoad",
        "saltRoad",
        "clerkRoadRest",
        "umbrellaMended",
        "brokenUmbrellaKept",
        "roadsideLight",
        "counterLight"
      ])
    };
  }

  if (number === 5) {
    return {
      id: "tunnel-machine",
      label: "让自动售货机吐出一样能带走的东西",
      detail: "把明信片塞进投币口，或让客人从隧道里带走 / 留下一样东西。",
      channel: "自动售货机的投币口",
      met: hasAnyFlag([
        "ticketFound",
        "travelerVoice",
        "bottleWaiting",
        "xiaomanRadio",
        "sunnyChannel",
        "quietRadio",
        "clerkPayslip",
        "clerkTunnel",
        "clerkSlept",
        "machineTicketBack",
        "machineTicketKept"
      ])
    };
  }

  if (number === 6) {
    if (routeId === "summer") {
      return {
        id: "summer-six-light",
        label: "让夏天停在最后一个下午",
        detail: "把最后一段阳光装进玻璃瓶，或让小满 / 阿澄把花与围巾留下。",
        channel: "玻璃瓶里的夕阳",
        met: hasAnyFlag([
          "summerSunBottle",
          "summerFlowerBottle",
          "summerFlowerCounter",
          "summerAccepted",
          "xiaomanSummerSix",
          "achengSummerSix",
          "flowerInBottle",
          "flowerOnCounter",
          "catFound",
          "catTrail"
        ])
      };
    }
    return {
      id: "clock-minute",
      label: "让停摆的钟再走一分钟",
      detail: "把钟拨回一分钟，或让沈伯 / 0217 交出最后一件值班证明。",
      channel: "停摆的钟里",
      met: hasAnyFlag([
        "clockRewound",
        "shenClosedLoop",
        "shenHasTicket",
        "shenSits",
        "clerkBadge",
        "clerkOffDuty",
        "clerkLeaves",
        "catFound",
        "catTrail",
        "flowerInBottle",
        "flowerOnCounter"
      ])
    };
  }

  if (number === 7) {
    return {
      id: "summer-light",
      label: "让柜台的灯照到门外",
      detail: "把灯挪向门外，或让任意一位客人在夏天结束前带走自己的答案。",
      channel: "门外的灯",
      met: hasAnyFlag([
        "lightOutsideFinal",
        "achengForward",
        "achengLetter",
        "shenTicketLit",
        "shenPostcard",
        "xiaomanWarmFinal",
        "lastWeather",
        "summerBottle",
        "extraMinuteGiven",
        "extraMinuteKept"
      ])
    };
  }

  return {
    id: "final-parcel",
    label: "把没有收件人的包裹放上柜台",
    detail: "只有包裹在柜台上，才能决定拆开它，或重新封存。",
    channel: "柜台中央",
    met: Boolean(state.flags.parcelOnCounter)
  };
}

function ticketAwardedForNight(number) {
  return (state.awardedTicketNights || []).includes(number);
}

function storyObjective(night = currentNight()) {
  return nextStepGuidance(night).title;
}

const FIRST_SALE_ITEMS = [
  { id: "umbrella", name: "透明雨伞", price: 10, mark: products.umbrella.icon },
  { id: "coffee", name: "罐装咖啡", price: 6, mark: products.coffee.icon },
  { id: "bag", name: "防雨纸袋", price: 4, mark: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 14h20l2 21H8l2-21ZM15 16V11a5 5 0 0 1 10 0v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' }
];

function firstNightPhase() {
  return currentNight().number === 1 && !state.nightClosed && !state.finished
    ? state.firstNightExperience.phase : "done";
}

function usesFirstNightScenes() {
  return state.firstNightExperience.rules >= 6 && state.nightIndex === 0;
}

function v7FirstNight() {
  return state.firstNightExperience.rules === 7 && state.nightIndex === 0;
}

function openFirstCustomerDoor() {
  if (!v7FirstNight() || firstNightPhase() !== "opening") return;
  const experience = state.firstNightExperience;
  experience.phase = "sale";
  experience.registerOpen = true;
  logVnLine("门外的男人", "老板，又营业了？", "雾港 · 店门");
  logVnLine("", "……又？", "雾港 · 店门");
  playSfx("advance");
  commit();
  document.querySelector("[data-first-scan]")?.focus({ preventScroll: true });
}

function exploringShop() {
  return Boolean(state.exploration && state.nightIndex === 0 && !state.nightClosed &&
    (usesFirstNightScenes()
      ? ["opening", "shelf", "investigate"].includes(firstNightPhase()) || state.revisitingShop
      : firstNightPhase() === "acheng" || state.revisitingShop));
}

// Puzzle discoveries and shop transactions share a single autosave and memory book.
function saveExploration() {
  const model = state.exploration;
  if (model.ticket && !state.flags.foundShelfTicket) {
    state.flags.foundShelfTicket = true;
    addMemory("排回原位的商品底下压着一张旧车票。00:17，票角还留着值班标记。");
  }
  if (model.receipt && !state.flags.futureReceiptFound) {
    state.flags.futureReceiptFound = true;
    addMemory("异常汽水扫出了明天的收据。收据上的 00:17 和旧票对上了。");
  }
  if (model.solved && !state.flags.recognizedBadge) {
    state.flags.recognizedBadge = true;
    addMemory("00:17 的录像里，门外的人穿着上一班店员的围裙。旧工牌上露出一道半月形的白痕。");
  }
  saveState();
}

function leaveExploration() {
  if (usesFirstNightScenes()) {
    if (state.revisitingShop) {
      state.revisitingShop = false;
      commit();
    } else {
      approachThirdVisitor();
      focusFirstNightScene();
    }
    return;
  }
  if (!exploringShop() || !state.exploration.solved) return;
  if (state.firstNightExperience.phase === "acheng") {
    state.firstNightExperience.phase = "anomaly";
    state.firstNightExperience.clues = ["receipt", "camera"];
    state.firstNightExperience.inferenceSolved = true;
    state.flags.thirdBellTimeFound = true;
  }
  state.revisitingShop = false;
  commit();
  focusFirstNightScene();
}

function renderExploration() {
  const root = document.querySelector("#exploration-root");
  const active = exploringShop() && elements.titleScreen.hidden;
  document.body.classList.toggle("exploring-shop", active);
  document.body.classList.toggle("v7-explore", active && v7FirstNight() && firstNightPhase() !== "opening");
  root.hidden = !active;
  const canRevisit = usesFirstNightScenes() ? state.firstNightExperience.combinedClues : state.exploration?.solved;
  const revisit = document.querySelector("#revisit-shop");
  revisit.hidden = active || !canRevisit || state.nightIndex !== 0 || state.nightClosed;
  revisit.textContent = document.body.classList.contains("v7-door-focus")
    ? "回店查看线索" : "回店内查看 · 背包与线索册";
  if (!active) {
    SceneManager.deactivate();
    return;
  }
  SceneManager.render({
    root, model: state.exploration, revisit: state.revisitingShop, sound: playSfx, onSave: saveExploration,
    nightSix: usesFirstNightScenes() ? {
      phase: firstNightPhase(), clues: state.firstNightExperience.clues,
      version: state.firstNightExperience.rules, guideMode: settings.guideMode,
      pair: state.firstNightExperience.combinedClues, definitions: {
        ...FIRST_NIGHT_CLUES, timetable: firstNightTimetable()
      }, pairs: CLUE_PAIRS,
      time: state.time, clock: clockLabel(), onOpenDoor: openFirstCustomerDoor,
      umbrellaPlacement: v7FirstNight() ? state.firstNightExperience.umbrellaInteraction : null,
      umbrellaVerified: v7FirstNight() && state.firstNightExperience.umbrellaCheckout === "verified",
      onTidy() {
        if (firstNightPhase() !== "shelf") return;
        if (!state.flags.featuredLunchbox) {
          if (state.time > 0) spendTime(1);
          addMemory(currentNight().task.memory);
        }
        state.flags.featuredLunchbox = true;
        state.firstNightExperience.phase = "investigate";
        commit();
      },
      onClue: inspectFirstNightClue,
      onPair: combineFirstNightClues,
      onLabel() {
        if (state.flags.sawLunchboxLabel) return;
        state.flags.sawLunchboxLabel = true;
        addMemory("饭盒上的取货标签写着「小满，明天吃」。贴纸背面还是空白。");
        if (!state.firstNightExperience.clues.includes("lunchbox")) state.firstNightExperience.clues.push("lunchbox");
        commit();
      }
    } : null,
    onGuest() {
      if (state.pendingFeedback) return restorePendingFeedback();
      const guest = currentGuest();
      if (guest?.id === "acheng-1" && !state.served[guest.id]) openGuestFlow(guest);
    },
    onComplete: leaveExploration
  });
}

function firstNightGuidance() {
  const experience = state.firstNightExperience;
  switch (firstNightPhase()) {
    case "sale":
      if (usesFirstNightScenes() && !experience.registerOpen) return {
        action: "first-night", title: "柜台前有位客人", detail: "点亮着的收银机，替他结账。", button: "打开收银机"
      };
      return {
      action: "first-night", title: "先完成柜台上的第一笔交易",
      detail: experience.scanned.length < 3
        ? `点选商品逐一扫码 · 已扫 ${experience.scanned.length}/3。普通查看不耗营业时间。`
        : "顾客付了 ¥50。选出应该找回的金额；算错了可以重试。",
      button: "查看收银台"
    };
    case "receipt": return {
      action: "first-night", title: state.exploration && !usesFirstNightScenes() ? "收好第一笔交易的小票" : "收银机吐出了一张不对劲的小票",
      detail: state.exploration && !usesFirstNightScenes() ? "核对日期与明细，收好后去临窗货架。" : "点开小票，看看普通商品明细下面还印着什么。",
      button: "检查小票"
    };
    case "investigate":
      if (experience.directDoor) return {
        action: "first-night", title: "查清第三次门铃前发生了什么",
        detail: `点开两处线索，再到门边。已记录 ${experience.clues.length}/3 处。`,
        button: "查看线索"
      };
      return {
        action: "first-night", title: experience.clues.length >= 2 ? "这些线索指向同一个时间" : "查清第三次门铃前发生了什么",
        detail: `自由查看小票、监控与站牌 · 已找到 ${experience.clues.length}/3 条线索。找到两条后推断它们共同指向的时间。`,
        button: experience.clues.length >= 2 ? "整理线索" : "查看线索"
      };
    case "anomaly": return {
      action: "first-night", title: "收银机出现了一件不在货架上的商品",
      detail: "先检查屏幕，再决定取消、结算，还是打印记录。这里没有金钱上的正确答案。",
      button: "检查收银机"
    };
    case "anomaly-result": return {
      action: "first-night", title: "看看异常交易留下了什么",
      detail: "你的处理方式已经记录。读完屏幕和纸上的变化，再回应下一次门铃。",
      button: "查看交易结果"
    };
    case "visitor": return {
      action: "first-night", title: "第三次门铃响了。决定怎样回应门外的人",
      detail: "此前查过监控，会多一种确认身份的方法。这个选择会写进今晚的收据。",
      button: "走向店门"
    };
    case "visitor-result": return {
      action: "first-night", title: "看清刚才的选择留下了什么",
      detail: "门外的人离开后，柜台还有下一位客人。先读完这一幕，再继续营业。",
      button: "查看门边的痕迹"
    };
    default: return null;
  }
}

function focusFirstNightScene() {
  if (usesFirstNightScenes() && firstNightPhase() === "sale" && !state.firstNightExperience.registerOpen) {
    openFirstRegister();
    return;
  }
  const target = (v7FirstNight() && elements.counterStage.querySelector("[data-first-scan], [data-v7-tender], #inspect-first-receipt"))
    || elements.customerScene.querySelector('[data-first-scan]:enabled, [data-first-change], #inspect-first-receipt, [data-v7-take-receipt], h3[tabindex="-1"]')
    || elements.customerScene.querySelector("button:enabled");
  if (!target) return;
  target.scrollIntoView({ block: "nearest" });
  target.focus({ preventScroll: true });
}

function openFirstRegister() {
  if (!usesFirstNightScenes() || firstNightPhase() !== "sale" || state.firstNightExperience.registerOpen) return;
  state.firstNightExperience.registerOpen = true;
  playSfx("ui");
  commit();
  focusFirstNightScene();
}

function animateV7Checkout(node, frames, duration, event) {
  if (!(event?.detail || event?.pointerType) || settings.reducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  node?.animate?.(frames, { duration, easing: "ease-out" });
}

function slideV7Checkout(node, origin, event) {
  if (!node || !origin) return;
  const destination = node.getBoundingClientRect();
  animateV7Checkout(node, [
    { transform: `translate(${origin.left - destination.left}px, ${origin.top - destination.top}px)` },
    { transform: "translate(0, 0)" }
  ], 160, event);
}

function bindFirstSaleItem(button, scanner) {
  const scan = (event) => scanFirstSaleItem(button.dataset.sceneScan, event);
  if (!scanner) {
    button.addEventListener("click", scan);
    return;
  }
  const product = button.querySelector(".night-one-sale-prop");
  const targetLabel = scanner.querySelector(".night-one-scanner-target");
  let grip = null;
  let dragged = false;

  function overScanner(event) {
    const box = scanner.getBoundingClientRect();
    const halfWidth = Math.max(24, box.width / 2 + 5);
    const halfHeight = Math.max(24, box.height / 2 + 5);
    return Math.abs(event.clientX - (box.left + box.width / 2)) <= halfWidth &&
      Math.abs(event.clientY - (box.top + box.height / 2)) <= halfHeight;
  }

  function release() {
    const pointerId = grip?.id;
    grip = null;
    if (pointerId != null && button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    button.classList.remove("is-held");
    scanner.classList.remove("is-seeking", "is-in-range");
    targetLabel.textContent = "扫码枪";
    product.style.removeProperty("translate");
  }

  button.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || grip) return;
    dragged = false;
    grip = { id: event.pointerId, x: event.clientX, y: event.clientY };
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointermove", (event) => {
    if (grip?.id !== event.pointerId) return;
    const dx = event.clientX - grip.x;
    const dy = event.clientY - grip.y;
    if (!dragged && Math.hypot(dx, dy) < 8) return;
    dragged = true;
    button.classList.add("is-held");
    product.style.translate = `${dx}px ${dy}px`;
    scanner.classList.add("is-seeking");
    const inRange = overScanner(event);
    if (inRange !== scanner.classList.contains("is-in-range")) {
      scanner.classList.toggle("is-in-range", inRange);
      targetLabel.textContent = inRange ? "松手扫码" : "扫码枪";
    }
  });
  button.addEventListener("pointerup", (event) => {
    if (grip?.id !== event.pointerId) return;
    if (dragged && overScanner(event)) {
      scan(event);
      release();
      return;
    }
    const origin = dragged && product.getBoundingClientRect();
    if (!button.contains(document.elementFromPoint(event.clientX, event.clientY))) dragged = true;
    release();
    if (origin) slideV7Checkout(product, origin, event);
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, (event) => {
      if (grip?.id !== event.pointerId) return;
      dragged = true;
      release();
    });
  }
  button.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && grip) {
      dragged = true;
      release();
    }
  });
  button.addEventListener("click", (event) => {
    if (!dragged || event.detail === 0) scan(event);
  });
}

function scanFirstSaleItem(id, event) {
  const experience = state.firstNightExperience;
  if (firstNightPhase() !== "sale" || (usesFirstNightScenes() && !experience.registerOpen) ||
      experience.scanned.includes(id) || !FIRST_SALE_ITEMS.some((item) => item.id === id)) return;
  const checkout = v7FirstNight();
  const origin = checkout && event?.currentTarget.querySelector(".night-one-sale-prop")?.getBoundingClientRect();
  experience.scanned.push(id);
  playSfx("scan");
  commit();
  if (usesFirstNightScenes()) focusFirstNightScene();
  if (checkout) {
    const lamp = elements.counterStage.querySelector(".night-one-scan-lamp");
    if (lamp) lamp.classList.add("is-scanned");
    animateV7Checkout(lamp, [{ opacity: 1 }, { opacity: .65 }], 130, event);
    slideV7Checkout(elements.counterStage.querySelector(`[data-v7-tray-item="${id}"] img`), origin, event);
    const printedLine = elements.customerScene.querySelector(`[data-receipt-line="${id}"]`);
    animateV7Checkout(printedLine, [
      { clipPath: "inset(0 0 90% 0)", opacity: .45 }, { clipPath: "inset(0)", opacity: 1 }
    ], 140, event);
    return;
  }
  if (usesFirstNightScenes() && experience.scanned.length === 1) playSfx("register-glitch");
  showToast(`${FIRST_SALE_ITEMS.find((item) => item.id === id).name}已扫码 · ¥${FIRST_SALE_ITEMS.find((item) => item.id === id).price}`);
}

function receiveFirstTender(event) {
  const experience = state.firstNightExperience;
  if (!v7FirstNight() || firstNightPhase() !== "sale" || experience.scanned.length !== 3 || experience.tenderReceived) return;
  const origin = elements.counterStage.querySelector(".night-one-payment")?.getBoundingClientRect();
  experience.tenderReceived = true;
  playSfx("coin");
  commit();
  animateV7Checkout(elements.counterStage.querySelector(".night-one-drawer"), [
    { transform: "translateY(-8px)", opacity: .75 }, { transform: "translateY(0)", opacity: 1 }
  ], 140, event);
  slideV7Checkout(elements.counterStage.querySelector(".night-one-payment"), origin, event);
  focusFirstNightScene();
}

function finishFirstSale(change, event) {
  const experience = state.firstNightExperience;
  if (firstNightPhase() !== "sale" || experience.scanned.length !== 3 ||
      (v7FirstNight() && !experience.tenderReceived)) return;
  if (change !== 30) {
    experience.changeErrors = Math.min(100, experience.changeErrors + 1);
    playSfx("blocked");
    commit();
    if (usesFirstNightScenes()) {
      const key = elements.customerScene.querySelector(`[data-first-change="${change}"]`);
      if (v7FirstNight()) {
        key?.setAttribute("aria-invalid", "true");
        const feedback = elements.customerScene.querySelector(".v6-till-feedback");
        if (feedback) feedback.textContent = change < 30
          ? `少找了 ¥${30 - change}。客人摊开手，等你再数一遍。`
          : `多找了 ¥${change - 30}。客人把多出的零钱推了回来。`;
        animateV7Checkout(elements.counterStage.querySelector(".night-one-payment"), [
          { transform: "translate(0, -4px)" }, { transform: "translate(4px, 8px)" }, { transform: "translate(0, 0)" }
        ], 150, event);
      }
      key?.focus({ preventScroll: true });
      return;
    }
    showToast(experience.changeErrors >= 2 ? "应收 ¥20，收到 ¥50；请找回 ¥30。" : "找零金额不对。顾客把零钱轻轻推回柜台。请再试一次。");
    return;
  }
  const replacement = state.stock.umbrella < 1 || state.stock.coffee < 1;
  if (replacement) {
    // The customer brought display stock to the till. Only shelf stock is tracked.
    addMemory("柜台有一批单独登记的陈列样品，这笔交易用了它补齐。");
  }
  experience.phase = "receipt";
  state.cash += 20;
  state.stock.umbrella = Math.max(0, state.stock.umbrella - 1);
  state.stock.coffee = Math.max(0, state.stock.coffee - 1);
  addTransaction({ label: "透明雨伞、罐装咖啡、防雨纸袋", amount: 20 }, "夜班第一位客人");
  state.flags.firstSaleDone = true;
  unlockAchievement("first-trade", v7FirstNight());
  playSfx("coin");
  commit();
  if (usesFirstNightScenes()) {
    playSfx("printer");
    if (v7FirstNight()) {
      animateV7Checkout(elements.counterStage.querySelector(".night-one-receipt-paper"), [
        { transform: "translateY(100%)" }, { transform: "translateY(0)" }
      ], 170, event);
    }
    focusFirstNightScene();
    return;
  }
  showToast(state.exploration && !usesFirstNightScenes()
    ? "找零正确。第一笔交易的小票印着今晚的日期，先收好它。"
    : "找零正确。钱箱合上，小票却继续往外吐。");
}

function inspectFirstReceipt() {
  if (firstNightPhase() !== "receipt") return;
  const experience = state.firstNightExperience;
  if (v7FirstNight() && !experience.receiptRead) {
    experience.receiptRead = true;
    playSfx("page");
    commit();
    elements.customerScene.querySelector(".counter-slip")?.scrollIntoView({ block: "nearest" });
    document.querySelector("[data-v7-take-receipt]")?.focus({ preventScroll: true });
    return;
  }
  experience.phase = "acheng";
  if (state.exploration && !usesFirstNightScenes()) {
    addMemory("第一笔交易：雨伞、咖啡和纸袋合计 ¥20。收银机与值班簿都写着 11 月 08 日。店里还有三件货没归位。");
  } else {
    state.flags.futureReceiptFound = true;
    addMemory("第一笔交易的小票印着明天的日期，还写着：第三次门铃响时，先看清门外的人。");
    if (usesFirstNightScenes()) state.firstNightExperience.clues = ["receipt"];
  }
  playSfx("page");
  commit();
  if (usesFirstNightScenes()) {
    if (v7FirstNight()) playSfx("door");
    elements.customerActions.querySelector("button:enabled")?.focus();
    return;
  }
  showToast(state.exploration && !usesFirstNightScenes()
    ? "小票收好了。去临窗货架，把周转箱里的三件货归位。"
    : "小票已收进记忆册。阿澄来到门边，鞋尖替进门的人让开了路。");
}

const FIRST_NIGHT_CLUES = {
  receipt: {
    name: "收据背面", symbol: "▤",
    result: "纸背有一道未干的墨痕：00:17。可交易记录却显示这笔生意发生在明天。",
    memory: "你把小票翻到背面，看见 00:17 和明天的日期挤在一起。"
  },
  camera: {
    name: "监控画面", symbol: "▣",
    result: "监控比店里的时钟快了十七秒。门外的人还没到，画面里却已有一道湿漉漉的影子。",
    memory: "监控比现实快了十七秒；门尚未开，画面里已有一道影子。"
  },
  timetable: {
    name: "站牌与伞", symbol: products.umbrella.icon,
    result: "阿澄把伞留在门边，伞尖正指着站牌。末班车那一栏被雨晕开，只剩 00:17。",
    memory: "阿澄留下的伞指向雾里的站牌；末班车时间只剩 00:17 可辨。"
  },
  umbrella: {
    name: "门边雨伞",
    result: "伞尖指着雾里的站牌。阿澄把它放在外面也看得见的位置。",
    memory: "阿澄特意把伞转向站牌，站在屋外也能认出来。"
  },
  lunchbox: {
    name: "饭盒标签",
    result: "取货条写着「小满，明天吃」。"
  }
};

function firstNightTimetable() {
  const clue = FIRST_NIGHT_CLUES.timetable;
  if (!v7FirstNight() || state.firstNightExperience.umbrellaInteraction !== "boundary") return clue;
  return {
    ...clue,
    result: "站牌最底下一行只剩 00:17。往店里看，门框挡住了阿澄的伞。",
    memory: "雾港末班车站牌只剩 00:17 可辨。门框挡住了阿澄的伞。"
  };
}

const CLUE_PAIRS = {
  "camera+receipt": "监控先拍到了门外的人，收据却已经记下明天 00:17 的交易。两台机器都比眼前的事先了一步。",
  "camera+timetable": "站牌把 00:17 列作末班到站时间。录像里的影子却早了十七秒，站牌边还空着。",
  "receipt+timetable": "小票写的是明天 00:17，站牌也只剩这班车的时间。阿澄把伞转向的正是这块站牌。"
};

function combineFirstNightClues(ids) {
  const experience = state.firstNightExperience;
  if (!usesFirstNightScenes() || firstNightPhase() !== "investigate" ||
      experience.combinedClues || !ids.every(id => experience.clues.includes(id))) return;
  const key = [...ids].sort().join("+");
  if (!Object.hasOwn(CLUE_PAIRS, key)) return;
  experience.combinedClues = key;
  state.flags.thirdBellTimeFound = true;
  addMemory(key === "receipt+timetable" && v7FirstNight() &&
    experience.umbrellaInteraction === "boundary"
    ? "小票印的是明天 00:17，站牌也只剩这班车的时间。" : CLUE_PAIRS[key]);
  playSfx("page");
  commit();
}

function inspectFirstNightClue(id) {
  const comparingBeforeDoor = id === "camera" && v7FirstNight() && state.revisitingShop && firstNightPhase() === "visitor";
  if ((firstNightPhase() !== "investigate" && !comparingBeforeDoor) || !Object.hasOwn(FIRST_NIGHT_CLUES, id)) return;
  if (!usesFirstNightScenes() && !["receipt", "camera", "timetable"].includes(id)) return;
  const experience = state.firstNightExperience;
  const clue = id === "timetable" ? firstNightTimetable() : FIRST_NIGHT_CLUES[id];
  if (!experience.clues.includes(id)) {
    experience.clues.push(id);
    addMemory(clue.memory);
    playSfx("page");
    commit();
  }
  if (!usesFirstNightScenes()) showToast(clue.result);
  const result = document.querySelector("#first-night-clue-result");
  if (result) result.textContent = clue.result;
}

function solveFirstNightInference(time) {
  if (firstNightPhase() !== "investigate" || state.firstNightExperience.clues.length < 2) return;
  if (time !== "00:17") {
    playSfx("blocked");
    const result = document.querySelector("#first-night-clue-result");
    if (result) result.textContent = "这个时间没有同时出现在两条线索里。再看看收据、监控或站牌。";
    return;
  }
  state.firstNightExperience.inferenceSolved = true;
  state.firstNightExperience.phase = "anomaly";
  state.flags.thirdBellTimeFound = true;
  addMemory("小票、监控和站牌指向同一时刻：00:17。你刚认出这个时间，收银机就亮了。");
  playSfx("page");
  commit();
  showToast("00:17。收银机亮起一笔没有人放到柜台上的商品。");
}

const ANOMALY_RESULTS = {
  cancel: {
    title: "取消键没有删掉这笔交易",
    text: "你按下取消。屏幕暗了一瞬，重新亮起时，未寄出的信仍列在最末行；买家一栏却变成空白。",
    trace: "未完成记录被保留。也许这间店知道的，比它愿意打印的更多。"
  },
  force: {
    title: "收银机替你完成了结算",
    text: "你强制结算。钱箱没有打开，纸上却印出你的名字。它像是在确认一件尚未交到你手里的东西。",
    trace: "收据留在柜台。零元交易没有改变现金，却改变了包裹上的墨迹。"
  },
  print: {
    title: "打印出的记录多了一行",
    text: "你没有碰结算键，只打印交易记录。纸尾写着：收件人待定。门外随后响起第三次门铃。",
    trace: "你把这张记录夹进记忆册。下一夜，也许能对照它问出一个名字。"
  }
};

function resolveFirstNightAnomaly(choice) {
  if (firstNightPhase() !== "anomaly" || !Object.hasOwn(ANOMALY_RESULTS, choice)) return;
  const experience = state.firstNightExperience;
  experience.phase = "anomaly-result";
  experience.anomalyChoice = choice;
  state.flags[`anomaly_${choice}`] = true;
  addTransaction({ label: `未寄出的信 · ${choice === "cancel" ? "未完成" : choice === "force" ? "强制结算" : "打印记录"}`, amount: 0 }, "收件人待定");
  addMemory(ANOMALY_RESULTS[choice].text);
  playSfx(choice === "cancel" ? "blocked" : "page");
  commit();
}

function approachThirdVisitor() {
  const v6Ready = usesFirstNightScenes() && firstNightPhase() === "investigate" && state.firstNightExperience.combinedClues;
  const earlyDoor = firstNightPhase() === "investigate" && state.firstNightExperience.directDoor && state.firstNightExperience.clues.length >= 2;
  if (firstNightPhase() !== "anomaly-result" && !earlyDoor && !v6Ready) return;
  state.firstNightExperience.phase = "visitor";
  commit();
  playSfx(v6Ready ? "third-bell" : "door");
  if (v7FirstNight()) {
    const doorway = elements.counterStage.querySelector(".v7-bell-station");
    elements.counterStage.scrollIntoView({block: "nearest"});
    doorway?.focus({preventScroll: true});
  }
  if (!v6Ready) showToast("你抬头时，店里的时钟已经跳到 00:17。第三次门铃响了。");
}

function decideThirdVisitor(choice) {
  const experience = state.firstNightExperience;
  if (firstNightPhase() !== "visitor" || !["open", "wait", "verify"].includes(choice) ||
      (choice === "verify" && !experience.clues.includes("camera"))) return;
  const outcomes = {
    open: "你打开门。雨里的人没有走进来；地上的水迹却从柜台往门外延伸。你把门虚掩着，留下了那道来过的痕迹。",
    wait: "你没有立刻开门。门外的影子替阿澄扶正了伞，然后随着末班车灯一起淡去。伞尖仍朝着站牌。",
    verify: "你对照监控，发现画面里的影子总比玻璃上的倒影早十七秒抬手。你先叫住了门外的人；回应你的只有阿澄那把伞轻轻碰门的声音。"
  };
  experience.phase = "visitor-result";
  experience.decision = choice;
  state.flags.thirdVisitorSeen = true;
  state.flags[`thirdVisitor_${choice}`] = true;
  addMemory(outcomes[choice]);
  playSfx(usesFirstNightScenes() ? ({open: "door", wait: "umbrella-touch", verify: "page"})[choice] : "door");
  commit();
  if (usesFirstNightScenes()) focusFirstNightScene();
}

function continueAfterThirdVisitor() {
  if (firstNightPhase() !== "visitor-result") return;
  state.firstNightExperience.phase = "done";
  playSfx("advance");
  commit();
  showToast("门铃安静下来。赶路的人把硬币放在了柜台上。");
}

function v7SaleProp(item) {
  return "assets/night-one/props/" + (item.id === "bag" ? "paper-bag" : item.id) + ".webp";
}

function v7CheckoutFixtures(flow, experience) {
  const scanned = FIRST_SALE_ITEMS.filter(item => experience.scanned.includes(item.id));
  const total = scanned.reduce((sum, item) => sum + item.price, 0);
  const ready = flow === "sale" && scanned.length === FIRST_SALE_ITEMS.length;
  const drawerOpen = ready && experience.tenderReceived;
  return `<div class="night-one-checkout-fixtures" aria-hidden="true">
    <div class="night-one-till${drawerOpen ? " is-open" : ""}">
      <img src="assets/night-one/props/register.webp" alt="">
      <span class="night-one-till-amount">${total.toFixed(2)}</span>
    </div>
    <div class="night-one-scanner">
      <img src="assets/night-one/props/scanner.webp" alt="">
      <span class="night-one-scan-lamp"></span>
      <span class="night-one-scanner-target">扫码枪</span>
    </div>
    ${drawerOpen ? '<img class="night-one-drawer" src="assets/night-one/props/drawer.webp" alt="">' : ""}
    ${drawerOpen ? '<img class="night-one-payment is-in-drawer" src="assets/night-one/props/cash.webp" alt="">' : ""}
  </div>${ready && !drawerOpen ? `<button type="button" class="night-one-cash-offer" data-v7-tender>
    <img class="night-one-payment" src="assets/night-one/props/cash.webp" alt=""><span>收下 ¥50</span>
  </button>` : ""}${flow === "sale" ? experience.scanned.map(id => {
    const item = scanned.find(entry => entry.id === id);
    if (!item) return "";
    return `<div class="night-one-settled-prop" data-v7-tray-item="${id}" aria-hidden="true">
      <img class="night-one-sale-prop" src="${v7SaleProp(item)}" alt="">
    </div>`;
  }).join("") : ""}`;
}

function renderV7Register(phase, experience) {
  const scene = elements.customerScene;
  const scanned = experience.scanned.map(id => FIRST_SALE_ITEMS.find(item => item.id === id));
  const total = scanned.reduce((sum, item) => sum + item.price, 0);
  const settled = phase === "receipt";
  const reading = settled && experience.receiptRead;
  const remaining = FIRST_SALE_ITEMS.length - scanned.length;
  scene.innerHTML = `
    <div class="v7-register-desk">
      <article class="${reading ? "v7-receipt" : "v7-sale"} counter-slip">
        <header class="counter-slip-heading">
          <span class="counter-slip-seal" aria-hidden="true">${reading ? "客联" : "店存"}</span>
          <div class="counter-slip-byline"><span>雾港便利店</span><h3>${reading ? "顾客小票" : "当班收银联"}</h3></div>
          <time>${clockLabel()}</time>
        </header>
        ${scanned.length ? `<ol class="counter-slip-lines" aria-label="商品明细">${scanned.map(item =>
          `<li data-receipt-line="${item.id}"><span>${item.name}</span><b>¥${item.price}</b></li>`
        ).join("")}</ol>` : ""}
        <div class="pos-display" aria-live="polite" aria-atomic="true">
          <span>${scanned.length ? "应收" : `待扫码 · ${remaining} 件商品`}</span><strong>¥${total}</strong>
        </div>
        ${experience.tenderReceived || settled ? `<dl class="counter-slip-payment"><dt>实收</dt><dd>¥50</dd>
          ${settled ? `<dt>找零</dt><dd>¥${50 - total}</dd>` : ""}</dl>` : ""}
        ${reading ? `<div class="v7-receipt-stamp"><span>交易日期：明天</span><strong>00:17</strong>
          <span>第三次门铃响起时，请先看清门外的人。</span></div>`
          : settled ? '<p class="counter-slip-settled">已结清</p>' : ""}
      </article>
      <div class="v7-register-controls">
        ${scanned.length ? "" : '<p class="v7-customer-voice"><strong>客人</strong> “袋子装报纸就行。咖啡我到站台喝。”</p>'}
        ${reading ? '<button type="button" data-v7-take-receipt>收进抽屉</button>' : ""}
        ${experience.tenderReceived && !settled ? `<div class="change-choice cash-drawer-keys" role="group" aria-label="钱箱找零">
          <span class="cash-drawer-plate">钱箱找零</span><div class="change-buttons">${[20, 30, 40].map(amount =>
          `<button type="button" data-first-change="${amount}" aria-label="找给客人 ${amount} 元"><span>¥${amount}</span></button>`).join("")}</div></div>` : ""}
        ${experience.changeErrors && !settled ? '<p class="v6-till-feedback" role="status">客人把零钱推回柜台，钱箱还开着。</p>' : ""}
        ${experience.changeErrors >= 2 && !settled && settings.guideMode !== "off" ? "<small>实收 ¥50 − 应收 ¥20</small>" : ""}
        ${settings.guideMode === "detailed" && remaining ? "<small>点一下商品，或把它拖到扫码枪上松手。</small>" : ""}
      </div>
    </div>`;
  scene.querySelector("[data-v7-take-receipt]")?.addEventListener("click", inspectFirstReceipt);
  scene.querySelectorAll("[data-first-change]").forEach(button => button.addEventListener("click", event => finishFirstSale(Number(button.dataset.firstChange), event)));
}

function renderFirstNightScene() {
  const experience = state.firstNightExperience;
  const phase = firstNightPhase();
  const scanned = experience.scanned;
  elements.customerActions.replaceChildren();
  if (v7FirstNight() && ["sale", "receipt"].includes(phase)) {
    renderV7Register(phase, experience);
    return;
  }
  if (usesFirstNightScenes() && phase === "sale" && !experience.registerOpen) {
    elements.customerScene.innerHTML = '<div class="v6-counter-arrival"><p>客人把晚报折成四折，夹在腋下。他擦了擦手，才把五十元递过来。</p><p>“袋子装报纸就行。咖啡我到站台喝。”</p><button type="button" class="primary-button" data-v6-register>打开收银机</button></div>';
    elements.customerScene.querySelector("[data-v6-register]").addEventListener("click", openFirstRegister);
    return;
  }
  if (phase === "sale") {
    elements.customerScene.innerHTML = `
      <div class="night-one-interaction register-interaction">
        <h3>柜台上的三件东西</h3>
        <p>客人把零钱和商品一起放好。先点商品扫码，再替他找零。</p>
        <div class="register-items">${FIRST_SALE_ITEMS.map((item) => `
          <button type="button" class="register-item ${scanned.includes(item.id) ? "is-scanned" : ""}" data-first-scan="${item.id}" ${scanned.includes(item.id) ? "disabled" : ""}>
            <span class="register-item-mark" aria-hidden="true">${item.mark}</span>
            <strong>${item.name}</strong><small>¥${item.price} · ${scanned.includes(item.id) ? "已扫码" : "点击扫码"}</small>
          </button>`).join("")}</div>
        <div class="pos-display" aria-live="polite"><span>应收 · 已扫 ${scanned.length} / 3 件</span><strong>¥${FIRST_SALE_ITEMS.filter((item) => scanned.includes(item.id)).reduce((sum, item) => sum + item.price, 0)}</strong></div>
        ${usesFirstNightScenes() && scanned.length > 0 ? `<div class="v6-register-record">${experience.registerAnomalySeen ? '<p>末班车票 · ¥0。查无商品记录，票没算进应收金额。</p>' : '<button type="button" id="v6-register-record">查看 ¥0 末班车票</button>'}</div>` : ""}
        ${scanned.length === 3 ? `<div class="change-choice"><p>顾客付了 ¥50，应找回多少？</p><div class="change-buttons">${[20, 30, 40].map((amount) => `<button type="button" data-first-change="${amount}">¥${amount}</button>`).join("")}</div>${experience.changeErrors >= 2 ? "<small>提示：50 − 20 = 30</small>" : ""}</div>` : ""}
        ${usesFirstNightScenes() && experience.changeErrors > 0 ? '<p class="v6-till-feedback" role="status">客人把零钱推了回来：“你再数一遍？”</p>' : ""}
      </div>`;
    elements.customerScene.querySelectorAll("[data-first-scan]").forEach((button) => button.addEventListener("click", () => scanFirstSaleItem(button.dataset.firstScan)));
    elements.customerScene.querySelectorAll("[data-first-change]").forEach((button) => button.addEventListener("click", () => finishFirstSale(Number(button.dataset.firstChange))));
    elements.customerScene.querySelector("#v6-register-record")?.addEventListener("click", () => {
      if (firstNightPhase() !== "sale" || experience.registerAnomalySeen) return;
      experience.registerAnomalySeen = true;
      addMemory("收银机出现一件 ¥0 末班车票，店内商品表中找不到它。");
      playSfx("register-glitch");
      commit();
      focusFirstNightScene();
    });
  } else if (phase === "receipt") {
    const ordinary = state.exploration && !usesFirstNightScenes();
    elements.customerScene.innerHTML = `<div class="night-one-interaction receipt-interaction">
      <h3>${ordinary ? "第一笔交易的凭据" : "多出来的那一行"}</h3>
      <button type="button" class="future-receipt" id="inspect-first-receipt" aria-label="检查第一笔交易的小票">
        <span>雾港便利店 · 收据</span><small>透明雨伞　¥10<br>罐装咖啡　　¥6<br>防雨纸袋　　¥4</small><strong>合计　¥20</strong><em>${ordinary ? "11 月 08 日 · 23:40<br>当班 07" : "明日 00:17<br>第三次门铃响时，先看清门外的人。"}</em><span>点击收起这张小票 ↗</span>
      </button><p>${ordinary ? "日期与值班簿一致。收好小票，去货架把剩下的货归位。" : usesFirstNightScenes() ? "钱箱已经合了。纸还在往外走。" : "小票上的日期是明天。点它，留下一份证据。"}</p></div>`;
    elements.customerScene.querySelector("#inspect-first-receipt").addEventListener("click", inspectFirstReceipt);
  } else if (phase === "investigate") {
    elements.customerScene.innerHTML = `<div class="night-one-interaction investigation-interaction">
      <h3>雨声里有三处不对劲</h3>
      <p>${experience.directDoor ? "先查看两处线索，再到门边。查过监控，开门时会多一种回应。" : "先看任意两处，找出共同的时间。查过监控，门铃响起时会多一种处理办法。"}</p>
      <div class="clue-hotspots">${Object.entries(FIRST_NIGHT_CLUES).filter(([, clue]) => clue.symbol).map(([id, clue]) => `<button type="button" class="clue-hotspot ${experience.clues.includes(id) ? "is-found" : ""}" data-first-clue="${id}"><span aria-hidden="true">${clue.symbol}</span><strong>${clue.name}</strong><small>${experience.clues.includes(id) ? "已发现 · 可重看" : "点击查看"}</small></button>`).join("")}</div>
      <p class="clue-result" id="first-night-clue-result" role="status">${experience.clues.length ? FIRST_NIGHT_CLUES[experience.clues.at(-1)].result : "先从手边的收据、监控或门外站牌查起。"}</p>
      ${experience.clues.length >= 2 ? `<div class="inference-choice"><strong>这几处异常共同指向哪个时间？</strong><div>${["22:40", "00:17", "23:40"].map((time) => `<button type="button" data-inference-time="${time}">${time}</button>`).join("")}</div></div>` : `<p class="clue-progress">再找到 ${2 - experience.clues.length} 条线索，就能整理时间线。</p>`}
    </div>`;
    elements.customerScene.querySelectorAll("[data-first-clue]").forEach((button) => button.addEventListener("click", () => inspectFirstNightClue(button.dataset.firstClue)));
    elements.customerScene.querySelectorAll("[data-inference-time]").forEach((button) => button.addEventListener("click", () => solveFirstNightInference(button.dataset.inferenceTime)));
    if (experience.directDoor && experience.clues.length >= 2) {
      const door = document.createElement("button");
      door.id = "approach-third-visitor";
      door.type = "button";
      door.className = "primary-button";
      door.textContent = "走到店门边";
      door.addEventListener("click", approachThirdVisitor);
      elements.customerScene.querySelector(".inference-choice").replaceWith(door);
    }
  } else if (phase === "anomaly") {
    elements.customerScene.innerHTML = `<div class="night-one-interaction anomaly-interaction">
      <h3>收银台上没有这件东西</h3>
      <p>${state.exploration ? "你刚认出旧工牌，柜台里又响了一声。汽水的收据还攥在手里，空着的扫描区却自己登了一件商品。购买者写着你。" : "扫描区是空的。POS 却多出一笔交易，购买者写着你。"}</p>
      <div class="anomaly-pos" aria-label="异常交易记录"><span>POS / 未知商品</span><strong>未寄出的信</strong><dl><div><dt>价格</dt><dd>¥0</dd></div><div><dt>库存</dt><dd>−1</dd></div><div><dt>购买者</dt><dd>你自己</dd></div></dl></div>
      <div class="visitor-choices anomaly-choices">
        <button type="button" data-anomaly-choice="cancel"><strong>取消这笔交易</strong><span>看看机器是否愿意忘记它</span></button>
        <button type="button" data-anomaly-choice="force"><strong>强制结算</strong><span>接受收银机写下的买家</span></button>
        <button type="button" data-anomaly-choice="print"><strong>只打印交易记录</strong><span>先把证据留在纸上</span></button>
      </div>
    </div>`;
    elements.customerScene.querySelectorAll("[data-anomaly-choice]").forEach((button) => button.addEventListener("click", () => resolveFirstNightAnomaly(button.dataset.anomalyChoice)));
  } else if (phase === "anomaly-result") {
    const result = ANOMALY_RESULTS[experience.anomalyChoice];
    elements.customerScene.innerHTML = `<div class="night-one-interaction visitor-result-interaction">
      <h3>${result.title}</h3><p>${result.text}</p><blockquote>${result.trace}</blockquote>
      <button type="button" class="primary-button" id="approach-third-visitor">收好记录，看看第三次门铃</button>
    </div>`;
    elements.customerScene.querySelector("#approach-third-visitor").addEventListener("click", approachThirdVisitor);
  } else if (phase === "visitor") {
    const cameraSeen = experience.clues.includes("camera");
    elements.customerScene.innerHTML = `<div class="night-one-interaction visitor-interaction">
      <h3 tabindex="-1">玻璃外站着一个人</h3>
      ${usesFirstNightScenes() && !v7FirstNight() ? '<p class="v6-scene-time">店门 · 00:17</p>' : ""}
      <p>${v7FirstNight() ? "冷柜停了一下。玻璃上映出一个人，像是站在你身后。回头时，只有货架。再往窗外看，站台边已经多了一道人影。" : usesFirstNightScenes() ? "冷柜停了一下。玻璃上映着一个人，站在你身后。回头时，只有货架。再看玻璃，那人已经把手放在门外的把手上。" : state.exploration ? "玻璃门外的人低着头，拇指来回擦着胸前的工牌。那道半月形白痕和录像里的一样。她把脸抬起来，看着你站的地方。“今天轮到你了？”" : "店里的时钟突然跳到小票上的时间。门没有开，门铃却响了。玻璃上映出一个像你的轮廓；阿澄的伞还靠在门边。"}</p>
      <div class="visitor-choices">
        ${v7FirstNight() ? "" : '<button type="button" data-visitor-choice="open"><strong>开门问她要去哪儿</strong><span>手已经搭上了门把。</span></button>'}
        <button type="button" data-visitor-choice="wait"><strong>先守住门边的伞</strong><span>看看她会不会碰阿澄留下的伞。</span></button>
        ${cameraSeen ? `<button type="button" data-visitor-choice="verify"><strong>对照监控，再叫住她</strong><span>用线索册里留下的画面确认眼前所见</span></button>` : ""}
      </div></div>`;
    elements.customerScene.querySelectorAll("[data-visitor-choice]").forEach((button) => button.addEventListener("click", () => decideThirdVisitor(button.dataset.visitorChoice)));
  } else if (phase === "visitor-result") {
    const outcomes = {
      open: ["门开了，水迹却向外走", "你让门外的人自己说出目的。雨里没有人走进来，地上的水迹却从柜台往外延伸。", "门没有替你给出答案；你留下了那道倒着走的痕迹。"],
      wait: ["伞尖轻轻碰了一下门", "你守着阿澄的伞，没有立刻开门。影子替她扶正伞柄，随着末班车灯淡去。", "阿澄的伞仍朝着站牌。这一次，你知道是谁替它摆正。"],
      verify: ["监控先一步抬了手", "你对照监控叫住门外的人。画面里的影子比玻璃上的倒影早十七秒抬手。", "回应你的只有伞尖碰门的声音；监控记录已留在记忆册。"]
    };
    const [title, description, trace] = outcomes[experience.decision];
    const proof = v7FirstNight() && experience.decision === "verify" ? SceneManager.cameraProof(state.exploration) : "";
    elements.customerScene.innerHTML = `<div class="night-one-interaction visitor-result-interaction">
      <h3 tabindex="-1">${title}</h3>
      <p>${description}</p>
      ${proof ? `<div class="v7-bell-proof">${proof}<blockquote>回应你的只有伞尖碰门的声音。录像留在线索册里。</blockquote></div>` : `<blockquote>${trace}</blockquote>`}
      <button type="button" class="primary-button" id="continue-after-third-visitor">继续营业 · 接待赶路的人</button>
    </div>`;
    elements.customerScene.querySelector("#continue-after-third-visitor").addEventListener("click", continueAfterThirdVisitor);
  }
}

function nextStepGuidance(night = currentNight()) {
  if (state.finished) {
    return {
      action: "summary",
      title: "八夜已经走完，看看大家留下的回答",
      detail: "收据里记着五个人的结局，也可以从那里重看终章。",
      button: "查看收据与结局"
    };
  }
  if (state.nightClosed) {
    return {
      action: "summary",
      title: night.number === 1 ? "这一夜收好了，选一个下一站" : "今晚已经打烊，可以继续上路了",
      detail: night.number === 1
        ? "打开收据，在无眠车站和倒着走的夏天之间选一站；留下的东西会跟着店一起走。"
        : "打开今晚的收据，再按出发按钮去下一夜。",
      button: night.number === 1 ? "打开收据，选下一站" : "打开收据，前往下一夜"
    };
  }
  if (!state.introSeen) {
    return {
      action: "intro",
      title: "先开门，接待第一位客人",
      detail: "序章里会说明怎样开店。阅读和思考不耗时间，准备好后就开门。",
      button: "回到序章"
    };
  }
  if (state.pendingFeedback) {
    const feedback = state.pendingFeedback;
    const guestId = feedback.guestId || feedback.guest?.id;
    const guest = night.cast.find((entry) => entry.id === guestId);
    const name = guest?.name || feedback.guestName || feedback.guest?.name || "客人";
    return {
      action: "feedback",
      title: `听完${name}的回应`,
      detail: "选择已经记下；读完回应再继续，不会重复消耗时间。",
      button: "回到刚才的回应"
    };
  }
  const firstNightStep = firstNightGuidance();
  if (firstNightStep) return firstNightStep;
  if (state.flags.pendingInterlude && night.interlude && !state.interludesSeen.includes(night.number)) {
    return {
      action: "interlude",
      title: `先回应${night.interlude.title || "刚才发生的事"}`,
      detail: "柜台边还有一件事等你回应。读完后选一个做法，就能接着营业。",
      button: "看看刚才发生了什么"
    };
  }
  if (night.number === 8 && !state.flags.parcelOnCounter) {
    return {
      action: "task",
      title: "先把包裹放上柜台",
      detail: "这件小事不耗时间。让包裹有个能被看见的位置，再听五个人各自的回答。",
      button: "把包裹放上柜台"
    };
  }

  const guests = counterGuests();
  const guest = guests[0] || currentGuest();
  if (guest) {
    if (night.number === 1 && guest.id === "acheng-1") {
      return {
        action: "guest", guestId: guest.id,
        title: "先接待阿澄",
        detail: "暂时不用补货。先听她想要什么，再决定怎样把伞交给她；阅读和思考不耗时间。",
        button: "接待阿澄"
      };
    }
    if (night.number === 1 && guest.id === "commuter-1") {
      return {
        action: "guest", guestId: guest.id,
        title: "给赶路的人递一罐咖啡",
        detail: "客人把硬币放好了。这笔交易不耗营业时间。",
        button: "接待赶路的人"
      };
    }
    if (night.number === 1 && guest.id === "shen-1") {
      return {
        action: "guest", guestId: guest.id,
        title: "接待沈伯，听听他为什么要两罐咖啡",
        detail: "选择怎样把咖啡交给他，再读完他的回应。之后就可以打烊，留下一件今晚的东西。",
        button: "接待沈伯"
      };
    }
    return {
      action: "guest", guestId: guest.id,
      title: guests.length > 1 ? "柜台前来了两位客人" : `${guest.name}在柜台前`,
      detail: guests.length > 1
        ? `${guests[1].name}也在柜台前。可以先接这一位，也可以在柜台选另一位；先后顺序会改变他们说的话。`
        : guest.mode === "quick"
          ? "这是一笔不耗时间的普通交易。完成后，下一位客人就会来到柜台。"
          : "听完这位客人的话，选择一个回应，再看看这件东西对 TA 有什么意义。阅读和思考不耗时间。",
      button: `接待${guest.name}`
    };
  }

  const requirement = nightPassRequirement(night);
  const task = night.task;
  const taskDone = task?.flagsOn?.some((flag) => state.flags[flag]);
  if (!requirement.met && task && !taskDone && (state.time > 0 || task.free)) {
    return {
      action: "task",
      title: task.name,
      detail: `客人已经接待完了。再做这件小事，${requirement.channel}就能给出通往下一夜的车票；然后打烊。`,
      button: task.name
    };
  }
  return {
    action: "closing",
    title: night.number === 8 ? "决定包裹的去处" : "打烊，决定今晚留下什么",
    detail: night.number === 1
      ? "挑一件今晚想记住的事留下。打烊后会出现两个下一站；留下的东西会影响重逢时的话。"
      : !requirement.met && night.number < 8
        ? "今晚的上车条件还没达成。打烊后仍能继续故事，无票漂流会少 ¥5。"
        : night.number === 8
          ? "这一夜可以收好了。拆开包裹或重新封好，都会让这一段夜路走到结尾。"
          : "柜台已经安静下来。选一件今晚的东西留下，再从收据出发去下一夜。",
    button: night.number === 8 ? "决定包裹的去处" : "打烊，留下今晚的事"
  };
}

function renderGuidance() {
  const title = document.querySelector("#next-step-title");
  const detail = document.querySelector("#next-step-detail");
  const button = document.querySelector("#next-step-button");
  if (!title || !detail || !button) {
    return;
  }
  const step = nextStepGuidance();
  title.textContent = step.title;
  detail.textContent = step.detail;
  button.textContent = step.button;
  button.dataset.guidanceAction = step.action;
}

function performGuidedStep() {
  const step = nextStepGuidance();
  if (step.action === "summary") {
    showSummary();
  } else if (step.action === "intro") {
    openIntroDialog();
  } else if (step.action === "feedback") {
    restorePendingFeedback();
  } else if (step.action === "first-night") {
    focusFirstNightScene();
  } else if (step.action === "interlude") {
    openInterlude();
  } else if (step.action === "task") {
    performTask(currentNight().task);
  } else if (step.action === "guest") {
    const guest = counterGuests().find((entry) => entry.id === step.guestId) || currentGuest();
    if (guest) {
      openGuestFlow(guest);
    }
  } else {
    openClosingDialog();
  }
}

function firstNightSubtitle(night) {
  if (night.number !== 1) {
    return night.subtitle;
  }
  const opening = {
    sale: "先替客人完成一笔普通交易。柜台会告诉你今晚该注意什么。",
    receipt: "小票上多了一行字。先把它看清楚，再接待门边的人。",
    acheng: "阿澄还站在门边。听听她为什么把伞留下。",
    investigate: "阿澄走后，店里有三处异常。点物件找线索。",
    anomaly: "收银机自己亮了。屏幕上的商品没有出现在货架上。",
    "anomaly-result": "你已处理这笔异常交易。收好记录，看看门外的变化。",
    visitor: "门铃第三次响起。先想想刚才查到的东西。",
    "visitor-result": "刚才的决定留下了痕迹。读完这一幕，再继续营业。"
  };
  if (opening[firstNightPhase()]) return opening[firstNightPhase()];
  if (state.flags.prologueListenedAtDoor) {
    return "你已经听见门外有人。今晚先听清他们为什么留下。";
  }
  if (state.flags.prologueObservedShelf) {
    return "三件旧货会变成三个人的答案；先看他们怎样把东西带出原有用途。";
  }
  if (state.flags.prologueCheckedHands) {
    return "身体记得怎样开店；第一夜要弄明白，这间店为什么把你留下。";
  }
  return night.subtitle;
}

function awardPassTicket() {
  const night = currentNight();
  if (night.number === 8) {
    return false;
  }
  const requirement = nightPassRequirement(night);
  state.awardedTicketNights ||= [];
  if (!requirement.met || state.awardedTicketNights.includes(night.number)) {
    return false;
  }
  state.awardedTicketNights.push(night.number);
  state.tickets += 1;
  addMemory(`通行条件已达成。${requirement.channel}给了你一张通往下一夜的车票。`);
  return true;
}

function introduceLocalStock(night = currentNight()) {
  Object.entries(night.localStock || {}).forEach(([key, amount]) => {
    if (!state.introducedProducts.includes(key)) {
      state.stock[key] = Math.max(state.stock[key] || 0, amount);
      state.introducedProducts.push(key);
    }
  });
}

function currentGuest() {
  if (state.nightClosed || state.finished || state.stage === "end") {
    return null;
  }
  return currentNight().cast.find((guest) => guest.id === state.stage) || null;
}

function counterPair(night = currentNight()) {
  if (!night.simultaneous) {
    return [];
  }
  return night.cast.filter((guest) => guest.mode !== "quick").slice(0, 2);
}

function counterGuests() {
  const night = currentNight();
  if (state.nightClosed || state.finished || state.stage === "end") {
    return [];
  }
  if (night.simultaneous && !state.nightClosed && !state.finished) {
    const waiting = counterPair(night).filter((guest) => !state.served[guest.id]);
    if (waiting.length > 0) {
      return waiting;
    }
  }
  const guest = currentGuest();
  return guest ? [guest] : [];
}

function guestLine(guest) {
  if (guest.id === "shen-1" && state.flags.doorUmbrella) {
    return "他把两罐咖啡放好，又看了一眼门边那把透明雨伞。“也有人在等啊。”";
  }
  const pair = counterPair();
  const partnerServed = pair.some((partner) => partner.id !== guest.id && state.served[partner.id]);
  const line = partnerServed && guest.waitedLine ? guest.waitedLine : guest.line;
  if (currentNight().number === 3) {
    const witness = state.route === "station" ? "clerk-2" : "acheng-3";
    const echo = {
      open: "“刚才门外有脚步，听着像从店里走出去的。你看见人了吗？”",
      wait: state.route === "station" ? "“车都晚了，我给晚到的人留了一会儿门。”" : "她看了眼放伞的地方：“我记得你等过。今天我自己拿走。”",
      verify: state.route === "station" ? "她把空白站牌推近了些。背面的小钟比店里的快十七秒。" : "她指向店钟：“刚刚倒过去十七秒。你上一次也看到了？”"
    }[state.firstNightExperience.decision];
    const mealEcho = guest.id === "xiaoman-2" && state.flags.xiaomanHotMeal
      ? "她把筷子放在盒盖上。“上次是你陪我吃的，这次我给你留一半。”" : "";
    const breakEcho = guest.id === "clerk-2" && state.flags.clerkPaidBreak
      ? "她进门就把凳子拉出来。“上次坐过一次，今天知道放哪儿了。”" : "";
    return [line, guest.id === witness ? echo : "", mealEcho, breakEcho].filter(Boolean).join(" ");
  }
  if (currentNight().number !== 2 || currentNight().cast[0].id !== guest.id) return line;
  const echo = {
    open: "进门前，她避开一道朝店外延伸的水迹。",
    wait: "她在门边看了眼伞尖留下的干痕。",
    verify: "她看见收银台压着的 00:17 静帧，话说到一半停了。"
  }[state.firstNightExperience.decision];
  const stationGift = state.flags.stationCoffeeGift ? "柜台边多了张纸条：「咖啡收到了。喝完都暖和了，谢谢。」" : "";
  return [line, echo, stationGift].filter(Boolean).join(" ");
}

const NIGHT_TWO_TRACES = {
  open: { label: "倒着延伸的水迹", text: "昨夜开门后留下的水迹，仍从收银台朝门外延伸。换了一个世界，它也没有干。" },
  wait: { label: "伞尖的干痕", text: "阿澄的伞尖在门边留下一圈干痕。雨已经停了，那圈痕还在。" },
  verify: { label: "00:17 的静帧", text: "监控室门缝多了一张静帧：00:17，胸牌 07 的白痕比昨夜更清楚。背面写着「交给下一班」。" }
};

const NIGHT_FOUR_TRACES = {
  open: "第二盏灯照见箱子旁的湿脚印。和雾港那晚一样，脚尖全部朝着店外。",
  wait: "桌腿旁有个干净的小圆圈，刚好容得下阿澄那把伞的伞尖。",
  verify: "箱子下面压着一页交接记录。两栏的时间差十七秒，签名的一角已经被雨泡烂了。"
};

function inspectNightTwoTrace() {
  if (currentNight().number !== 2 || state.nightClosed || state.flags.doorTraceRead) return;
  const trace = NIGHT_TWO_TRACES[state.firstNightExperience.decision];
  if (!trace) return;
  state.flags.doorTraceRead = true;
  addMemory(trace.text);
  playSfx("page");
  commit();
  showToast(trace.text);
}

function clockLabel() {
  const night = currentNight();
  if (night.number === 1 && (state.flags.recognizedBadge || (state.flags.firstSaleDone && ["visitor", "visitor-result", "done"].includes(state.firstNightExperience.phase)))) {
    return "00:17";
  }
  const [startHour, startMinute] = night.clockStart.split(":").map(Number);
  const totalMinutes = startHour * 60 + startMinute + (SHIFT_LENGTH - state.time) * 10;
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`; /* taste-skill-ignore numbering */
}

function addMemory(text) {
  state.memories.push({
    text,
    time: clockLabel(),
    night: currentNight().number,
    place: currentNight().place
  });
  pulseElement(elements.memoryCount);
  pulseElement(elements.memoryNavCount);
}

function pulseElement(element) {
  if (!element) {
    return;
  }
  element.classList.remove("is-pulsing");
  void element.offsetWidth;
  element.classList.add("is-pulsing");
  window.setTimeout(() => element.classList.remove("is-pulsing"), 480);
}

function addFlags(flagsOn = [], flagsOff = []) {
  flagsOn.forEach((flag) => {
    state.flags[flag] = true;
  });
  flagsOff.forEach((flag) => {
    state.flags[flag] = false;
  });
}

function spendTime(amount = 1) {
  state.time = Math.max(0, state.time - amount);
}

function addTransaction(transaction, customer) {
  if (!transaction) {
    return;
  }
  state.transactions.push({
    label: transaction.label,
    amount: Number(transaction.amount) || 0,
    customer,
    night: currentNight().number
  });
  pulseElement(elements.cash);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 2600);
}

function restockBlockedReason(key, amount = 1) {
  const product = products[key];
  if (!product) {
    return "没有这种商品";
  }
  if (product.restockable === false) {
    return "这件东西补不到";
  }
  if (state.nightClosed || state.finished) {
    return "已经打烊";
  }
  if (state.stock[key] + amount > 9) {
    return amount === 1 ? "库存已满" : "库房放不下这么多";
  }
  if (usesFirstNightScenes() && firstNightPhase() === "acheng" && state.time - amount <= 1) {
    return "留一格整理货架";
  }
  if (state.time < amount) {
    return amount === 1 ? "今晚没有时间了" : `只剩 ${state.time} 格时间`;
  }
  if (state.cash < product.cost * amount) {
    return amount === 1 ? "现金不足" : `现金不够补 ${amount} 件`;
  }
  return "";
}

function render() {
  const firstNightActive = ["opening", "sale", "receipt", "acheng", "shelf", "investigate", "anomaly", "anomaly-result", "visitor", "visitor-result"].includes(firstNightPhase());
  document.body.classList.toggle("first-night-active", firstNightActive);
  const phase = firstNightPhase();
  const doorFocus = v7FirstNight() && !exploringShop() && ["visitor", "visitor-result"].includes(phase);
  const slice = v7FirstNight() && ["opening", "sale", "receipt", "acheng"].includes(phase);
  document.body.classList.toggle("v7-door-focus", doorFocus);
  document.body.classList.toggle("v6-first-night", usesFirstNightScenes());
  document.body.classList.toggle("v7-first-night", slice || doorFocus);
  document.body.dataset.firstNightPhase = phase;
  document.querySelector(".v7-topbar").hidden = !slice;
  document.querySelector("#v7-clock").textContent = clockLabel();
  document.querySelector("#chapter-replay-active").hidden = !chapterReplay;
  const mood = usesFirstNightScenes() && exploringShop() && state.exploration.scene === "cctv" ? "camera" : firstNightPhase();
  window.GameAudio?.setShopMood(usesFirstNightScenes() ? mood : "normal");
  const closingButton = document.querySelector("#open-closing");
  closingButton.disabled = firstNightActive;
  closingButton.textContent = firstNightActive ? "先完成柜台前的事" : "准备打烊";
  renderShell();
  renderShift();
  renderShelf();
  renderCustomer();
  renderTasks();
  renderMemoryPreview();
  renderCharacterCount();
  renderGuidance();
  renderExploration();
  document.body.classList.toggle("is-finished", state.finished);
  document.body.classList.toggle("is-night-closed", state.nightClosed);
}

function renderShell() {
  const night = currentNight();
  const route = currentRoute();
  const nightLabel = `第 ${night.number} 夜 · ${night.place}`;

  document.title = `世界尽头的便利店 · 第 ${night.number} 夜`;
  elements.pageTitle.textContent = night.title;
  elements.pageSubtitle.textContent = firstNightSubtitle(night);
  elements.topbarScope.textContent = night.scope;
  elements.explorationClock.textContent = elements.explorationClock.dateTime = clockLabel();
  elements.sideNight.textContent = nightLabel;
  elements.sideNightDetail.textContent = `${night.weather}，${clockLabel()}`;
  elements.navTitle.textContent = `世界尽头的便利店 · 第 ${night.number} 夜`;
  elements.shopPlace.textContent = night.windowTitle;
  elements.shopWeather.textContent = night.weather;
  elements.shopInterior.dataset.art = locationArtForNight(night);
  if (elements.titleScreen.hidden) preloadShiftArt(night);
  const focusScene = ["sale", "receipt", "acheng", "shelf", "investigate", "anomaly", "anomaly-result", "visitor", "visitor-result"].includes(firstNightPhase());
  document.querySelector("#shop-title").textContent = focusScene ? "柜台与店门" : "店里的东西";
  document.querySelector(".shop-panel .panel-head p").textContent = focusScene
    ? "点画面中的物品，查清今晚第三次门铃。"
    : "点一件东西，看看它今晚能变成什么。";
  elements.closingTitle.textContent = night.closingTitle;
  elements.closingIntro.textContent = night.closingIntro;
  elements.goalProgress.textContent = night.number === 8
    ? "第一班车今夜到站"
    : `离第一班车还有 ${8 - night.number} 夜`;
  elements.goalRoute.textContent = state.finished
    ? "包裹已经找到去处"
    : `这一夜：${storyObjective(night)}`;

  if (state.finished) {
    elements.routeNavLabel.textContent = "首章终点";
    elements.routeNavNote.textContent = "已经抵达";
    elements.mobileRouteNav.textContent = "首章终点 · 已经抵达";
  } else if (route) {
    elements.routeNavLabel.textContent = route.name;
    elements.routeNavNote.textContent = `第 ${night.number} / 8 夜`;
    elements.mobileRouteNav.textContent = `路线：${route.name}`;
  } else {
    elements.routeNavLabel.textContent = "明日路线";
    elements.routeNavNote.textContent = state.nightClosed ? "打烊后可选" : "打烊后";
    elements.mobileRouteNav.textContent = "明日路线 · 打烊后";
  }
}

function locationArtForNight(night = currentNight()) {
  const place = night.place || "";
  if (place.includes("无眠车站")) return "station";
  if (place.includes("倒着走的夏天")) return "summer";
  if (place.includes("无名公路")) return "road";
  if (night.id === "vending-tunnel" || place.includes("自动售货机隧道")) return "tunnel";
  return "store";
}

function sceneArtForStep(scene, night = currentNight()) {
  const rememberedPlaces = { shen: "station", clerk: "station", xiaoman: "summer", traveler: "road" };
  if (rememberedPlaces[scene]) return rememberedPlaces[scene];
  const location = locationArtForNight(night);
  if (scene === "counter") return location === "summer" ? "summer" : "store";
  if (scene === "rain" || scene === "door") return location === "store" ? "road" : location;
  return location;
}

function backdropPath(art, dialogue = false) {
  const variant = dialogue && window.matchMedia("(max-width: 640px)").matches ? "portrait" : "wide";
  return `assets/scenes/${art}-${variant}.jpg`;
}

function portraitPath(id) {
  return id && id !== "generic" ? `assets/characters/${id}.png` : "";
}

function preloadNightOpeningArt(night) {
  const artwork = [backdropPath(sceneArtForStep("rain", night), true), backdropPath(locationArtForNight(night))];
  if (night.number === 1) artwork.push(
    "assets/night-one/scenery/checkout.webp", "assets/night-one/props/register.webp",
    "assets/night-one/props/umbrella.webp", "assets/night-one/props/coffee.webp", "assets/night-one/props/paper-bag.webp"
  );
  SceneManager.preloadArt(artwork);
}

function preloadShiftArt(night) {
  const artwork = [];
  if (v7FirstNight() && firstNightPhase() === "acheng") artwork.push("assets/scenes/ex-door.jpg");
  const laterGuest = night.cast.find(guest => guest.id !== state.stage && !state.served[guest.id]);
  if (!state.nightClosed && laterGuest) artwork.push(portraitPath(portraitIdForName(laterGuest.name)));
  if (night.number === 1) {
    const phase = firstNightPhase();
    if (phase === "sale" || phase === "receipt") {
      artwork.push(backdropPath("store", true), portraitPath("acheng"));
      if (v7FirstNight()) artwork.push(
        "assets/night-one/props/scanner.webp", "assets/night-one/props/drawer.webp",
        "assets/night-one/props/cash.webp", "assets/night-one/scenery/entry.webp",
        "assets/night-one/controls/keycap.png", "assets/night-one/controls/keycap-pressed.png",
        "assets/night-one/characters/acheng.webp", "assets/night-one/props/umbrella-detail.webp"
      );
    }
    if (phase === "acheng") {
      SceneManager.prepareRooms(["overview", "shelf"]);
      if (v7FirstNight()) artwork.push(
        "assets/night-one/scenery/shelf.webp", "assets/night-one/props/lunchbox.webp"
      );
    }
    if (phase === "investigate") {
      if (v7FirstNight()) artwork.push(
        "assets/night-one/scenery/station.jpg", "assets/night-one/scenery/room.webp",
        "assets/night-one/characters/door-figure.webp", "assets/night-one/paper/notebook-open.webp"
      );
      else artwork.push("assets/scenes/third-visitor-wide.jpg");
    }
  }
  if (state.route && state.nightIndex < 7) {
    const nextNight = nightAtIndex(state.nightIndex + 1);
    artwork.push(backdropPath(sceneArtForStep("rain", nextNight), true));
  }
  SceneManager.preloadArt(artwork.filter(Boolean));
}

function preloadNextStoryArt(steps, index, fallbackScene) {
  const current = steps[index];
  const currentArt = sceneArtForStep(current.scene || fallbackScene);
  const currentPortrait = current.character ? current.portrait || portraitIdForName(current.speaker) : "";
  const upcoming = steps.slice(index + 1);
  const nextArt = upcoming.find(step => sceneArtForStep(step.scene || fallbackScene) !== currentArt);
  const nextPortrait = upcoming.find(step => {
    const portrait = step.character ? step.portrait || portraitIdForName(step.speaker) : "";
    return portrait && portrait !== "generic" && portrait !== currentPortrait;
  });
  const artwork = [];
  if (nextArt) artwork.push(backdropPath(sceneArtForStep(nextArt.scene || fallbackScene), true));
  if (nextPortrait) artwork.push(portraitPath(nextPortrait.portrait || portraitIdForName(nextPortrait.speaker)));
  SceneManager.preloadArt(artwork);
}

function renderShift() {
  elements.timeLamps.replaceChildren();
  for (let index = 0; index < SHIFT_LENGTH; index += 1) {
    const lamp = document.createElement("span");
    const isCurrent = state.time > 0 && index === state.time - 1;
    lamp.className = `time-lamp${index >= state.time ? " is-off" : ""}${isCurrent ? " is-current" : ""}`;
    elements.timeLamps.append(lamp);
  }
  elements.nightProgressFill.style.width = `${(state.time / SHIFT_LENGTH) * 100}%`;

  elements.timeLamps.setAttribute("aria-label", `剩余 ${state.time} 个营业时间格`);
  elements.timeCopy.textContent = `${state.time} 件事`;
  elements.cash.textContent = state.cash;
  elements.tickets.textContent = state.tickets;
  const ticketRequirement = nightPassRequirement();
  elements.ticketHint.textContent = state.tickets > 0
    ? `还能再坐 ${state.tickets} 次车`
    : currentNight().number === 8
      ? "已经抵达首章终点"
      : ticketRequirement.met
        ? "通行条件已达成，打烊后会得到车票"
        : "完成今晚的上车条件，旧票机才会吐出车票";
  elements.memoryCount.textContent = state.memories.length;
  elements.memoryNavCount.textContent = state.memories.length;
  elements.counterClock.textContent = clockLabel();

  const counterIsQuiet = state.stage === "end";
  const isClosed = state.nightClosed || state.finished;
  elements.shopStatus.textContent = isClosed
    ? "已经打烊"
    : counterIsQuiet
      ? "等候打烊"
      : "营业中";
  elements.shopStatus.classList.toggle("is-closed", isClosed || counterIsQuiet);
  elements.topbarStatus.textContent = isClosed
    ? "今夜已打烊"
    : counterIsQuiet
      ? "准备打烊"
      : state.time <= 0
        ? "柜台收尾中"
        : "正在营业";
}

function renderShelf() {
  elements.shelfGrid.replaceChildren();
  const productKeys = [...(currentNight().shelf || fallbackShelf)];
  while (productKeys.length < 6) {
    productKeys.push(null);
  }

  productKeys.forEach((key) => {
    if (!key) {
      const empty = document.createElement("div");
      empty.className = "shelf-item is-empty";
      empty.setAttribute("aria-hidden", "true");
      empty.innerHTML = `
        <span class="empty-slot-line"></span>
        <span class="empty-slot-copy">空位</span>
        <span class="empty-slot-hint">可补货</span>
      `;
      elements.shelfGrid.append(empty);
      return;
    }

    const product = products[key];
    const stock = state.stock[key];
    const blockedReason = restockBlockedReason(key);
    const priceLabel = product.price > 0 ? `¥${product.price}` : "不标价";
    const item = document.createElement("article");
    item.className = "shelf-item";
    item.dataset.product = key;
    if (key === "lunchbox" && state.flags.featuredLunchbox) {
      item.classList.add("is-featured");
    }
    if (stock <= 0) {
      item.classList.add("is-sold-out");
    }
    item.innerHTML = `
      <button class="shelf-main" type="button" aria-label="查看${product.name}，还剩 ${stock} 件">
        <span class="product-topline">
          <span class="product-icon">${product.icon}</span>
          <span class="product-stock">${stock > 0 ? `剩 ${stock}` : "售完"}</span>
        </span>
        <span>
          <span class="product-name">${product.name}</span>
          <span class="product-meta">
            <span>${key === "lunchbox" && state.flags.featuredLunchbox ? "柜台旁" : "货架"}</span>
            <span class="num">${priceLabel}</span>
          </span>
        </span>
      </button>
      <span class="shelf-actions">
        <button class="shelf-action" type="button" data-shelf-action="details">说明</button>
        <button
          class="shelf-action shelf-restock"
          type="button"
          data-shelf-action="restock"
          title="${blockedReason || `补进一件${product.name}，消耗 1 格时间`}"
          ${blockedReason ? "disabled" : ""}
        >${blockedReason || `补 +1 · ¥${product.cost}`}</button>
      </span>
    `;
    item.querySelector('[data-shelf-action="details"]').addEventListener("click", () => openItemDialog(key));
    item.querySelector(".shelf-main").addEventListener("click", () => openItemDialog(key));
    item.querySelector('[data-shelf-action="restock"]').addEventListener("click", () => restockProduct(key));
    elements.shelfGrid.append(item);
  });
}

function openGuestFlow(guest) {
  if (state.pendingFeedback) {
    restorePendingFeedback();
    return;
  }
  document.querySelector("#trade-dialog").classList.remove("has-feedback");
  if (currentNight().simultaneous && state.stage !== guest.id) {
    state.stage = guest.id;
  }
  if (guest.mode === "quick") {
    reopenGuestFlow(guest);
  } else if (guest.mode === "special") {
    openSpecialDialog(guest);
  } else {
    openTradeDialog(guest);
  }
}

function renderCustomer() {
  if (["opening", "sale", "receipt", "investigate", "anomaly", "anomaly-result", "visitor", "visitor-result"].includes(firstNightPhase())) {
    renderCounterStage([]);
    renderFirstNightScene();
    return;
  }
  const achengVisit = v7FirstNight() && firstNightPhase() === "acheng";
  const finishingUmbrella = achengVisit && state.pendingFeedback?.guestId === "acheng-1";
  const guests = finishingUmbrella ? [CONTENT.firstNight.cast[0]] : counterGuests();
  renderCounterStage(guests);
  elements.customerScene.replaceChildren();
  elements.customerActions.replaceChildren();

  if (guests.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-counter";
    const isClosed = state.nightClosed || state.finished;
    empty.innerHTML = `
      <span class="empty-slot-line"></span>
      <h3>${isClosed ? `第 ${currentNight().number} 夜已经结束` : "柜台安静下来"}</h3>
      <p>${isClosed
        ? "收据和没说完的话都收好了。"
        : state.time > 0
          ? "外面还有声音。可以补货、做一件小事，也可以准备打烊。"
          : "六件事都用完了。今晚不会再有新的客人进来，准备好时再打烊。"}</p>
    `;
    elements.customerScene.append(empty);
    return;
  }

  if (guests.length === 1) {
    const guest = guests[0];
    const person = document.createElement("div");
    person.className = "customer-person";
    person.innerHTML = `
      ${portraitSvg(guest.name, "customer-portrait")}
      <div class="customer-person-copy">
        <h3></h3>
        <p class="customer-arrival"></p>
      </div>
    `;
    person.querySelector("h3").textContent = guest.name;
    person.querySelector(".customer-arrival").textContent = guest.arrival;

    const line = document.createElement("p");
    line.className = "customer-line";
    if (finishingUmbrella) {
      const { umbrellaDeal, umbrellaInteraction } = state.firstNightExperience;
      line.textContent = V7_UMBRELLA_DEALS[umbrellaDeal]?.quote || V7_UMBRELLA_REPLIES[umbrellaInteraction]?.quote
        || "“这把伞……能先放在这儿吗？”";
    } else {
      line.textContent = achengVisit ? "“老板，透明的那把多少钱？”" : guestLine(guest);
    }

    const note = document.createElement("p");
    note.className = "customer-note";
    note.textContent = guest.note;

    elements.customerScene.append(person, line);
    if (!achengVisit) elements.customerScene.append(note);

    const action = document.createElement("button");
    action.type = "button";
    action.className = "primary-button";
    if (finishingUmbrella) {
      action.textContent = state.firstNightExperience.umbrellaInteraction ? "看看门边" : "听阿澄说完";
      action.addEventListener("click", restorePendingFeedback);
      elements.customerActions.append(action);
      return;
    }
    action.textContent = usesFirstNightScenes() && guest.id === "commuter-1" ? "拿咖啡" : guest.action;
    action.addEventListener("click", () => openGuestFlow(guest));

    const cost = document.createElement("span");
    cost.className = "action-cost";
    if (state.time <= 0 && guest.mode !== "quick") {
      cost.textContent = "时间已用完；只剩柜台前这一位可以收尾，后面的人不会再来";
    } else if (state.stock[guest.product] < (guest.quantity || 1) && guest.mode !== "special") {
      cost.textContent = `${products[guest.product].name}库存不够，点开后可在柜台补货`;
    } else {
      cost.textContent = guest.cost;
    }

    elements.customerActions.append(action, cost);
    return;
  }

  const hint = document.createElement("p");
  hint.className = "customer-pair-hint";
  hint.textContent = "两个人同时站在柜台前。先接待谁，另一个人的话会变。";

  const pair = document.createElement("div");
  pair.className = "customer-pair";
  guests.forEach((guest) => {
    const card = document.createElement("section");
    card.className = "counter-person";

    const portrait = document.createElement("div");
    portrait.innerHTML = portraitSvg(guest.name, "counter-person-portrait");

    const name = document.createElement("h3");
    name.textContent = guest.name;

    const arrival = document.createElement("p");
    arrival.className = "customer-arrival";
    arrival.textContent = guest.arrival;

    const line = document.createElement("p");
    line.className = "customer-line";
    line.textContent = guestLine(guest);

    const note = document.createElement("p");
    note.className = "customer-note";
    note.textContent = guest.note;

    const action = document.createElement("button");
    action.type = "button";
    action.className = "primary-button";
    action.textContent = guest.action;
    action.addEventListener("click", () => openGuestFlow(guest));

    card.append(portrait.firstElementChild, name, arrival, line, note, action);
    pair.append(card);
  });

  elements.customerScene.append(hint, pair);
  const pairCost = document.createElement("span");
  pairCost.className = "action-cost";
  pairCost.textContent = state.time <= 0
    ? "时间已用完；只能收尾其中一位，另一位今晚不会再来"
    : "接待其中一位 · 各花 1 个营业时间格";
  elements.customerActions.append(pairCost);
}

function renderCounterStage(guests) {
  const stage = elements.counterStage;
  const flow = firstNightPhase();
  const experience = state.firstNightExperience;
  const signature = `${currentNight().number}:${flow}:${experience.rules}:${experience.receiptRead}:${experience.registerOpen}:${experience.tenderReceived}:${experience.decision}:${experience.scanned.join(",")}:${experience.clues.join(",")}:${guests.map((guest) => guest.id).join(",")}:${state.flags.doorTraceRead ? 1 : 0}`;
  if (stage.dataset.guests === signature) return;
  stage.dataset.guests = signature;
  stage.dataset.flow = flow;
  stage.dataset.count = String(guests.length);
  const v7Checkout = v7FirstNight() && (flow === "sale" || flow === "receipt");
  const v7Arrival = v7FirstNight() && flow === "acheng";
  const figures = guests.map((guest) => `
    <div class="counter-stage-figure">${v7Arrival && guest.id === "acheng-1"
      ? '<img class="night-one-acheng" src="assets/night-one/characters/acheng.webp" alt="阿澄">'
      : portraitSvg(guest.name, "counter-stage-portrait")}</div>
  `).join("");
  const product = guests.length === 1 ? products[guests[0].product] : null;
  const flowCaptions = {
    sale: "第一笔交易 · 先把柜台上的商品逐一扫码",
    receipt: state.exploration && !usesFirstNightScenes() ? "第一笔交易 · 核对今晚的小票" : "收银机吐出一张来自明天的小票",
    investigate: "阿澄走后 · 雨声盖住了第三次门铃",
    anomaly: "这笔交易没有人把商品放到柜台上",
    "anomaly-result": "收银机仍保存着刚才的决定",
    visitor: "00:17 · 门外的人还没有进来",
    "visitor-result": "第三次门铃留下了什么"
  };
  const caption = flowCaptions[flow] || (guests.length === 1
    ? `${guests[0].name} · ${product?.name || "来到柜台前"}`
    : guests.length > 1 ? "两个人同时站在柜台前" : "灯还亮着，包裹仍在柜台下");
  const doorFocus = v7FirstNight() && ["visitor", "visitor-result"].includes(flow);
  const bellChoice = doorFocus && flow === "visitor-result" ? experience.decision : "";
  const registerClosed = usesFirstNightScenes() && flow === "sale" && !experience.registerOpen;
  const hotspots = registerClosed
    ? '<button type="button" class="scene-hotspot scene-register" data-v6-register><strong>收银机</strong></button>'
    : flow === "sale"
    ? FIRST_SALE_ITEMS.filter((item) => !experience.scanned.includes(item.id)).map((item) => `
      <button type="button" class="scene-hotspot scene-sale-${item.id}" data-scene-scan="${item.id}"
        ${v7Checkout ? `data-first-scan="${item.id}"` : ""} aria-label="扫码${item.name} · ¥${item.price}">
        ${v7Checkout ? `<img class="night-one-sale-prop" src="${v7SaleProp(item)}" draggable="false" alt="">` : `<span>${item.mark}</span>`}
        <strong>${item.name} · ¥${item.price}</strong>
      </button>`).join("")
    : flow === "receipt"
      ? v7Checkout
        ? experience.receiptRead ? "" : `<button type="button" class="scene-hotspot scene-receipt" id="inspect-first-receipt" data-scene-receipt="true">
          <span class="night-one-receipt-slot" aria-hidden="true"><i class="night-one-receipt-paper"></i></span><strong>拿起小票</strong>
        </button>`
        : '<button type="button" class="scene-hotspot scene-receipt" data-scene-receipt="true"><span>▤</span><strong>拿起小票</strong></button>'
      : flow === "investigate"
        ? Object.entries(FIRST_NIGHT_CLUES).filter(([, clue]) => clue.symbol).map(([id, clue]) => `<button type="button" class="scene-hotspot scene-clue-${id} ${experience.clues.includes(id) ? "is-found" : ""}" data-scene-clue="${id}"><span>${clue.symbol}</span><strong>${clue.name}</strong></button>`).join("")
        : flow === "anomaly" || flow === "anomaly-result"
          ? `<button type="button" class="scene-hotspot scene-register" data-scene-register="true"><span>▤</span><strong>查看收银机</strong></button>`
        : flow === "visitor" && !doorFocus
          ? `<button type="button" class="scene-hotspot scene-door" data-scene-door="true"><span>◇</span><strong>回应门外的人</strong></button>`
          : currentNight().number === 2 && !state.flags.doorTraceRead && NIGHT_TWO_TRACES[experience.decision]
            ? `<button type="button" class="scene-hotspot scene-night-two-trace" data-night-two-trace="true"><span>⌕</span><strong>${NIGHT_TWO_TRACES[experience.decision].label}</strong></button>`
            : "";
  stage.innerHTML = `
    <div class="counter-stage-figures">${figures}</div>
    ${v7Checkout ? v7CheckoutFixtures(flow, experience) : ""}
    ${doorFocus ? `<div class="v7-bell-station" data-bell-choice="${bellChoice}"${flow === "visitor" ? ' role="group" aria-label="玻璃门与公交站" tabindex="-1"' : ' aria-hidden="true"'}>
      ${flow === "visitor" ? '<img class="v7-bell-figure" src="assets/night-one/characters/door-figure.webp" alt="">' : ""}
      ${flow === "visitor" ? '<button type="button" class="v7-bell-handle" data-visitor-choice="open" aria-label="开门问她要去哪儿"><span>开门</span></button>' : ""}
      ${bellChoice === "open" ? '<div class="v7-bell-door-light"></div><div class="v7-bell-water"><i></i><i></i><i></i><i></i></div>' : ""}
      ${bellChoice === "wait" ? `<div class="v7-bell-umbrella">${SceneManager.placedUmbrella(experience.umbrellaInteraction || "ask", experience.umbrellaCheckout === "verified")}</div>` : ""}
    </div><time class="v7-door-clock" datetime="00:17">00:17</time>` : ""}
    <div class="counter-stage-caption">${product && !flowCaptions[flow] ? `<span class="counter-stage-icon">${product.icon}</span>` : ""}<span>${caption}</span></div>
    ${hotspots}
  `;
  stage.querySelector(".v7-bell-handle")?.addEventListener("click", () => decideThirdVisitor("open"));
  const scanner = stage.querySelector(".night-one-scanner");
  stage.querySelectorAll("[data-scene-scan]").forEach((button) => bindFirstSaleItem(button, scanner));
  stage.querySelector("[data-v7-tender]")?.addEventListener("click", receiveFirstTender);
  stage.querySelector("[data-scene-receipt]")?.addEventListener("click", inspectFirstReceipt);
  stage.querySelectorAll("[data-scene-clue]").forEach((button) => button.addEventListener("click", () => inspectFirstNightClue(button.dataset.sceneClue)));
  stage.querySelector("[data-scene-register]")?.addEventListener("click", focusFirstNightScene);
  stage.querySelector("[data-scene-door]")?.addEventListener("click", focusFirstNightScene);
  stage.querySelector("[data-night-two-trace]")?.addEventListener("click", inspectNightTwoTrace);
  stage.querySelector("[data-v6-register]")?.addEventListener("click", openFirstRegister);
}

function renderTasks() {
  elements.taskList.replaceChildren();
  const task = currentNight().task;
  const done = task.flagsOn?.some((flag) => state.flags[flag]);
  const requirement = nightPassRequirement();
  const ticketEarned = ticketAwardedForNight(currentNight().number);
  const passCard = document.createElement("div");
  passCard.className = `pass-card${requirement.met ? " is-met" : ""}`;
  passCard.innerHTML = `
    <div class="pass-head">
      <strong>今晚怎样才能上车</strong>
      <span>${requirement.met ? "可以上车" : "还不能上车"}</span>
    </div>
    <p>${requirement.label}</p>
    <small>${requirement.detail}</small>
    <small class="pass-channel">${
      currentNight().number === 8
        ? requirement.channel
        : ticketEarned
          ? `已获得车票 · ${requirement.channel}`
          : requirement.met
            ? `打烊时，${requirement.channel}会吐出一张车票`
            : `做到之后，${requirement.channel}会吐出一张车票`
    }</small>
  `;
  elements.taskList.append(passCard);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "task-button";
  button.disabled = (state.time <= 0 && !task.free) || state.nightClosed || state.finished || done;
  button.innerHTML = `
    <span class="task-copy">
      <span class="task-name">${done ? task.doneLabel : task.name}</span>
      <span class="task-detail">${done ? task.doneDetail : task.detail}</span>
    </span>
    <span class="task-cost">${done ? "完成" : task.cost}</span>
  `;
  button.addEventListener("click", () => performTask(task));
  elements.taskList.append(button);

  const note = document.createElement("p");
  note.className = "task-note";
  note.textContent = "小事、客人留下的东西和商品的新用途，都会算进今晚的上车条件。";
  elements.taskList.append(note);
}

function renderMemoryPreview() {
  elements.memoryPreview.replaceChildren();
  if (state.memories.length === 0) {
    const empty = document.createElement("p");
    empty.className = "memory-empty";
    empty.textContent = "还没有。今晚的第一件事会被写在这里。";
    elements.memoryPreview.append(empty);
    return;
  }

  const list = document.createElement("ul");
  list.className = "memory-preview-list";
  state.memories.slice(-3).forEach((memory) => {
    const item = document.createElement("li");
    item.textContent = memory.text;
    list.append(item);
  });
  elements.memoryPreview.append(list);
}

function restockProduct(key, amount = 1) {
  const product = products[key];
  const quantity = Math.max(1, Math.floor(amount));
  const blockedReason = restockBlockedReason(key, quantity);
  if (blockedReason) {
    showToast(`${product?.name || "商品"}：${blockedReason}。`);
    return false;
  }

  spendTime(quantity);
  state.cash -= product.cost * quantity;
  state.stock[key] += quantity;
  state.suppliesCost += product.cost * quantity;
  unlockAchievement("first-restock");
  commit();
  showToast(`补进 ${quantity} 件${product.name}，还剩 ${state.stock[key]} 件。`);
  return true;
}

function guestStockShortage(guest) {
  if (!guest?.product) {
    return 0;
  }
  return Math.max(0, (guest.quantity || 1) - state.stock[guest.product]);
}

function reopenGuestFlow(guest) {
  if (guest.mode === "quick") {
    if (usesFirstNightScenes() && guest.id === "commuter-1") openCommuterCounter(guest);
    else serveQuickCustomer(guest);
  } else if (guest.mode === "special") {
    openSpecialDialog(guest);
  } else {
    openTradeDialog(guest);
  }
}

function openStockShortageDialog(guest) {
  if (!guest?.product || state.nightClosed || state.finished) {
    return;
  }

  const shortage = guestStockShortage(guest);
  if (shortage <= 0) {
    reopenGuestFlow(guest);
    return;
  }

  const product = products[guest.product];
  const quantity = guest.quantity || 1;
  const restockCost = product.cost * shortage;
  const blockedReason = restockBlockedReason(guest.product, shortage);
  const firstNightFallback = (guest.id === "acheng-1" && firstNightPhase() === "acheng") ||
    (usesFirstNightScenes() && ["commuter-1", "shen-1"].includes(guest.id));
  const dialog = document.querySelector("#trade-dialog");
  dialog.classList.remove("is-vn");
  document.querySelector("#trade-title").textContent = `柜台前：${guest.name}`;
  const body = document.querySelector("#trade-body");
  body.innerHTML = `
    <div class="trade-scene">
      <p>${guest.name}还站在柜台前，需要${quantity}件${product.name}。</p>
      <p>货架现在只有 ${state.stock[guest.product]} 件，还缺 ${shortage} 件。补齐后，刚才没做完的事可以直接接上。</p>
    </div>
    <div class="item-restock stock-shortage">
      <div>
        <strong>一次补足 ${shortage} 件${product.name}</strong>
        <span>进价 ¥${restockCost} · 消耗 ${shortage} 格时间</span>
      </div>
      <button
        class="primary-button"
        id="shortage-restock"
        type="button"
        ${blockedReason ? "disabled" : ""}
      >
        ${blockedReason ? blockedReason : `补足 · ¥${restockCost}`}
      </button>
    </div>
    <div class="trade-result-actions dialog-secondary-action">
      ${firstNightFallback ? '<button class="secondary-button" type="button" id="shortage-story">先和客人说一声</button>' : ""}
      <button class="text-button" type="button" id="shortage-cancel">先回柜台</button>
    </div>
  `;
  document.querySelector("#shortage-restock").addEventListener("click", () => {
    if (!restockProduct(guest.product, shortage)) {
      return;
    }
    if (guestStockShortage(guest) === 0) {
      if (guest.mode === "quick") {
        closeDialog(dialog);
      }
      reopenGuestFlow(guest);
    } else {
      openStockShortageDialog(guest);
    }
  });
  document.querySelector("#shortage-cancel").addEventListener("click", () => {
    closeDialog(dialog);
  });
  body.querySelector("#shortage-story")?.addEventListener("click", () => {
    if (state.stage !== guest.id || state.served[guest.id] || !guestStockShortage(guest)) return;
    const response = {
      "acheng-1": "“没事，我这把还撑得住。先在门边借个位置就好。”她用鞋尖把自己的旧伞转向站牌。",
      "commuter-1": "“来不及等了。下次吧。”他收回硬币，出门前还是替后面的人撑了一下门。",
      "shen-1": "“少一罐也行。我过来，本来也只是想看看那个位置还在不在。”他把凳子摆正。"
    }[guest.id];
    body.querySelector(".trade-scene").textContent = response;
    body.querySelector(".stock-shortage").remove();
    body.querySelector("#shortage-cancel").remove();
    const next = body.querySelector("#shortage-story");
    const finish = next.cloneNode();
    finish.textContent = "继续营业";
    next.replaceWith(finish);
    finish.addEventListener("click", () => {
      if (state.stage !== guest.id || state.served[guest.id]) return;
      state.served[guest.id] = true;
      addMemory(response);
      markCharacterMet(guest.name);
      if (guest.id === "acheng-1") state.flags.doorUmbrella = true;
      advanceStage();
      acknowledgeFeedback();
    });
    finish.focus();
  });
  openDialog(dialog);
}

function performTask(task) {
  if ((state.time <= 0 && !task.free) || state.nightClosed || state.finished) {
    return;
  }
  if (task.flagsOn?.some((flag) => state.flags[flag])) {
    return;
  }

  if (!task.free) {
    spendTime(1);
  }
  addFlags(task.flagsOn || [], task.flagsOff || []);
  addMemory(task.memory);
  commit();
  showToast(task.toast);
}

const commuterGift = {
  quote: "“那我替店里送过去。站台还有个人，手一直揣在袖口里。”",
  reaction: "他把自己的硬币拢回掌心，没打开咖啡，握着罐身出了门。",
  memory: "你没收赶路的人的钱。这罐咖啡由他带给站台上冻得缩手的人。"
};

function openCommuterCounter(guest) {
  if (state.stage !== guest.id || state.nightClosed || state.finished) return;
  if (guestStockShortage(guest)) {
    openStockShortageDialog(guest);
    return;
  }
  const dialog = document.querySelector("#trade-dialog");
  const body = document.querySelector("#trade-body");
  document.querySelector("#trade-title").textContent = "柜台前：赶路的人";
  body.innerHTML = guestVnShell(guest, `
    <div class="trade-scene"><p>“一罐咖啡。外头有位乘客冻得直搓手，我带过去。”</p></div>
    <div class="price-options counter-handoff">
      <button class="price-button" type="button" data-counter-coffee aria-label="把咖啡放到柜台">
        <span aria-hidden="true">${products.coffee.icon}</span><strong>把咖啡放到柜台</strong>
      </button>
      <p data-counter-ready role="status" hidden>他腾出一只手。六块钱还在台面上。</p>
      <button class="price-button" type="button" data-commuter-deal="normal" hidden>收 ¥6，把咖啡递给他</button>
      <button class="price-button" type="button" data-commuter-deal="station-gift" hidden>把零钱推回去，这罐店里请</button>
    </div><div id="trade-result"></div>`);
  dialog.classList.add("is-vn");
  const coffee = body.querySelector("[data-counter-coffee]");
  const options = [...body.querySelectorAll("[data-commuter-deal]")];
  coffee.addEventListener("click", () => {
    coffee.hidden = true;
    body.querySelector("[data-counter-ready]").hidden = false;
    for (const button of options) button.hidden = false;
    options[0].focus();
    playSfx("ui");
  }, { once: true });
  for (const button of options) {
    button.addEventListener("click", () => serveQuickCustomer(guest, button.dataset.commuterDeal));
  }
  body.querySelector("[data-vn-history]")?.addEventListener("click", openHistoryDialog);
  openDialog(dialog);
}

function serveQuickCustomer(guest, option = "normal") {
  if (state.stage !== guest.id || state.nightClosed || state.finished) {
    return;
  }

  const quantity = guest.quantity || 1;
  if (state.stock[guest.product] < quantity) {
    openStockShortageDialog(guest);
    playSfx("blocked");
    return;
  }

  const gifted = option === "station-gift" && usesFirstNightScenes() && guest.id === "commuter-1";
  const amount = gifted ? 0 : guest.amount;
  const response = gifted ? commuterGift : guest;
  playSfx(gifted ? "gift" : "coin");
  state.stock[guest.product] -= quantity;
  state.cash += amount;
  addTransaction(
    {
      label: `${products[guest.product].name} ×${quantity}`,
      amount
    },
    guest.name
  );
  state.served[guest.id] = true;
  if (currentNight().interlude && !state.interludesSeen.includes(currentNight().number)) {
    state.flags.pendingInterlude = true;
  }
  markCharacterMet(guest.name);
  if (gifted) state.flags.stationCoffeeGift = true;
  addMemory(response.memory);
  state.pendingFeedback = { night: currentNight().number, guestId: guest.id, kind: "quick", option: gifted ? "station-gift" : "normal" };
  if (response.quote) logVnLine(guest.name, response.quote, currentNight().place);
  if (response.reaction) logVnLine("旁白", response.reaction, currentNight().place);
  advanceStage();
  unlockAchievement("first-trade");
  if (gifted) unlockAchievement("first-gift");
  commit();
  restorePendingFeedback();
}

function guestVnShell(guest, innerHtml) {
  const night = currentNight();
  const scene = guest.avatarClass || "counter";
  const portraitClass = portraitIdForName(guest.name);
  const product = products[guest.product];
  return `
    <div class="vn-shell">
      <div class="vn-stage" data-scene="${scene}" data-art="${locationArtForNight(night)}">
        <div class="vn-rain" aria-hidden="true">
          <i></i><i></i><i></i><i></i><i></i><i></i>
        </div>
        <div class="vn-window" aria-hidden="true"><span>${night.place}</span></div>
        <div class="vn-shelves" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="vn-counter" aria-hidden="true"></div>
        <div class="vn-door" aria-hidden="true"></div>
        <div class="vn-character portrait-${portraitClass}">
          ${portraitSvg(guest.name, "vn-portrait")}
          <div class="vn-character-copy">
            <span>${guest.initial}</span>
            <small>${guest.name}</small>
          </div>
        </div>
        ${product ? `<div class="vn-object" aria-hidden="true"><span class="vn-object-icon">${product.icon}</span><span>${product.name}</span></div>` : ""}
        <div class="vn-scene-label">${night.place}</div>
      </div>
      <div class="vn-dialogue">
        <div class="vn-dialogue-head">
          <strong>${guest.name}</strong>
          <span class="vn-dialogue-meta">
            <span>${guest.arrival}</span>
            <button class="text-button" type="button" data-vn-history>历史</button>
          </span>
        </div>
        ${innerHtml}
      </div>
    </div>`;
}

const PORTRAIT_IDS = {
  "阿澄": "acheng",
  "沈伯": "shen",
  "0217": "clerk",
  "小满": "xiaoman",
  "无名旅人": "traveler"
};

function portraitIdForName(name) {
  return PORTRAIT_IDS[name] || "generic";
}

function portraitSvg(name, className = "") {
  const id = portraitIdForName(name);
  return `
    <div class="portrait-frame portrait-${id} ${className}">
      ${id !== "generic" ? `<img class="portrait-art" src="assets/characters/${id}.png" alt="" onerror="this.remove()">` : ""}
      <svg class="portrait-svg" viewBox="0 0 120 160" aria-hidden="true">
        <use href="#portrait-${id}"></use>
      </svg>
    </div>
  `;
}

function showPortraitIn(slot, name) {
  const nextName = name || "";
  if (slot.dataset.portraitName === nextName && (nextName === "" || slot.firstElementChild)) return;
  slot.innerHTML = nextName ? portraitSvg(nextName) : "";
  slot.dataset.portraitName = nextName;
}

function keptEchoForGuest(guest) {
  const kept = state.keptItems || [];
  if (guest.id === "shen-2" && state.flags.shenPackedBoth) {
    return '<p class="kept-echo">他看了眼空凳子。“昨晚两罐都带走了。今天我再给那个人留一罐。”</p>';
  }
  if (guest.name === "阿澄" && kept.includes("coffee") && state.flags.unopenedCoffee) {
    return "<p class=\"kept-echo\">她看了一眼柜台上的那罐咖啡，没有问是谁留下的。</p>";
  }
  if (guest.name === "沈伯" && kept.includes("umbrella") && state.flags.doorUmbrella) {
    return "<p class=\"kept-echo\">他看了一眼门边的伞，问阿澄今天有没有来。</p>";
  }
  if (guest.name === "沈伯" && kept.includes("scarf") && state.flags.roadScarf) {
    return "<p class=\"kept-echo\">他认出了那条红围巾，说阿澄母亲也戴过这个颜色。</p>";
  }
  if (guest.name === "小满" && kept.includes("lunchbox")) {
    return "<p class=\"kept-echo\">她看见柜台上的保温饭盒，问是不是还给明天留着。</p>";
  }
  if (guest.name === "0217" && kept.includes("coin")) {
    return "<p class=\"kept-echo\">她看见收银盒下面的旧工资币，没有伸手去拿。</p>";
  }
  if (guest.name === "无名旅人" && kept.includes("postcard")) {
    return "<p class=\"kept-echo\">他看见那张明信片，像看见一个已经写过的地址。</p>";
  }
  return "";
}

function openTradeDialog(guest) {
  if (state.nightClosed || state.finished) {
    return;
  }

  const quantity = guest.quantity || 1;
  if (state.stock[guest.product] < quantity) {
    openStockShortageDialog(guest);
    return;
  }

  const dialog = document.querySelector("#trade-dialog");
  const title = document.querySelector("#trade-title");
  const body = document.querySelector("#trade-body");
  title.textContent = `柜台前：${guest.name}`;

  if (v7FirstNight() && guest.id === "acheng-1") {
    renderV7UmbrellaCheckout(guest, dialog);
    openDialog(dialog);
    return;
  }

  const normalPrice = guest.prices.normal;
  const nightOneUmbrella = usesFirstNightScenes() && guest.id === "acheng-1";
  const sceneLines = guest.scene;
  const premium = usesFirstNightScenes() ? guest.v6Premium : null;
  const umbrellaReply = {
    ask: "她捏着伞带，没马上接话。“我妈眼睛不好。以前在站牌那儿接我，她只认这把透亮的伞。……靠那边一点，灯照得见。”",
    leave: "你伸手扶了扶。她本来攥得很紧，这才松开两根手指。“谢谢。别替我挪到里面就行。从站牌那儿要看得见。”"
  };
  const priceNote = (amount) => {
    const difference = amount - normalPrice;
    if (difference < 0) {
      return `少收 ¥${Math.abs(difference)}`;
    }
    if (difference > 0) {
      return `多收 ¥${difference}`;
    }
    return "照常收钱";
  };

  body.innerHTML = guestVnShell(guest, `
    <div class="trade-scene">
      ${keptEchoForGuest(guest)}
      ${sceneLines.map((line) => `<p>${line}</p>`).join("")}
      ${nightOneUmbrella ? `<div class="v6-umbrella" aria-label="门边的雨伞">
        <p>伞柄还在她手里。她往玻璃门看了一眼。</p>
        ${state.firstNightExperience.umbrellaInteraction ? `<p role="status">${umbrellaReply[state.firstNightExperience.umbrellaInteraction]}</p>`
          : '<button type="button" data-v6-umbrella="leave">替她扶稳伞柄</button><button type="button" data-v6-umbrella="ask">问她为什么不带走</button>'}
      </div>` : ""}
    </div>
    <div class="price-options">
      ${premium ? `<p class="counter-cash">钱箱 ¥${state.cash} · 进货价 ¥${products[guest.product].cost * quantity}</p>` : ""}
      ${priceButton(guest.prices.low, "按低价卖出", priceNote(guest.prices.low), "low")}
      ${priceButton(guest.prices.normal, "按原价卖出", premium ? "沈伯留一罐在柜台" : priceNote(guest.prices.normal), "normal")}
      ${priceButton(premium?.amount ?? guest.prices.high, "按高价卖出", premium?.detail ?? priceNote(guest.prices.high), "high")}
      <button class="price-button" type="button" data-trade-price="gift">
        <strong>不收钱，送给客人</strong>
        <span>交易会变成一件被记住的事</span>
      </button>
    </div>
    <div id="trade-result"></div>
  `);
  dialog.classList.add("is-vn");
  sceneLines.forEach((line) => logVnLine(guest.name, line, currentNight().place));
  saveState();
  body.querySelector("[data-vn-history]")?.addEventListener("click", openHistoryDialog);
  body.querySelectorAll("[data-v6-umbrella]").forEach(button => button.addEventListener("click", () => {
    if (firstNightPhase() !== "acheng" || state.served[guest.id] || state.firstNightExperience.umbrellaInteraction) return;
    const choice = button.dataset.v6Umbrella;
    state.firstNightExperience.umbrellaInteraction = choice;
    addMemory(umbrellaReply[choice]);
    logVnLine(guest.name, umbrellaReply[choice], currentNight().place);
    playSfx("page");
    saveState();
    const reply = document.createElement("p");
    reply.setAttribute("role", "status");
    reply.textContent = umbrellaReply[choice];
    body.querySelector(".v6-umbrella").replaceChildren(reply);
    body.querySelector("[data-trade-price]")?.focus();
  }));

  body.querySelectorAll("[data-trade-price]").forEach((button) => {
    button.addEventListener("click", () => {
      completePurchase(guest, button.dataset.tradePrice);
    });
  });

  openDialog(dialog);
}

const V7_UMBRELLA_ARRIVAL = "“柜台那把多少钱？我就要那把。”";
const V7_UMBRELLA_SCANNED = "“……先别装袋。”";
const V7_UMBRELLA_VERIFICATION = "“伞柄里侧有两道白胶。我自己缠的。你翻过来看看。”";

let lastAchengEntrance = null;

function renderV7UmbrellaCheckout(guest, dialog) {
  const body = dialog.querySelector("#trade-body");
  const experience = state.firstNightExperience;
  const scanned = Boolean(experience.umbrellaCheckout);
  const verified = experience.umbrellaCheckout === "verified";
  const price = guest.prices.normal;
  body.innerHTML = guestVnShell(guest, `
    <div class="v7-umbrella-register">
      <blockquote class="v7-guest-line">${verified ? V7_UMBRELLA_VERIFICATION : scanned ? V7_UMBRELLA_SCANNED : V7_UMBRELLA_ARRIVAL}</blockquote>
      ${scanned ? `
        <div class="v7-umbrella-register-display" tabindex="-1">
          <span>透明雨伞</span><strong>¥${price}</strong>
          <span class="v7-deposit-record">寄存 · 00:17 · 未领取</span>
        </div>
        ${verified ? `<figure class="v7-umbrella-proof" tabindex="-1">
          <img class="v7-umbrella-proof-visual" src="assets/night-one/props/umbrella-detail.webp" alt="伞柄上的两道白胶">
          <figcaption>伞柄内侧</figcaption>
        </figure>` : ""}
        <div class="v7-umbrella-actions">
          <button type="button" data-v7-umbrella-deal="normal">按标价卖出 · ¥${price}</button>
          <button type="button" data-v7-umbrella-deal="hold">留在寄存处</button>
          ${verified ? '<button type="button" data-v7-umbrella-deal="claim">按寄存交还 · ¥0</button>' :
            '<button type="button" data-v7-verify-umbrella>问她认不认得这把伞</button>'}
        </div>` : ""}
    </div>
    <div id="trade-result"></div>`);
  dialog.classList.add("is-vn");
  body.querySelector(".vn-object")?.remove();
  const stage = body.querySelector(".vn-stage");
  stage.dataset.v7UmbrellaCheckout = experience.umbrellaCheckout ?? "ready";
  stage.querySelector(".portrait-art").src = "assets/night-one/characters/acheng.webp";
  if (!scanned && lastAchengEntrance !== experience) {
    lastAchengEntrance = experience;
    stage.dataset.achengEntrance = "true";
  }
  stage.insertAdjacentHTML("beforeend", scanned
    ? '<div class="v7-umbrella-scan v7-umbrella-scanned" aria-hidden="true"><img src="assets/night-one/props/umbrella.webp" alt=""></div>'
    : '<button type="button" class="v7-umbrella-scan" data-v7-scan-umbrella><img src="assets/night-one/props/umbrella.webp" alt=""><span>扫透明雨伞</span></button>');
  body.querySelector("[data-vn-history]")?.addEventListener("click", openHistoryDialog);
  stage.querySelector("[data-v7-scan-umbrella]")?.addEventListener("click", () => {
    if (firstNightPhase() !== "acheng" || state.stage !== guest.id || experience.umbrellaCheckout) return;
    experience.umbrellaCheckout = "scanned";
    logVnLine(guest.name, V7_UMBRELLA_ARRIVAL, currentNight().place);
    logVnLine(guest.name, V7_UMBRELLA_SCANNED, currentNight().place);
    addMemory("透明伞扫码后，收银机翻出一张 00:17 的寄存记录。领取一栏还是空的。");
    playSfx("scan");
    saveState();
    renderV7UmbrellaCheckout(guest, dialog);
    body.querySelector(".v7-umbrella-register-display")?.focus();
  });
  body.querySelector("[data-v7-verify-umbrella]")?.addEventListener("click", () => {
    if (firstNightPhase() !== "acheng" || state.stage !== guest.id || experience.umbrellaCheckout !== "scanned") return;
    experience.umbrellaCheckout = "verified";
    if (!experience.clues.includes("umbrella")) experience.clues.push("umbrella");
    logVnLine(guest.name, V7_UMBRELLA_VERIFICATION, currentNight().place);
    addMemory("阿澄没看见伞柄就说出了两道白胶。翻过来，正好在她说的位置。");
    playSfx("page");
    saveState();
    renderV7UmbrellaCheckout(guest, dialog);
    body.querySelector(".v7-umbrella-proof")?.focus();
  });
  body.querySelectorAll("[data-v7-umbrella-deal]").forEach(button => button.addEventListener("click", () => {
    completePurchase(guest, button.dataset.v7UmbrellaDeal);
  }));
}

function priceButton(amount, title, note, option) {
  return `
    <button class="price-button" type="button" data-trade-price="${option}" data-amount="${amount}">
      <strong>${title}</strong>
      <span>¥${amount} · ${note}</span>
    </button>
  `;
}

function completePurchase(guest, option) {
  const v7Umbrella = v7FirstNight() && guest.id === "acheng-1";
  const umbrellaDeal = v7Umbrella && Object.hasOwn(V7_UMBRELLA_DEALS, option) ? V7_UMBRELLA_DEALS[option] : null;
  if (state.stage !== guest.id || state.nightClosed || state.finished ||
      (!umbrellaDeal && option !== "gift" && !Object.hasOwn(guest.prices, option))) return;

  const experience = state.firstNightExperience;
  if (v7Umbrella && (!umbrellaDeal || !experience.umbrellaCheckout ||
      (option === "claim" && experience.umbrellaCheckout !== "verified"))) return;

  const quantity = guest.quantity || 1;
  if (state.stock[guest.product] < quantity) {
    showToast("货架上的商品不够了。");
    playSfx("blocked");
    return;
  }

  playSfx(umbrellaDeal?.amount === 0 ? "page" : option === "gift" ? "gift" : "coin");
  const priceChoiceLabels = {
    low: "按低价卖出",
    normal: "按原价卖出",
    high: "按高价卖出",
    gift: "不收钱，送给客人"
  };
  logVnChoice(umbrellaDeal?.label || priceChoiceLabels[option] || "完成交易");
  const premium = usesFirstNightScenes() && option === "high" ? guest.v6Premium : null;
  const amount = umbrellaDeal?.amount ?? premium?.amount ?? (option === "gift" ? 0 : guest.prices[option]);
  state.stock[guest.product] -= quantity;
  state.cash += amount;
  spendTime(1);
  addTransaction(
    {
      label: umbrellaDeal?.receipt || `${products[guest.product].name} ×${quantity}`,
      amount
    },
    guest.name
  );
  state.served[guest.id] = true;
  if (currentNight().interlude && !state.interludesSeen.includes(currentNight().number)) {
    state.flags.pendingInterlude = true;
  }
  markCharacterMet(guest.name);
  if (umbrellaDeal) {
    experience.umbrellaDeal = option;
    experience.umbrellaInteraction = umbrellaDeal.placement;
  }
  if (option !== "hold") applyFlags(guest.effect?.[option === "gift" ? "gift" : "paid"]);
  if (premium) {
    state.flags.shenPackedBoth = true;
    state.flags.unopenedCoffee = false;
  }
  let purchaseMemory = umbrellaDeal?.memory ?? premium?.memory ?? guest.memory[option === "gift" ? "gift" : "paid"];
  if (option === "low") {
    purchaseMemory = `${purchaseMemory} ${guest.name}把找零数了两遍，才把钱放进柜台。`;
  }
  if (option === "high" && !premium) {
    purchaseMemory = `${purchaseMemory} ${guest.name}把硬币一枚一枚放在柜台上，没有还价。`;
  }
  addMemory(purchaseMemory);
  state.pendingFeedback = { night: currentNight().number, guestId: guest.id, kind: "purchase", option };
  logVnLine(guest.name, umbrellaDeal?.quote || premium?.quote ||
    guest.quote[option === "normal" ? "paid" : option] || guest.quote.paid, currentNight().place);
  const reaction = umbrellaDeal ? null : premium?.reaction ?? guest.reaction?.[option];
  if (reaction) logVnLine("旁白", reaction, currentNight().place);
  advanceStage();
  unlockAchievement("first-trade");
  if (option === "gift") unlockAchievement("first-gift");
  commit();
  renderPurchaseResult(guest, option);
}

function applyFlags(effect) {
  if (!effect) {
    return;
  }
  addFlags(effect.flagsOn || [], effect.flagsOff || []);
}

function renderPurchaseResult(guest, option) {
  const result = document.querySelector("#trade-result");
  const priceOptions = document.querySelector("#trade-body .price-options");
  if (!result) {
    return;
  }
  if (priceOptions) {
    priceOptions.hidden = true;
  }

  if (v7FirstNight() && guest.id === "acheng-1") {
    renderV7UmbrellaResult(guest, result, option);
    return;
  }
  const premium = guest.v6Premium && option === "high" && state.flags.shenPackedBoth ? guest.v6Premium : null;
  const resultText = premium?.memory ?? guest.result[option === "gift" ? "gift" : "paid"];
  const quoteKey = option === "gift" ? "gift" : option === "low" || option === "high" ? option : "paid";
  const quote = premium?.quote || guest.quote[quoteKey] || guest.quote[option === "gift" ? "gift" : "paid"];
  const labels = { low: "少收一点", normal: "照常收钱", high: "按高价卖出", gift: "把东西送给客人" };
  renderTradeFeedback(guest, { label: labels[option], quote, reaction: premium?.reaction ?? guest.reaction?.[option], memory: resultText, product: guest.product });
}

const V7_UMBRELLA_REPLIES = {
  leave: {
    label: "可以，放着吧。",
    quote: "“再往那边一点……嗯，就这儿。谢谢。”",
    memory: "阿澄把透明伞靠在玻璃边，从站牌就能看见。"
  },
  ask: {
    label: "为什么不拿走？",
    quote: "“从站牌那边能看见。要是有人回来……就不会走错了。”",
    memory: "阿澄把旧胶带缠回新伞的柄上，朝外留在灯下。"
  },
  boundary: {
    label: "放在门后吧，别挡着门。",
    quote: "“好。那我到站牌那儿等。”",
    memory: "阿澄把透明伞放在门后的干地上。从站牌看不见它。"
  }
};

function renderV7UmbrellaResult(guest, result, option) {
  const dialog = document.querySelector("#trade-dialog");
  dialog.classList.add("has-feedback");
  dialog.querySelectorAll(".trade-scene, .v7-umbrella-register").forEach(node => { node.hidden = true; });
  const umbrella = dialog.querySelector(".v7-umbrella-scan");
  const handingBack = option === "claim" && umbrella?.classList.contains("v7-umbrella-scanned") && !umbrella.classList.contains("v7-umbrella-passed");
  if (!handingBack) umbrella?.remove();
  const experience = state.firstNightExperience;
  const placement = experience.umbrellaInteraction;
  const reply = V7_UMBRELLA_DEALS[experience.umbrellaDeal] || V7_UMBRELLA_REPLIES[placement];
  if (reply) {
    const stage = dialog.querySelector(".vn-stage");
    stage.dataset.v7UmbrellaOutcome = placement;
    stage.querySelector(".v7-door-outcome")?.remove();
    const outcome = document.createElement("div");
    outcome.className = "v7-door-outcome";
    outcome.dataset.scene = "door";
    outcome.setAttribute("role", "img");
    outcome.setAttribute("aria-label", reply.memory);
    const taped = experience.umbrellaCheckout === "verified" || placement === "ask";
    outcome.innerHTML = `<div class="v7-door-outcome-frame">${SceneManager.placedUmbrella(placement, taped)}</div>`;
    stage.append(outcome);
    if (handingBack) {
      umbrella.classList.add("v7-umbrella-passed");
      outcome.classList.add("v7-door-after-handoff");
    }
  }
  const priceReply = {
    low: "“少收了……我记住了。”",
    high: "“我把硬币都数过了。够。”",
    gift: "“送给我？那……谢谢。”"
  }[option];
  result.innerHTML = `
    <div class="trade-result choice-feedback v7-umbrella-choice" tabindex="-1">
      ${reply ? `<div class="v7-umbrella-reply" data-reply="${placement}">
        <blockquote>${reply.quote}</blockquote>
        <button class="primary-button" type="button" id="trade-continue">回柜台</button>
      </div>` : `${priceReply ? `<p>${priceReply}</p>` : ""}<blockquote>“这把伞……能先放在这儿吗？”</blockquote>
        <div class="visitor-choices">${Object.entries(V7_UMBRELLA_REPLIES).map(([key, item]) =>
          `<button type="button" data-v7-umbrella="${key}">${item.label}</button>`).join("")}</div>`}
    </div>`;
  result.querySelectorAll("[data-v7-umbrella]").forEach(button => button.addEventListener("click", () => {
    if (firstNightPhase() !== "acheng" || experience.umbrellaInteraction ||
        state.pendingFeedback?.guestId !== guest.id) return;
    const choice = button.dataset.v7Umbrella;
    const answer = V7_UMBRELLA_REPLIES[choice];
    experience.umbrellaInteraction = choice;
    if (choice === "ask" && !experience.clues.includes("umbrella")) experience.clues.push("umbrella");
    addMemory(answer.memory);
    logVnChoice(answer.label);
    logVnLine(guest.name, answer.quote, currentNight().place);
    playSfx("umbrella-touch");
    saveState();
    renderCustomer();
    renderV7UmbrellaResult(guest, result, option);
  }));
  result.querySelector("#trade-continue")?.addEventListener("click", () => {
    if (firstNightPhase() !== "acheng" || state.pendingFeedback?.guestId !== guest.id) return;
    acknowledgeFeedback();
    document.querySelector("#exploration-root .ex-title")?.focus();
  });
  dialog.querySelector(".vn-dialogue").scrollTop = 0;
  result.querySelector(".choice-feedback").focus({ preventScroll: true });
}

function renderTradeFeedback(guest, feedback) {
  const body = document.querySelector("#trade-body");
  const dialog = document.querySelector("#trade-dialog");
  const result = body.querySelector("#trade-result");
  body.querySelectorAll(".trade-scene, .price-options, .special-options, .special-restock-list").forEach((node) => { node.hidden = true; });
  dialog.classList.add("has-feedback");
  const product = products[feedback.product];
  result.innerHTML = `
    <div class="trade-result choice-feedback" tabindex="-1" aria-label="${guest.name}对刚才选择的回应">
      <p class="feedback-choice">你刚才：${feedback.label}</p>
      ${feedback.reaction ? `<p class="feedback-reaction">${feedback.reaction}</p>` : ""}
      <blockquote>${feedback.quote || "他没有马上说话，只在柜台前多停了一会儿。"}</blockquote>
      <div class="feedback-trace">
        ${product ? `<span class="feedback-item" aria-hidden="true">${product.icon}</span>` : ""}
        <div><small>这一刻留下了什么</small><p>${feedback.memory}</p></div>
      </div>
      <p class="feedback-pause">这件事已经记下。读完以后，再继续这一夜。</p>
      <div class="trade-result-actions"><button class="primary-button" type="button" id="trade-continue">继续</button></div>
    </div>`;
  body.querySelector("#trade-continue").addEventListener("click", () => continueAfterFeedback(guest));
  body.querySelector(".vn-dialogue").scrollTop = 0;
  result.querySelector(".choice-feedback").focus({ preventScroll: true });
  window.requestAnimationFrame(() => { body.querySelector(".vn-dialogue").scrollTop = 0; });
}

function acknowledgeFeedback() {
  state.pendingFeedback = null;
  if (state.firstNightExperience.phase === "acheng" && currentNight().number === 1 && state.served["acheng-1"]) {
    if (usesFirstNightScenes()) {
      state.firstNightExperience.phase = "shelf";
      state.exploration.scene = "overview";
      state.exploration.panel = "";
    } else if (state.exploration) {
      state.exploration.guestDone = true;
    } else {
      state.firstNightExperience.phase = "investigate";
    }
  }
  closeDialog(document.querySelector("#trade-dialog"));
  commit();
  if (state.flags.pendingInterlude) openInterlude();
}

function continueAfterFeedback(guest) {
  const arcId = characterArcIdForName(guest.name);
  const progress = state.pastProgress?.[arcId] || 0;
  if (arcId && pastUnlocked(arcId) && progress < 3) {
    startPastScene(arcId, progress);
    pastReturnDialogId = "mainline";
    state.reading.returnDialog = "mainline";
    saveState();
    return;
  }
  acknowledgeFeedback();
}

function restorePendingFeedback() {
  const pending = state.pendingFeedback;
  if (!pending) return false;
  const guest = currentNight().cast.find((item) => item.id === pending.guestId);
  if (!guest) return false;
  const dialog = document.querySelector("#trade-dialog");
  const body = document.querySelector("#trade-body");
  document.querySelector("#trade-title").textContent = `柜台前：${guest.name}`;
  body.innerHTML = guestVnShell(guest, '<div id="trade-result"></div>');
  body.querySelector("[data-vn-history]")?.addEventListener("click", openHistoryDialog);
  dialog.classList.add("is-vn");
  if (!dialog.open) dialog.showModal();
  if (pending.kind === "purchase") renderPurchaseResult(guest, pending.option);
  else if (pending.kind === "special") renderSpecialResult(guest, guest.choices.find((choice) => choice.id === pending.option));
  else {
    const response = pending.option === "station-gift" ? commuterGift : guest;
    renderTradeFeedback(guest, {
      label: pending.option === "station-gift" ? "店里请客" : `把${products[guest.product].name}递给${guest.name}`,
      quote: response.quote || guest.line, reaction: response.reaction, memory: response.result || response.memory, product: guest.product
    });
  }
  return true;
}

function specialChoiceState(choice) {
  const expense = -(choice.effect?.cash ?? 0);
  if (expense > 0 && state.cash < expense) {
    return { available: false, reason: `钱箱仅有 ¥${state.cash}，需要 ¥${expense}` };
  }
  if (choice.requiresFlag && !state.flags[choice.requiresFlag]) {
    return { available: false, reason: choice.unavailable || "还缺少一件留下的事" };
  }
  if (choice.requiresStock) {
    const unavailableKey = Object.keys(choice.requiresStock).find(
      (key) => state.stock[key] < choice.requiresStock[key]
    );
    if (unavailableKey) {
      return { available: false, reason: choice.unavailable || "货架库存不够" };
    }
  }
  return { available: true, reason: "" };
}

function specialStockNeeds(guest) {
  const needs = new Map();
  guest.choices.forEach((choice) => {
    Object.entries(choice.requiresStock || {}).forEach(([key, required]) => {
      const shortage = required - state.stock[key];
      if (shortage > 0) {
        needs.set(key, Math.max(needs.get(key) || 0, shortage));
      }
    });
  });
  return [...needs.entries()].map(([key, shortage]) => ({ key, shortage }));
}

function openSpecialDialog(guest) {
  if (state.nightClosed || state.finished) {
    return;
  }

  const dialog = document.querySelector("#trade-dialog");
  document.querySelector("#trade-title").textContent = `柜台前：${guest.name}`;
  const body = document.querySelector("#trade-body");
  const stockNeeds = specialStockNeeds(guest);
  const eventInner = `
    <div class="trade-scene">
      ${keptEchoForGuest(guest)}
      <p>${guestLine(guest)}</p>
      <p>${guest.note}</p>
    </div>
    <div class="special-options">
      ${guest.choices.some(choice => choice.effect?.cash < 0) ? `<p class="counter-cash">钱箱 ¥${state.cash}</p>` : ""}
      ${guest.choices.map((choice) => {
        const availability = specialChoiceState(choice);
        return `
          <button
            class="keepsake-button"
            type="button"
            data-special-choice="${choice.id}"
            ${availability.available ? "" : "disabled"}
          >
            <span>
              <strong>${choice.label}</strong>
              <span>${availability.available ? choice.detail : availability.reason}</span>
            </span>
          </button>
        `;
      }).join("")}
    </div>
    ${stockNeeds.length > 0 ? `
      <div class="special-restock-list">
        <p>货架缺货时，可以在柜台直接补齐；相关选择会自动出现。</p>
        ${stockNeeds.map(({ key, shortage }) => {
          const product = products[key];
          const restockCost = product.cost * shortage;
          const blockedReason = restockBlockedReason(key, shortage);
          return `
            <div class="item-restock special-restock">
              <div>
                <strong>${product.name}还缺 ${shortage} 件</strong>
                <span>补足 ¥${restockCost} · 消耗 ${shortage} 格时间</span>
              </div>
              <button
                class="secondary-button"
                type="button"
                data-special-restock="${key}"
                ${blockedReason ? "disabled" : ""}
              >${blockedReason || `补足 ${shortage} 件 · ¥${restockCost}`}</button>
            </div>
          `;
        }).join("")}
      </div>
    ` : ""}
    <div id="trade-result"></div>
  `;
  body.innerHTML = guestVnShell(guest, eventInner);
  dialog.classList.add("is-vn");
  logVnLine(guest.name, guestLine(guest), currentNight().place);
  logVnLine(guest.name, guest.note, currentNight().place);
  saveState();
  body.querySelector("[data-vn-history]")?.addEventListener("click", openHistoryDialog);

  body.querySelectorAll("[data-special-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const choice = guest.choices.find((item) => item.id === button.dataset.specialChoice);
      completeSpecialChoice(guest, choice);
    });
  });
  body.querySelectorAll("[data-special-restock]").forEach((button) => {
    button.addEventListener("click", () => {
      const need = stockNeeds.find((item) => item.key === button.dataset.specialRestock);
      if (restockProduct(button.dataset.specialRestock, need?.shortage || 1)) {
        openSpecialDialog(guest);
      }
    });
  });
  openDialog(dialog);
}

function completeSpecialChoice(guest, choice) {
  if (!choice || state.stage !== guest.id || state.nightClosed || state.finished) {
    return;
  }

  const availability = specialChoiceState(choice);
  if (!availability.available) {
    showToast(availability.reason);
    playSfx("blocked");
    return;
  }

  logVnChoice(choice.label);
  const effect = choice.effect || {};
  const stockShortage = Object.entries(effect.stock || {}).find(
    ([key, delta]) => delta < 0 && state.stock[key] + delta < 0
  );
  if (stockShortage) {
    showToast(`${products[stockShortage[0]].name}不够。`);
    playSfx("blocked");
    return;
  }
  playSfx("success");
  if (Number.isFinite(effect.time)) {
    spendTime(effect.time);
  }
  if (effect.stock) {
    Object.entries(effect.stock).forEach(([key, delta]) => {
      state.stock[key] += delta;
    });
  }
  if (Number.isFinite(effect.cash)) {
    state.cash += effect.cash;
  }
  addFlags(effect.flagsOn || [], effect.flagsOff || []);
  addTransaction(effect.transaction, guest.name);
  if (effect.memory) {
    addMemory(effect.memory);
  }
  state.served[guest.id] = true;
  if (currentNight().interlude && !state.interludesSeen.includes(currentNight().number)) {
    state.flags.pendingInterlude = true;
  }
  markCharacterMet(guest.name);
  state.pendingFeedback = { night: currentNight().number, guestId: guest.id, kind: "special", option: choice.id };
  if (choice.quote) logVnLine(guest.name, choice.quote, currentNight().place);
  if (choice.reaction) logVnLine("旁白", choice.reaction, currentNight().place);
  advanceStage();
  unlockAchievement("first-trade");
  commit();
  renderSpecialResult(guest, choice);
}

function renderSpecialResult(guest, choice) {
  const result = document.querySelector("#trade-result");
  const specialOptions = document.querySelector("#trade-body .special-options");
  if (!result) {
    return;
  }
  if (specialOptions) {
    specialOptions.hidden = true;
  }
  const memory = choice.effect?.memory || `${guest.name}离开了柜台。`;
  renderTradeFeedback(guest, { label: choice.label, quote: choice.quote, reaction: choice.reaction, memory, product: Object.keys(choice.requiresStock || {})[0] });
}

function openInterlude() {
  const data = currentNight().interlude;
  if (!data) {
    return;
  }
  if (state.stage !== "interlude") {
    state.interludeReturnStage = state.stage;
    state.stage = "interlude";
    saveState();
    render();
  }
  elements.interludeTitle.textContent = data.title;
  const roadTrace = currentNight().number === 4 ? NIGHT_FOUR_TRACES[state.firstNightExperience.decision] : "";
  elements.interludeBody.innerHTML = `
    <p class="interlude-text">${data.text}</p>
    ${roadTrace ? '<button type="button" class="secondary-button" id="inspect-road-trace">查看灯下的痕迹</button><p id="road-trace-copy" role="status"></p>' : ""}
    <div class="interlude-choices">
      ${data.choices.map((choice) => `
        <button class="keepsake-button" type="button" data-interlude-choice="${choice.id}">
          <span>
            <strong>${choice.label}</strong>
            <span>${choice.detail}</span>
          </span>
        </button>
      `).join("")}
    </div>
  `;
  elements.interludeBody.querySelector("#inspect-road-trace")?.addEventListener("click", () => {
    elements.interludeBody.querySelector("#road-trace-copy").textContent = roadTrace;
    if (state.flags.roadTraceRead) return;
    state.flags.roadTraceRead = true;
    addMemory(roadTrace);
    playSfx("page");
    saveState();
  });
  elements.interludeBody.querySelectorAll("[data-interlude-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const choice = data.choices.find((item) => item.id === button.dataset.interludeChoice);
      completeInterlude(choice);
    });
  });
  openDialog(elements.interludeDialog);
}

function completeInterlude(choice) {
  if (!choice || state.stage !== "interlude") {
    return;
  }
  addFlags(choice.flagsOn || [], choice.flagsOff || []);
  state.flags.interludeDone = true;
  state.interludesSeen ||= [];
  if (!state.interludesSeen.includes(currentNight().number)) {
    state.interludesSeen.push(currentNight().number);
  }
  state.flags.pendingInterlude = false;
  state.stage = state.interludeReturnStage || "end";
  state.interludeReturnStage = null;
  if (choice.memory) {
    addMemory(choice.memory);
  }
  commit();
  closeDialog(elements.interludeDialog);
  playSfx("page");
  if (choice.toast) {
    showToast(choice.toast);
  }
}

function advanceStage() {
  const night = currentNight();
  const cast = night.cast;
  const pair = counterPair(night);
  if (pair.length === 2) {
    const waitingPair = pair.filter((guest) => !state.served[guest.id]);
    if (state.time <= 0) {
      waitingPair.forEach(markGuestSkipped);
      cast
        .filter((guest) => !pair.includes(guest))
        .forEach(markGuestSkipped);
      state.stage = "end";
      return;
    }
    if (waitingPair.length > 0) {
      state.stage = waitingPair[0].id;
      return;
    }
    const next = cast.find((guest) => !pair.includes(guest) && !state.served[guest.id]);
    state.stage = next ? next.id : "end";
    return;
  }

  const index = cast.findIndex((guest) => guest.id === state.stage);
  if (state.time <= 0 && !usesFirstNightScenes() && index >= 0 && index < cast.length - 1) {
    cast.slice(index + 1).forEach(markGuestSkipped);
    state.stage = "end";
    return;
  }
  state.stage = index >= 0 && index < cast.length - 1 ? cast[index + 1].id : "end";
}

function markGuestSkipped(guest) {
  if (!state.served[guest.id] && !state.skippedGuests.includes(guest.name)) {
    state.skippedGuests.push(guest.name);
  }
}

function openItemDialog(key) {
  const product = products[key];
  const dialog = document.querySelector("#item-dialog");
  const blockedReason = restockBlockedReason(key);
  const priceLabel = product.price > 0 ? `标价 ¥${product.price}` : "不标价";
  document.querySelector("#item-title").textContent = product.name;
  document.querySelector("#item-body").innerHTML = `
    <div class="item-detail">
      <div class="item-summary">
        <span class="product-icon">${product.icon}</span>
        <span>
          <strong>${product.name} · 剩 ${state.stock[key]} 件</strong>
          <span>${priceLabel} · ${product.origin}</span>
        </span>
      </div>
      <div class="item-notes">
        <div class="item-note">
          <span>普通用途</span>
          <p>${product.commonUse}</p>
        </div>
        <div class="item-note">
          <span>在这里的用途</span>
          <p>${product.specialUse}</p>
        </div>
        <div class="item-note">
          <span>营业提示</span>
          <p>查看商品不耗时间。需要补货时，可以从这里补一件，也可以直接点货架卡片右下角的“补 +1”。</p>
        </div>
      </div>
      <div class="item-restock">
        <div>
          <strong>补进一件${product.name}</strong>
          <span>进价 ¥${product.cost} · 消耗 1 格时间</span>
        </div>
        <button
          class="primary-button"
          id="restock-item"
          type="button"
          ${blockedReason ? "disabled" : ""}
        >
          ${blockedReason || `补一件 · ¥${product.cost}`}
        </button>
      </div>
    </div>
  `;
  document.querySelector("#restock-item").addEventListener("click", () => {
    if (restockProduct(key)) {
      openItemDialog(key);
    }
  });
  openDialog(dialog);
}

function closingChoices() {
  const choices = [];
  if (state.flags.doorUmbrella) {
    choices.push({
      id: "umbrella",
      title: "把阿澄的伞收回门内",
      detail: "下一站也许会有人来找它"
    });
  }
  if (state.flags.unopenedCoffee) {
    choices.push({
      id: "coffee",
      title: "收好沈伯没打开的咖啡",
      detail: "在罐底写下一个模糊的日期"
    });
  }
  if (state.flags.featuredLunchbox) {
    choices.push({
      id: "lunchbox",
      title: "把保温饭盒留在亮处",
      detail: "像替一句话留着位置"
    });
  }
  if (state.flags.wageCoin) {
    choices.push({
      id: "coin",
      title: "把 0217 的旧工资币收进收银盒",
      detail: "那枚硬币没有年份，也没有找零"
    });
  }
  if (state.flags.oldPhoto) {
    choices.push({
      id: "photo",
      title: "把旧照片留在柜台玻璃下",
      detail: "让照片里的雨慢慢干"
    });
  }
  if (state.flags.roadScarf) {
    choices.push({
      id: "scarf",
      title: "把阿澄戴过的红围巾折好",
      detail: "围巾里还留着无名公路的风"
    });
  }
  if (state.flags.travelerPostcard) {
    choices.push({
      id: "postcard",
      title: "收好无名旅人的明信片",
      detail: "字已经消失，收件人的名字还在"
    });
  }
  if (state.flags.travelerVoice) {
    choices.push({
      id: "bottle",
      title: "把玻璃瓶盖紧",
      detail: "里面留着一句已经到达的话"
    });
  }
  if (state.flags.clerkBadge) {
    choices.push({
      id: "badge",
      title: "收好 0217 的旧工牌",
      detail: "她不再只是四个数字"
    });
  }
  if (state.flags.shenTicketLit) {
    choices.push({
      id: "ticket",
      title: "把旧车票夹进记忆册",
      detail: "背面的字只有火光能看见"
    });
  }
  if (state.flags.brokenUmbrellaKept) {
    choices.push({
      id: "brokenUmbrella",
      title: "把断骨的伞留在门边",
      detail: "它撑不开，却替一个人占着位置"
    });
  }
  if (state.flags.flowerInBottle || state.flags.flowerOnCounter) {
    choices.push({
      id: "flower",
      title: "把白花留在柜台上",
      detail: "花不需要地址，只需要有人看见"
    });
  }
  if (state.flags.catFound || state.flags.catTrail) {
    choices.push({
      id: "catTrail",
      title: "把盐粒小路留在钟座下",
      detail: "猫记得自己走过的路"
    });
  }
  if (state.flags.summerSunBottle) {
    choices.push({
      id: "summerBottle",
      title: "把装着夕阳的玻璃瓶留在柜台上",
      detail: "让夏天有一个可以带走的下午"
    });
  }
  if (state.flags.summerFlowerBottle) {
    choices.push({
      id: "summerFlower",
      title: "把最后一束花留在瓶里",
      detail: "花不需要地址，也能在灯下多开一晚"
    });
  }
  if (state.flags.achengSummerScarf) {
    choices.push({
      id: "summerScarf",
      title: "把红围巾折好，留在柜台",
      detail: "有些颜色带走了也不会褪"
    });
  }
  choices.push({
    id: "receipt",
    title: "把今晚的收据夹进记忆册",
    detail: "证明这一夜确实发生过"
  });
  choices.push({
    id: "nothing",
    title: "什么也不特别留下",
    detail: "让门上的灯一盏一盏暗下去"
  });
  return choices;
}

function openClosingDialog(config = {}) {
  if (state.pendingFeedback) {
    restorePendingFeedback();
    return;
  }
  if (["sale", "receipt", "acheng", "shelf", "investigate", "anomaly", "anomaly-result", "visitor", "visitor-result"].includes(firstNightPhase())) {
    showToast("今晚的门铃还没安静。先完成柜台前的事，再决定留下什么。");
    focusFirstNightScene();
    return;
  }
  if (state.nightClosed || state.finished) {
    showSummary();
    return;
  }

  playSfx("page");
  const dialog = document.querySelector("#closing-dialog");
  const list = document.querySelector("#keepsake-list");
  const waitingGuest = currentGuest();

  if (waitingGuest && config.force !== true) {
    document.querySelector("#closing-title").textContent = "还有人站在柜台前";
    document.querySelector("#closing-intro").textContent =
      `${waitingGuest.name}还没离开。现在关灯，会直接错过这次相遇。`;
    list.replaceChildren();

    const backButton = document.createElement("button");
    backButton.type = "button";
    backButton.className = "keepsake-button is-primary-choice";
    backButton.innerHTML = `
      <span>
        <strong>回到柜台，先接待${waitingGuest.name}</strong>
        <span>刚才看见的事还来得及回应</span>
      </span>
    `;
    backButton.addEventListener("click", () => {
      closeDialog(dialog);
      elements.customerActions.querySelector("button")?.focus({ preventScroll: true });
      elements.customerScene.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    const forceButton = document.createElement("button");
    forceButton.type = "button";
    forceButton.className = "keepsake-button";
    forceButton.innerHTML = `
      <span>
        <strong>仍然打烊</strong>
        <span>这一夜会少接待一个人，收据也会留下这件事</span>
      </span>
    `;
    forceButton.addEventListener("click", () => openClosingDialog({ force: true }));
    list.append(backButton, forceButton);
    openDialog(dialog);
    return;
  }

  document.querySelector("#closing-title").textContent = currentNight().closingTitle;
  document.querySelector("#closing-intro").textContent = currentNight().closingIntro;
  list.replaceChildren();

  const isFinalNight = currentNight().number === 8;
  const unresolvedArcs = unresolvedCharacterArcs();
  if (isFinalNight) {
    const keptLabels = {
      umbrella: "阿澄的伞",
      coffee: "沈伯的咖啡",
      lunchbox: "保温饭盒",
      coin: "旧工资币",
      photo: "旧照片",
      scarf: "红围巾",
      postcard: "明信片",
      bottle: "玻璃瓶",
      badge: "旧工牌",
      ticket: "旧车票",
      brokenUmbrella: "断骨的伞",
      flower: "白花",
      catTrail: "猫的盐粒小路",
      summerBottle: "装着夕阳的玻璃瓶",
      summerFlower: "最后一束花",
      summerScarf: "红围巾"
    };
    const keptText = state.keptItems.length > 0
      ? ` 跟着店留下的：${state.keptItems.map((id) => keptLabels[id] || id).join("、")}。`
      : " 没有前夜留下物跟着店来到这里。";
    const regretText = unresolvedArcs.length > 0
      ? ` 仍保留遗憾：${unresolvedArcs.map((arc) => arc.name).join("、")}。`
      : " 所有人都已经给出自己的回答。";
    document.querySelector("#closing-intro").textContent =
      `${currentNight().closingIntro}${keptText}${regretText}`;
  }
  const choices = isFinalNight
    ? [
        {
          id: "openParcel",
          title: "拆开包裹，把里面的五页交给他们",
          detail: state.flags.parcelOnCounter
            ? "五种遗憾会被摊开，也会被各自收下"
            : "包裹还压在柜台下。先完成今夜的小事，把它放上柜台。",
          disabled: !state.flags.parcelOnCounter
        },
        {
          id: "sealParcel",
          title: "重新封好包裹，让店继续上路",
          detail: "遗憾会继续跟着店，去往下一段夜路"
        }
      ]
    : closingChoices();

  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "keepsake-button";
    button.disabled = Boolean(choice.disabled);
    button.innerHTML = `
      <span>
        <strong>${choice.title}</strong>
        <span>${choice.detail}</span>
      </span>
    `;
    button.addEventListener("click", () => finishShift(choice.id));
    list.append(button);
  });
  openDialog(dialog);
}

function finishShift(choice) {
  if (state.nightClosed || state.finished || firstNightPhase() !== "done" || exploringShop()) return;
  state.pendingFeedback = null;
  if (choice === "openParcel" && !state.flags.parcelOnCounter) {
    showToast("包裹还压在柜台下。先把它放上柜台。");
    playSfx("blocked");
    return;
  }
  const skippedGuest = currentGuest();
  if (skippedGuest) {
    state.skippedGuest = skippedGuest.name;
    if (!state.skippedGuests.includes(skippedGuest.name)) {
      state.skippedGuests.push(skippedGuest.name);
    }
    addMemory(`打烊时，${skippedGuest.name}还站在柜台前。你没有听完这一晚的话。`);
  }
  state.closingChoice = choice;
  if (
    currentNight().number < 8 &&
    !["receipt", "nothing"].includes(choice) &&
    !state.keptItems.includes(choice)
  ) {
    state.keptItems.push(choice);
  }
  state.nightClosed = true;
  awardPassTicket();
  addMemory(CONTENT.closingMemories[choice] || "你在打烊前留下了一件小事。");
  state.finished = currentNight().number === 8;
  if (currentNight().number === 1) {
    unlockAchievement("first-night");
  }
  if (currentNight().number === 8) {
    if (resolvedCharacterArcs().length === 5) {
      unlockAchievement("all-arcs");
    }
    unlockAchievement(choice === "openParcel" ? "opened-parcel" : "sealed-parcel");
  }
  commit();
  closeDialog(document.querySelector("#closing-dialog"));
  if (currentNight().number === 8) {
    startFinale(choice);
  } else {
    showSummary();
  }
}

function receiptRows() {
  const rows = [];
  if (currentNight().number === 1 && state.flags.recognizedBadge) {
    rows.push(["旧票与录像", "00:17 · 上一班店员的工牌"]);
  }
  if (currentNight().number === 1 && state.flags.futureReceiptFound) {
    rows.push(["明天的小票", "00:17 · 第三次门铃"]);
  }
  if (usesFirstNightScenes() && state.firstNightExperience.combinedClues) {
    const names = state.firstNightExperience.combinedClues.split("+").map(id => FIRST_NIGHT_CLUES[id].name);
    rows.push(["关联线索", names.join(" ＋ ")]);
    rows.push(["待查", "谁让收银机先记下明天的交易？"]);
  }
  if (currentNight().number === 1 && state.firstNightExperience.anomalyChoice) {
    rows.push(["未寄出的信", ({ cancel: "取消后仍留有未完成记录", force: "零元结算，收据印上你的名字", print: "打印记录：收件人待定" })[state.firstNightExperience.anomalyChoice]]);
  }
  if (currentNight().number === 1 && state.firstNightExperience.decision) {
    rows.push(["门外的人", ({ open: "你打开门，留下倒着延伸的水迹", wait: "你守住阿澄的伞，等影子离开", verify: "你对照监控，叫住了那道影子" })[state.firstNightExperience.decision]]);
  }
  if (state.flags.lostDrift) {
    rows.push(["来路", "无票漂移 · 收银台少了 ¥5"]);
  }
  if (state.flags.doorUmbrella) {
    rows.push(["阿澄的伞", "留在门边"]);
  }
  if (state.flags.unopenedCoffee) {
    rows.push(["沈伯的咖啡", "还有一罐未开封"]);
  }
  if (state.flags.wageCoin) {
    rows.push(["0217 的工资币", "在收银盒里"]);
  }
  if (state.flags.oldPhoto) {
    rows.push(["旧照片", "压在玻璃下"]);
  }
  if (state.flags.parcelOnCounter) {
    rows.push(["没有收件人的包裹", "在柜台中央"]);
  }
  if (state.flags.roadScarf) {
    rows.push(["阿澄的红围巾", "留在店里"]);
  }
  if (state.flags.travelerVoice) {
    rows.push(["玻璃瓶里的声音", "还没有散"]);
  }
  if (state.flags.clerkBadge) {
    rows.push(["0217 的旧工牌", "在收银盒里"]);
  }
  if (state.flags.shenTicketLit) {
    rows.push(["旧车票", "被火光照过"]);
  }
  if (currentNight().number === 8) {
    unresolvedCharacterArcs().forEach((arc) => {
      rows.push([`仍保留遗憾 · ${arc.name}`, arc.incomplete]);
    });
  }
  if (state.skippedGuests.length > 0) {
    rows.push(["没接待的人", state.skippedGuests.join("、")]);
  }
  return rows;
}

function overallFinaleData(choice) {
  const unresolved = unresolvedCharacterArcs();
  if (choice === "sealParcel") {
    if (unresolved.length === 0) {
      return CONTENT.finale.overall.sealParcelFull;
    }
    if (unresolved.length === 5) {
      return CONTENT.finale.overall.sealParcel;
    }
    return CONTENT.finale.overall.sealParcelPartial;
  }
  if (unresolved.length === 0) {
    return CONTENT.finale.overall.openParcel.full;
  }
  if (unresolved.length === 5) {
    return CONTENT.finale.overall.openParcel.none;
  }
  return CONTENT.finale.overall.openParcel.partial;
}

function buildNightOpeningSteps() {
  const night = currentNight();
  const first = night.cast[0];
  const arc = characterArcEntries().find((item) => item.name === first.name);
  const sceneByArc = {
    acheng: "counter",
    shen: "shen",
    clerk: "clerk",
    xiaoman: "xiaoman",
    traveler: "traveler"
  };
  if (usesFirstNightScenes() && firstNightPhase() === "sale") {
    return [
      { speaker: "旁白", text: "雨敲着玻璃。收银机亮了一下，屏幕上那行字还没看清就没了。", scene: "rain", sceneLabel: "第一夜 · 雾港公交站" }
    ];
  }
  if (night.number === 1 && state.exploration) {
    if (firstNightPhase() === "sale") return [
      { speaker: "旁白", text: "雾港的雨敲着玻璃。第一位客人把三件东西放在柜台上，递来一张五十元。", scene: "rain", sceneLabel: "第一夜 · 雾港公交站" },
      { speaker: "旁白", text: "点商品扫码，算清找零，收好小票。临窗货架还有一箱货，等你归位。", scene: "counter", sceneLabel: "柜台 · 第一笔交易" }
    ];
    return [
      { speaker: "旁白", text: "门铃第一次响时，送报人正好出门。他把找零压在晚报底下，冲你做了个口型：明天见。末班公交从他身后开了过去。", scene: "rain", sceneLabel: "第一夜 · 雾港公交站" },
      { speaker: "阿澄", text: "第二声门铃。她收起伞，往旁边挪了半步，替后面还没来的人让路。“你的伞要是只卖四块，会亏的。是不是放错了？”", portrait: "acheng", character: "澄", scene: "counter", sceneLabel: "门边 · 阿澄" }
    ];
  }
  if (night.number === 1 && firstNightPhase() === "sale") {
    return [
      { speaker: "旁白", text: "雾港的雨敲着玻璃。今晚先做一件最普通的事：替柜台前的客人结账。", scene: "rain", sceneLabel: "第一夜 · 雾港公交站" },
      { speaker: "旁白", text: "三件商品已经放好。点商品扫码，收下五十元，再把零钱找给客人。柜台上的每个动作都会留下痕迹。", scene: "counter", sceneLabel: "柜台 · 第一笔交易" }
    ];
  }
  const steps = [
    {
      speaker: "旁白",
      text: `第 ${night.number} 夜，${night.place}。${night.weather}。店里的六盏灯一盏一盏亮起来。`,
      scene: "rain",
      sceneLabel: `第 ${night.number} 夜 · ${night.place}`
    },
    {
      speaker: "旁白",
      text: "柜台下的包裹轻轻动了一下。里面有一页信，认出了门外的人。",
      scene: "counter",
      sceneLabel: "包裹 · 一页信"
    }
  ];

  if (night.number === 2 && state.firstNightExperience.anomalyChoice) {
    const echo = {
      cancel: "昨夜你按下取消，收银机却仍留着一笔未完成记录。新世界的第一盏灯亮起时，那行字也跟着亮了。",
      force: "昨夜你强制结算的零元交易还夹在收据里。新世界的第一盏灯亮起时，纸上的名字更清楚了。",
      print: "昨夜打印的交易记录跟着店到了这里。纸尾的“收件人待定”没有褪色，像在等有人亲口说出名字。"
    };
    steps.push({ speaker: "旁白", text: echo[state.firstNightExperience.anomalyChoice], scene: "counter", sceneLabel: "柜台 · 从雾港带来的记录" });
  }

  if (arc) {
    steps.push({
      speaker: arc.name,
      text: arc.waiting,
      character: arc.initial,
      portrait: arc.id,
      role: arc.role,
      scene: sceneByArc[arc.id] || "counter",
      sceneLabel: `门外 · ${arc.name}`
    });
  } else {
    steps.push({
      speaker: first.name,
      text: first.line,
      character: first.initial,
      portrait: portraitIdForName(first.name),
      role: first.arrival,
      scene: first.avatarClass || "counter",
      sceneLabel: `门外 · ${first.name}`
    });
  }

  steps.push({
    speaker: "旁白",
    text: night.number === 1
      ? "五个人都在等第一班车。包裹里有五封没有送出的信；这间店，是他们最后的地址。"
      : "他们还在等同一班车。只是每个人等的，不是同一件东西。",
    scene: "door",
    sceneLabel: "同一班车"
  });
  return steps;
}

function startNightOpening() {
  if (state.nightClosed || state.finished) {
    return;
  }
  finaleMode = "night-open";
  currentPastArc = null;
  finaleSteps = buildNightOpeningSteps();
  finaleIndex = 0;
  document.body.classList.add("finale-active");
  if (!elements.finaleDialog.open) {
    elements.finaleDialog.showModal();
  }
  showFinaleStep();
}

function pastUnlocked(arcId) {
  if (!arcId) {
    return false;
  }
  if ((state.pastSeen || []).includes(arcId)) {
    return true;
  }
  if ((state.metCharacters || []).includes(arcId)) return true;
  const rule = PAST_UNLOCK_RULES[arcId];
  return Boolean(rule && hasAnyFlag(rule.flags));
}

function pastHint(arcId) {
  return PAST_UNLOCK_RULES[arcId]?.hint || "先在柜台前为这个人做一件会被记住的事。";
}

function pastUnlockNote(arcId) {
  return PAST_UNLOCK_RULES[arcId]?.done || "这段过去已经可以进入。";
}

function playerConnectionForArc(arcId, arc) {
  if (!pastUnlocked(arcId) && !(state.pastSeen || []).includes(arcId)) {
    return "你还没有在柜台前做出能让 TA 记住你的那件事。";
  }
  const connections = {
    acheng: [
      [["doorUmbrella"], "你把她的伞留在门边。她知道，至少有人愿意替她守一会儿。"],
      [["oldPhoto"], "你收好那张旧照片，没有替她删掉等待，只让那段过去有了一个能被看见的位置。"],
      [["achengRoad"], "你没有替她结束等待，只把她没来得及对母亲说的话一件件听完。"],
      [
        ["achengLetGo", "achengForward", "achengLetter", "achengClosure", "achengStillWaiting"],
        "你陪她走到能自己决定“继续等”还是“带走伞”的地方。"
      ]
    ],
    shen: [
      [["unopenedCoffee"], "你把第二罐咖啡留在柜台上，没有催他收起那个空座位。"],
      [["shenReunion"], "你替他留住那罐咖啡，让一句迟到很久的话终于有机会被打开。"],
      [
        ["shenClosed", "shenHasTicket", "shenSits", "shenClosedLoop", "shenStillWaiting"],
        "你陪他坐到末班车以后，没有用一句“别等了”替他做决定。"
      ],
      [
        ["shenOffDuty", "shenTicketLit", "shenPostcard", "shenDrives", "shenBadgeKept", "shenSecondCoffee"],
        "你让他在某一夜不必发车，也不必继续守着空站台。"
      ]
    ],
    clerk: [
      [["wageCoin"], "你收下那枚工资币，也把 0217 当成一个正在过日子的人。"],
      [["shelfTidy"], "你没有用工牌上的编号判断她，而是记住了那双把货架整理整齐的手。"],
      [["clerkRested", "clerkRoadRest", "clerkSlept"], "你没有让她继续值班，只给了她一个可以坐下来的地方。"],
      [
        ["clerkNote", "clerkBadge", "clerkOffDuty", "clerkLeaves", "clerkNamed", "clerkClosure"],
        "你看过工牌背后的人，也记住了她叫林晚。"
      ]
    ],
    xiaoman: [
      [["sunnyPromise", "honestRain"], "你认真回答了那一次天气，没有把她的明天当成一句敷衍。"],
      [
        ["xiaomanWarmStart", "warmMeal", "xiaomanWarmFinal", "xiaomanAte"],
        "你先问她今天有没有吃饭，而不是只问她还要不要继续等。"
      ],
      [
        ["tomorrowAccepted", "xiaomanSawSun", "xiaomanToday", "xiaomanSummerSix"],
        "你告诉她今天也可以结束，不必为了别人硬撑到明天。"
      ],
      [
        ["xiaomanRadio", "sunnyChannel", "quietRadio", "lastWeather", "summerBottle", "xiaomanStillWaiting"],
        "你陪她把杂音、晴天和没说完的明天一起听完。"
      ]
    ],
    traveler: [
      [["travelerPostcard"], "你给了他一个能写下名字的位置，没有只把他当成来路不明的人。"],
      [["travelerVoice", "travelerBottleGift"], "你让他听见瓶子里的“我到了”，也听见自己不是没有抵达。"],
      [
        ["travelerFinal", "parcelNamed", "parcelAddress", "travelerClosure"],
        "你替包裹找收件人，也替没有名字的人留下了一个能被叫住的地址。"
      ]
    ]
  };
  const match = (connections[arcId] || []).find(([flags]) => hasAnyFlag(flags));
  return match?.[1] || arc.toPlayer || "你在这间店里替 TA 做过一件会被记住的事。";
}

function buildPastSteps(arcId) {
  const arc = CONTENT.characterArcs[arcId];
  const sceneByArc = {
    acheng: "counter",
    shen: "shen",
    clerk: "clerk",
    xiaoman: "xiaoman",
    traveler: "traveler"
  };
  const scene = sceneByArc[arcId] || "counter";
  const steps = [
    {
      speaker: "旁白",
      text: ({
        acheng: "阿澄松开伞柄。门边的雨声忽然变得很远，玻璃上浮起另一场雨。",
        shen: "沈伯的手停在咖啡罐上。拉环轻响的一瞬，你听见很久以前的一次报站。",
        clerk: "她低头看着工牌。柜台的灯闪了一下，照出另一张还没交完的值班表。",
        xiaoman: "小满抱紧饭盒。热气散开，门外的天气像一本旧日历，慢慢往前翻。",
        traveler: "旅人摸了摸包裹的折痕。邮戳的墨迹在灯下晕开，一段没有地址的路浮了出来。"
      })[arcId] || `你听见了${arc.name}没说完的话。`,
      scene: "rain",
      sceneLabel: `过去 · ${arc.name}`
    },
    {
      speaker: arc.name,
      text: arc.summary,
      character: arc.initial,
      portrait: arcId,
      role: arc.role,
      scene,
      sceneLabel: `过去 · ${arc.name}`
    }
  ];

  (arc.past || []).forEach((paragraph) => {
    splitVnLines(paragraph).forEach((line) => {
      steps.push({
        speaker: "过去",
        text: line,
        character: arc.initial,
        portrait: arcId,
        role: arc.name,
        scene,
        sceneLabel: `过去 · ${arc.name}`
      });
    });
  });

  (arc.pastQuotes || []).forEach((quote) => {
    steps.push({
      speaker: arc.name,
      text: quote,
      character: arc.initial,
      portrait: arcId,
      role: arc.role,
      scene,
      sceneLabel: `过去 · ${arc.name}`
    });
  });

  if (arc.toPlayer) {
    steps.push({
      speaker: arc.name,
      text: playerConnectionForArc(arcId, arc),
      character: arc.initial,
      portrait: arcId,
      role: arc.role,
      scene,
      sceneLabel: `过去 · ${arc.name}`
    });
  }

  steps.push({
    speaker: "旁白",
    text: "你回到柜台。门外还有人在等。",
    scene: "counter",
    sceneLabel: "回到现在"
  });
  return steps;
}

function buildMainlinePastSteps(arcId, segment) {
  const arc = CONTENT.characterArcs[arcId];
  const opening = buildPastSteps(arcId)[0];
  const steps = [opening];
  splitVnLines(arc.past[segment] || arc.summary).forEach((text) => steps.push({
    speaker: "旁白", text, character: arc.initial, portrait: arcId,
    role: arc.role, scene: arcId === "acheng" ? "counter" : arcId,
    sceneLabel: `${arc.name} · ${["那时的日常", "没有说完的事", "眼前的这个人"][segment]}`
  }));
  if (arc.pastQuotes?.[segment]) steps.push({
    speaker: arc.name, text: arc.pastQuotes[segment], character: arc.initial, portrait: arcId,
    role: arc.role, scene: arcId === "acheng" ? "counter" : arcId, sceneLabel: `${arc.name} · 没说出口的话`
  });
  if (segment === 2) steps.push({
    speaker: "旁白", text: playerConnectionForArc(arcId, arc), character: arc.initial,
    portrait: arcId, role: arc.role, scene: "counter", sceneLabel: "回到眼前"
  });
  steps.push({speaker:"旁白",text:"门铃轻轻响了一声。你回到这一夜的柜台，刚才的话还留在这里。",scene:"counter",sceneLabel:"回到现在"});
  return steps;
}

function startPastScene(arcId, segment = null) {
  if (!pastUnlocked(arcId)) {
    return;
  }
  const tradeDialog = document.querySelector("#trade-dialog");
  pastReturnDialogId = elements.characterDialog.open
    ? "character-dialog"
    : tradeDialog?.open
      ? "trade-dialog"
      : null;
  if (pastReturnDialogId === "character-dialog") {
    closeDialog(elements.characterDialog);
  } else if (pastReturnDialogId === "trade-dialog") {
    closeDialog(tradeDialog);
  }
  currentPastArc = arcId;
  currentPastSegment = segment;
  finaleMode = "past";
  finaleSteps = segment === null ? buildPastSteps(arcId) : buildMainlinePastSteps(arcId, segment);
  finaleIndex = 0;
  document.body.classList.add("finale-active");
  if (!elements.finaleDialog.open) {
    elements.finaleDialog.showModal();
  }
  showFinaleStep();
}

function characterEndingData(id) {
  const arc = CONTENT.characterArcs[id];
  const variant = (CONTENT.characterEndingVariants?.[id] || []).find((item) =>
    (item.requiresFlags || []).every((flag) => Boolean(state.flags[flag])) &&
    (item.excludesFlags || []).every((flag) => !state.flags[flag])
  );
  return variant || CONTENT.finale.characters[id][state.flags[arc.closureFlag] ? "resolved" : "unresolved"];
}

function buildFinaleSteps(choice) {
  const data = CONTENT.finale;
  const sceneByArc = {
    acheng: "counter",
    shen: "shen",
    clerk: "clerk",
    xiaoman: "xiaoman",
    traveler: "traveler"
  };
  const steps = [
    {
      speaker: "旁白",
      text: data.opening[0],
      scene: "rain",
      sceneLabel: "终章 · 第一班车"
    },
    {
      speaker: "旁白",
      text: data.opening[1],
      scene: "counter",
      sceneLabel: "终章 · 柜台中央"
    }
  ];

  ["acheng", "shen", "clerk", "xiaoman", "traveler"].forEach((id) => {
    const arc = CONTENT.characterArcs[id];
    const resolved = Boolean(state.flags[arc.closureFlag]);
    const ending = characterEndingData(id);
    steps.push({
      speaker: arc.name,
      text: ending.text,
      title: ending.title,
      character: arc.initial,
      portrait: id,
      role: arc.role,
      scene: sceneByArc[id] || "counter",
      sceneLabel: `终章 · ${arc.name}`
    });
  });

  const overall = overallFinaleData(choice);
  steps.push({
    speaker: "旁白",
    text: overall.text,
    title: overall.title,
    scene: choice === "sealParcel" ? "door" : "counter",
    sceneLabel: "终章 · 总体结局"
  });

  const unresolved = unresolvedCharacterArcs();
  if (choice === "openParcel" && unresolved.length > 0 && unresolved.length < 5) {
    steps.push({
      speaker: "旁白",
      text: `还没读到自己的那一页：${unresolved.map((arc) => arc.name).join("、")}。`,
      scene: "counter",
      sceneLabel: "终章 · 没有读完的页"
    });
  }

  steps.push({
    speaker: "旁白",
    text: data.closing,
    scene: "rain",
    sceneLabel: "终章 · 店又向前走了一夜"
  });
  steps.push({
    speaker: "旁白",
    text: "如果你终于学会了告别，",
    scene: "rain",
    sceneLabel: "终章 · 开场时的提问"
  });
  steps.push({
    speaker: "旁白",
    text: "你还愿意付出同样的代价吗？",
    scene: "rain",
    sceneLabel: "终章 · 留给你的回答"
  });
  return steps;
}

function startFinale(choice) {
  finaleMode = "finale";
  currentPastArc = null;
  finaleChoice = choice;
  finaleSteps = buildFinaleSteps(choice);
  finaleIndex = 0;
  document.body.classList.add("finale-active");
  if (!elements.finaleDialog.open) {
    elements.finaleDialog.showModal();
  }
  showFinaleStep();
}

function visibleSpeaker(speaker) {
  return speaker && !["旁白", "主角", "你"].includes(speaker) ? speaker : "";
}

function setStorySpeaker(nameplate, dialogue, speaker) {
  const name = visibleSpeaker(speaker);
  nameplate.textContent = name;
  nameplate.hidden = !name;
  dialogue.classList.toggle("is-unvoiced", !name);
}

function showFinaleStep() {
  const step = finaleSteps[finaleIndex];
  if (!step) {
    finishFinale();
    return;
  }
  clearTimeout(finaleTimer);
  finaleTypeComplete = false;
  finaleCurrentText = step.text || "";
  elements.finaleStage.dataset.scene = step.scene || "rain";
  elements.finaleStage.dataset.art = sceneArtForStep(step.scene || "rain");
  preloadNextStoryArt(finaleSteps, finaleIndex, "rain");
  elements.finaleSceneLabel.textContent = step.sceneLabel || "终章 · 第一班车";
  setStorySpeaker(elements.finaleSpeaker, elements.finaleDialogue, step.speaker);
  elements.finaleCharacter.hidden = !step.character;
  elements.finaleCharacterInitial.textContent = step.character || "";
  elements.finaleCharacterRole.textContent = step.role || visibleSpeaker(step.speaker);
  const portraitName = step.portrait && CONTENT.characterArcs[step.portrait]
    ? CONTENT.characterArcs[step.portrait].name
    : step.speaker;
  showPortraitIn(elements.finaleCharacterPortrait, step.character ? portraitName : "");
  elements.finaleNext.hidden = true;
  elements.finaleHint.textContent = "点击或按空格继续";
  elements.finaleContinue.textContent = finaleIndex >= finaleSteps.length - 1
    ? (finaleMode === "night-open" ? "开门营业" : finaleMode === "past" ? "回到柜台" : "查看收据与结局")
    : "继续";
  state.reading = {
    kind: finaleMode,
    step: finaleIndex,
    ...(finaleMode === "past" ? { arc: currentPastArc, returnDialog: pastReturnDialogId, segment: currentPastSegment } : {}),
    ...(finaleMode === "finale" ? { choice: finaleChoice } : {})
  };
  logVnLine(step.speaker, finaleCurrentText, step.sceneLabel || "终章");
  saveState();
  typeFinaleText(finaleCurrentText);
}

function typeFinaleText(text) {
  elements.finaleText.textContent = "";
  elements.finaleNext.hidden = true;
  const characters = Array.from(text);
  if (characters.length === 0) {
    completeFinaleText();
    return;
  }
  if (settings.textSpeed === "instant" || settings.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elements.finaleText.textContent = text;
    completeFinaleText();
    return;
  }

  let index = 0;
  const tick = () => {
    const character = characters[index];
    if (index % 3 === 0 && !"。！？，、；：".includes(character)) {
      playSfx("type");
    }
    const glyph = document.createElement("span");
    glyph.className = "vn-char";
    glyph.textContent = character;
    elements.finaleText.append(glyph);
    index += 1;
    if (index >= characters.length) {
      completeFinaleText();
      return;
    }
    finaleTimer = window.setTimeout(tick, characterRevealDelay(character));
  };
  tick();
}

function completeFinaleText() {
  clearTimeout(finaleTimer);
  if (elements.finaleText.textContent !== finaleCurrentText) {
    elements.finaleText.textContent = finaleCurrentText;
  }
  finaleTypeComplete = true;
  elements.finaleNext.hidden = false;
  elements.finaleHint.textContent = finaleIndex >= finaleSteps.length - 1
    ? (finaleMode === "night-open" ? "准备好后开门" : finaleMode === "past" ? "准备好后回到柜台" : "准备好后结束终章")
    : "点击或按空格继续";
}

function advanceFinale() {
  if (!elements.finaleDialog.open) {
    return;
  }
  if (!finaleTypeComplete) {
    completeFinaleText();
    playSfx("advance");
    return;
  }
  if (finaleIndex >= finaleSteps.length - 1) {
    finishFinale();
    return;
  }
  finaleIndex += 1;
  showFinaleStep();
  playSfx("advance");
}

function finishFinale() {
  state.reading = null;
  clearTimeout(finaleTimer);
  closeDialog(elements.finaleDialog);
  document.body.classList.remove("finale-active");
  if (finaleMode === "night-open") {
    state.openedNights ||= [];
    if (!state.openedNights.includes(currentNight().number)) {
      state.openedNights.push(currentNight().number);
    }
    saveState();
    render();
    playSfx("door");
    elements.customerActions.querySelector("button")?.focus({ preventScroll: true });
    return;
  }
  if (finaleMode === "past") {
    const pastArc = currentPastArc;
    const arc = pastArc ? CONTENT.characterArcs[pastArc] : null;
    const returnDialogId = pastReturnDialogId;
    state.pastSeen ||= [];
    state.pastProgress ||= {};
    if (pastArc) state.pastProgress[pastArc] = currentPastSegment === null ? 3 : Math.max(state.pastProgress[pastArc] || 0, currentPastSegment + 1);
    if (pastArc && state.pastProgress[pastArc] === 3 && !state.pastSeen.includes(pastArc)) {
      state.pastSeen.push(pastArc);
    }
    const pastAchievement = state.pastSeen.length === 5
      ? unlockAchievement("all-pasts")
      : false;
    saveState();
    render();
    if (returnDialogId === "mainline") {
      currentPastArc = null;
      currentPastSegment = null;
      pastReturnDialogId = null;
      acknowledgeFeedback();
      return;
    }
    if (returnDialogId === "character-dialog") {
      renderCharacters(pastArc);
    }
    const openTrade = document.querySelector("#trade-dialog");
    const tradePastButton = returnDialogId === "trade-dialog"
      ? openTrade.querySelector("[data-guest-past]")
      : null;
    if (tradePastButton && arc) {
      tradePastButton.textContent = `重看${arc.name}的过去`;
      tradePastButton.dataset.pastDirect = "true";
    }
    if (returnDialogId === "trade-dialog" && openTrade && !openTrade.open) {
      if (state.pendingFeedback) restorePendingFeedback();
      else openTrade.showModal();
    } else if (returnDialogId === "character-dialog" && !elements.characterDialog.open) {
      elements.characterDialog.showModal();
    }
    currentPastArc = null;
    currentPastSegment = null;
    pastReturnDialogId = null;
    playSfx("page");
    if (arc && !pastAchievement) {
      showToast(`${arc.name}的过去已经记进人物档案。`);
    }
    return;
  }
  saveState();
  showSummary();
  playSfx("page");
}

function showSummary() {
  const night = currentNight();
  if (night.number === 1) {
    ChapterTransition.prepare("station");
    ChapterTransition.prepare("summer");
  }
  if (night.number === 8) {
    playSfx("door");
    window.GameAudio?.fadeAmbience();
  } else {
    playSfx("success");
  }
  const route = currentRoute();
  const requirement = nightPassRequirement(night);
  const ticketEarned = ticketAwardedForNight(night.number);
  const dialog = document.querySelector("#summary-dialog");
  const body = document.querySelector("#summary-body");
  const transactions = state.transactions.filter((item) => item.night === night.number);
  const total = transactions.reduce((sum, item) => sum + item.amount, 0);
  const closingMemory = state.memories.at(-1)?.text || "今晚没有留下记忆。";
  const servedNames = night.cast
    .filter((guest) => state.served[guest.id])
    .map((guest) => guest.name)
    .join("、") || "无";
  const transactionRows = transactions.length > 0
    ? transactions.map((item) => `
        <li>
          <span>${item.customer} · ${item.label}</span>
          <span>${item.amount < 0 ? `−¥${Math.abs(item.amount)}` : `¥${item.amount}`}</span>
        </li>
      `).join("")
    : `<li><span>今晚没有完成交易</span><span>¥0</span></li>`;
  const detailRows = receiptRows()
    .map(([label, value]) => `<li><span>${label}</span><span>${value}</span></li>`)
    .join("");

  let actions = "";
  let ending = "";
  let finaleRecap = "";
  const ticketCostLabel = state.tickets > 0 ? "1 张车票" : "无票漂流 · -¥5";
  const passCopy = requirement.met
    ? `通行条件已达成。${requirement.channel}给了你一张车票。`
    : "通行条件未达成。没有拿到车票，出发时店会无票漂流，并损失 ¥5。";
  if (night.number === 1) {
    actions = `
      <p class="receipt-route-copy">${passCopy} 咖啡罐上的站名和伞尖的温水指向两个方向。下一站只能先去一个地方。</p>
      <div class="route-choices">
        <button class="keepsake-button" type="button" data-next-route="station">
          <span>
            <strong>前往无眠车站</strong>
            <span>${CONTENT.routes.station.clue}</span>
          </span>
          <span class="route-cost">${ticketCostLabel}</span>
        </button>
        <button class="keepsake-button" type="button" data-next-route="summer">
          <span>
            <strong>前往倒着走的夏天</strong>
            <span>${CONTENT.routes.summer.clue}</span>
          </span>
          <span class="route-cost">${ticketCostLabel}</span>
        </button>
      </div>
    `;
  } else if (night.number < 8) {
    const nextNight = nightAtIndex(state.nightIndex + 1);
    const routeCopy = state.tickets <= 0
      ? `${passCopy} 店会放弃方向，被动漂移到下一处。`
      : night.number === 2
        ? `${route.summary} 明天，店会再向里走一夜。`
        : night.number === 3
          ? "两条线索在前方短暂汇合。导航失效后，店会停在没有名字的公路边。"
          : `门外还有${nextNight.weather}。第 ${nextNight.number} 夜会从${nextNight.place}重新亮灯。`;
    actions = `
      <p class="receipt-route-copy">${passCopy} ${routeCopy}</p>
      <button class="primary-button" type="button" id="next-night">${state.tickets <= 0 ? `无票漂流 · 第 ${nextNight.number} 夜 · -¥5` : `前往第 ${nextNight.number} 夜 · ${nextNight.place}`}</button>
    `;
  } else {
    const unresolved = unresolvedCharacterArcs();
    const overall = overallFinaleData(state.closingChoice);
    const recapRows = ["acheng", "shen", "clerk", "xiaoman", "traveler"].map((id) => {
      const arc = CONTENT.characterArcs[id];
      const resolved = Boolean(state.flags[arc.closureFlag]);
      const item = characterEndingData(id);
      return `
        <div class="finale-recap-row">
          <div>
            <strong>${arc.name}</strong>
            <span>${item.title}</span>
          </div>
          <p>${item.text}</p>
        </div>
      `;
    }).join("");
    finaleRecap = `
      <section class="finale-recap">
        <h3>终章 · 人物结局</h3>
        ${recapRows}
      </section>
    `;
    ending = `
      <div class="ending-card">
        <span>${overall.title}</span>
        <p>${overall.text}</p>
      </div>
    `;
    actions = `
      <button class="secondary-button" type="button" id="replay-finale">重看终章</button>
      <button class="secondary-button" type="button" id="summary-characters">查看人物档案</button>
      <button class="primary-button" type="button" id="restart-night">从第一夜重新开始</button>
    `;
  }

  body.innerHTML = `
    <div class="receipt">
      <div class="receipt-brand">
        <span>WORLD'S END · 营业收据</span>
        <h2 id="summary-title">第 ${night.number} 夜，打烊了</h2>
        <span>${night.place} · ${clockLabel()}</span>
      </div>
      <div class="receipt-rule"></div>
      <ul class="receipt-list">
        ${transactionRows}
        ${state.suppliesCost > 0 ? `<li><span>补货支出</span><span>-¥${state.suppliesCost}</span></li>` : ""}
        ${detailRows}
        <li><span>上车条件</span><span>${requirement.met ? "已达成" : "未达成"}</span></li>
        <li><span>拿到的车票</span><span>${night.number === 8 ? "最后一夜" : ticketEarned ? "获得 1 张" : "没有获得"}</span></li>
        <li><span>手上的车票</span><span>${state.tickets} 张</span></li>
        <li><span>今晚回来的人</span><span>${servedNames}</span></li>
        <li><span>今晚记住的事</span><span>${state.memories.filter((item) => item.night === night.number).length} 件</span></li>
      </ul>
      <div class="receipt-total">
        <span>交易净收入</span>
        <strong>${total < 0 ? `−¥${Math.abs(total)}` : `¥${total}`}</strong>
      </div>
      <div class="receipt-cash">
        <span>打烊时现金</span>
        <span>¥${state.cash}</span>
      </div>
      <div class="receipt-rule"></div>
      <div class="receipt-memory">
        <span>最后留下</span>
        ${closingMemory}
      </div>
      ${finaleRecap}
      ${ending}
      <div class="receipt-actions receipt-actions-stack">
        ${actions}
        ${night.number < 8 ? '<button class="text-button" type="button" id="restart-night">重新走完首章</button>' : ""}
      </div>
    </div>
  `;

  body.querySelectorAll("[data-next-route]").forEach((button) => {
    button.addEventListener("click", () => startNextNight(button.dataset.nextRoute));
  });
  body.querySelector("#next-night")?.addEventListener("click", () => startNextNight());
  body.querySelector("#summary-characters")?.addEventListener("click", () => {
    closeDialog(dialog);
    openCharacterDialog();
  });
  body.querySelector("#replay-finale")?.addEventListener("click", () => {
    closeDialog(dialog);
    startFinale(state.closingChoice);
  });
  body.querySelector("#restart-night")?.addEventListener("click", requestNewGame);
  openDialog(dialog);
  dialog.scrollTop = 0;
  window.requestAnimationFrame(() => {
    dialog.scrollTop = 0;
  });
}

function startNextNight(routeId = null) {
  if (!state.nightClosed || state.nightIndex >= 7 || state.departure) return;
  if (state.nightIndex === 0 && state.exploration) {
    if (!Object.hasOwn(CONTENT.routes, routeId)) return;
    state.departure = routeId;
    saveState();
    playDeparture();
    return;
  }
  enterNextNight(routeId);
}

function playDeparture() {
  const route = state.departure;
  closeDialog(document.querySelector("#summary-dialog"));
  ChapterTransition.play({
    root: document.querySelector("#chapter-transition"),
    route,
    soundEnabled: !settings.muted && settings.master > 0 && settings.sfx > 0,
    onFinish() {
      if (!state.nightClosed || state.departure !== route) return;
      state.departure = null;
      enterNextNight(route);
    }
  });
}

function enterNextNight(routeId) {
  if (!state.nightClosed || state.nightIndex >= 7) {
    return;
  }
  state.pendingFeedback = null;

  if (state.nightIndex === 0) {
    if (!routeId || !CONTENT.routes[routeId]) {
      return;
    }
    state.route = routeId;
  }
  playSfx("door");
  window.GameAudio?.restoreAmbience();

  const hasTicket = state.tickets > 0;
  if (hasTicket) {
    state.tickets -= 1;
  } else {
    state.flags.lostDrift = true;
    state.cash = Math.max(0, state.cash - 5);
  }
  state.nightIndex += 1;
  state.time = SHIFT_LENGTH;
  introduceLocalStock(currentNight());
  state.stage = currentNight().cast[0].id;
  state.served = {};
  state.suppliesCost = 0;
  state.skippedGuest = null;
  state.skippedGuests = [];
  state.closingChoice = null;
  state.nightClosed = false;
  state.finished = false;
  addMemory(
    hasTicket
      ? `店在${currentNight().place}重新亮起了六盏灯。`
      : `没有车票。店沿着雾里的线索漂到${currentNight().place}，路上花去了最多 ¥5。`
  );
  captureChapterEntry();
  closeDialog(document.querySelector("#summary-dialog"));
  commit();
  if (state.nightIndex === 1) unlockAchievement(routeId === "station" ? "station-route" : "summer-route");
  window.scrollTo({ top: 0, behavior: "instant" });
  if (!state.openedNights.includes(currentNight().number)) {
    startNightOpening();
  } else {
    showToast(hasTicket
      ? `第 ${currentNight().number} 夜：${currentNight().place}`
      : "没有车票，店被动漂移，损失 ¥5。");
  }
}

function startPrologue() {
  const reading = state.reading?.kind === "prologue" ? state.reading : null;
  prologueIndex = reading?.step || 0;
  prologueBranch = reading?.branch || null;
  renderPrologueStep(reading?.line || 0);
}

function resumeReading() {
  const reading = state.reading;
  if (!reading) return false;
  if (reading.kind === "prologue") {
    openIntroDialog();
    return true;
  }
  finaleMode = reading.kind;
  currentPastArc = reading.kind === "past" ? reading.arc : null;
  currentPastSegment = reading.kind === "past" ? reading.segment ?? null : null;
  pastReturnDialogId = reading.kind === "past"
    ? reading.returnDialog === "mainline" ? "mainline" : state.pendingFeedback ? "trade-dialog" : "character-dialog"
    : null;
  finaleChoice = reading.kind === "finale" ? reading.choice : null;
  finaleSteps = reading.kind === "past" ? currentPastSegment === null ? buildPastSteps(reading.arc) : buildMainlinePastSteps(reading.arc, currentPastSegment)
    : reading.kind === "night-open" ? buildNightOpeningSteps()
      : buildFinaleSteps(reading.choice);
  finaleIndex = Math.min(reading.step, finaleSteps.length - 1);
  document.body.classList.add("finale-active");
  elements.finaleDialog.showModal();
  showFinaleStep();
  return true;
}

function openIntroDialog() {
  document.body.classList.add("intro-active");
  startPrologue();
  openDialog(document.querySelector("#intro-dialog"));
}

function renderPrologueStep(resumeLine = 0) {
  const step = CONTENT.prologue.steps[prologueIndex];
  if (!step) {
    return;
  }

  clearTimeout(typeTimer);
  const text = step.branch ? step.branch[prologueBranch] : step.text;
  prologueLines = splitVnLines(text || "");
  prologueLineIndex = Math.min(resumeLine, Math.max(0, prologueLines.length - 1));
  typeComplete = false;

  elements.vnStage.dataset.scene = step.scene || "counter";
  elements.vnStage.dataset.art = sceneArtForStep(step.scene || "counter");
  preloadNextStoryArt(CONTENT.prologue.steps, prologueIndex, "counter");
  elements.vnSceneLabel.textContent = step.sceneLabel;
  setStorySpeaker(elements.vnSpeaker, elements.vnDialogue, step.speaker);
  elements.vnCharacter.hidden = !step.character;
  elements.vnCharacterInitial.textContent = step.character || "";
  elements.vnCharacterRole.textContent = visibleSpeaker(step.speaker);
  showPortraitIn(elements.vnCharacterPortrait, step.character ? step.speaker : "");
  elements.vnChoices.replaceChildren();
  elements.vnChoices.hidden = true;
  elements.vnTips.replaceChildren();
  elements.vnTips.hidden = true;
  elements.startShift.hidden = true;
  elements.vnNext.hidden = true;
  elements.vnSkip.hidden = Boolean(step.finish);
  elements.vnHint.textContent = "点击或按空格继续";

  if (step.choices) {
    step.choices.forEach((choice) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "vn-choice";
      button.innerHTML = `
        <strong>${choice.label}</strong>
        <span>${choice.detail}</span>
      `;
      button.addEventListener("click", () => choosePrologueOption(choice));
      elements.vnChoices.append(button);
    });
  }

  showPrologueLine();
}

function splitVnLines(text) {
  const raw = Array.from(text.matchAll(/[^。！？；\n]+[。！？；]?[”』"’]?/g))
    .map((match) => match[0].trim())
    .filter(Boolean);
  const lines = [];
  raw.forEach((line) => {
    const previous = lines[lines.length - 1];
    const canMerge = previous &&
      previous.length < 12 &&
      !/[？！]$/.test(previous) &&
      previous.length + line.length <= 34;
    if (canMerge) {
      lines[lines.length - 1] = previous + line;
    } else {
      lines.push(line);
    }
  });
  return lines;
}

function showPrologueLine() {
  const step = CONTENT.prologue.steps[prologueIndex];
  const line = prologueLines[prologueLineIndex] || "";
  currentPrologueText = line;
  typeComplete = false;
  state.reading = { kind: "prologue", step: prologueIndex, line: prologueLineIndex, branch: prologueBranch };
  logVnLine(step.speaker, line, step.sceneLabel);
  saveState();
  typePrologueText(line);
}

function typePrologueText(text) {
  elements.vnText.textContent = "";
  elements.vnNext.hidden = true;
  const characters = Array.from(text);
  if (characters.length === 0) {
    completePrologueText();
    return;
  }
  if (settings.textSpeed === "instant" || settings.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elements.vnText.textContent = text;
    completePrologueText();
    return;
  }

  let index = 0;
  const tick = () => {
    const character = characters[index];
    if (index % 3 === 0 && !"。！？，、；：".includes(character)) {
      playSfx("type");
    }
    const glyph = document.createElement("span");
    glyph.className = "vn-char";
    glyph.textContent = character;
    elements.vnText.append(glyph);
    index += 1;
    if (index >= characters.length) {
      completePrologueText();
      return;
    }
    typeTimer = window.setTimeout(tick, characterRevealDelay(character));
  };
  tick();
}

function characterRevealDelay(character) {
  const speedFactor = settings.textSpeed === "slow" ? 1.7 : settings.textSpeed === "fast" ? 0.5 : 1;
  let base = 26;
  if ("。！？".includes(character)) {
    base = 190;
  } else if ("，、；：".includes(character)) {
    base = 95;
  } else if (character === "…") {
    base = 160;
  } else if ("”』」".includes(character)) {
    base = 70;
  }
  return Math.max(9, Math.round(base * speedFactor));
}

function completePrologueText() {
  clearTimeout(typeTimer);
  if (elements.vnText.textContent !== currentPrologueText) {
    elements.vnText.textContent = currentPrologueText;
  }
  typeComplete = true;
  const step = CONTENT.prologue.steps[prologueIndex];
  const onLastLine = prologueLineIndex >= prologueLines.length - 1;

  if (onLastLine && step.tips) {
    elements.vnTips.replaceChildren();
    step.tips.forEach((tip) => {
      const item = document.createElement("li");
      item.textContent = tip;
      elements.vnTips.append(item);
    });
  }
  elements.vnTips.hidden = !(onLastLine && step.tips);
  elements.vnChoices.hidden = !(onLastLine && step.choices);
  elements.startShift.hidden = !(onLastLine && step.finish);
  elements.vnNext.hidden = onLastLine && (step.choices || step.finish);

  if (onLastLine && step.choices) {
    elements.vnHint.textContent = "选择一个回应";
  } else if (onLastLine && step.finish) {
    elements.vnHint.textContent = "准备好后打开店门";
  } else {
    elements.vnHint.textContent = "点击或按空格继续";
  }
}

function advancePrologue() {
  const step = CONTENT.prologue.steps[prologueIndex];
  if (!step) {
    return;
  }
  if (!typeComplete) {
    completePrologueText();
    playSfx("advance");
    return;
  }
  if (prologueLineIndex < prologueLines.length - 1) {
    prologueLineIndex += 1;
    showPrologueLine();
    playSfx("advance");
    return;
  }
  if (step.choices || step.finish) {
    return;
  }
  prologueIndex += 1;
  playSfx("page");
  renderPrologueStep();
}

function choosePrologueOption(choice) {
  prologueBranch = choice.id;
  state.flags[choice.flag] = true;
  logVnChoice(choice.label);
  playSfx("page");
  prologueIndex += 1;
  renderPrologueStep();
}

function finishPrologue() {
  state.reading = null;
  clearTimeout(typeTimer);
  playSfx("door");
  const prologueMemories = {
    shelf: "你醒来后先检查了货架，发现商品在这里似乎不只有一种用途。",
    door: "你醒来后先听见了门外的呼吸。第一夜还没有开始，已经有人在等。",
    hands: "你醒来后先看了看自己的手。你想不起过去，但这双手知道怎样把灯打开。"
  };
  if (prologueBranch && !state.flags.prologueMemoryWritten) {
    addMemory(prologueMemories[prologueBranch]);
    state.flags.prologueMemoryWritten = true;
  }
  state.introSeen = true;
  state.openedNights ||= [];
  if (!state.openedNights.includes(1)) {
    state.openedNights.push(1);
  }
  saveState();
  closeDialog(document.querySelector("#intro-dialog"));
  document.body.classList.remove("intro-active");
  render();
  elements.customerActions.querySelector("button")?.focus({ preventScroll: true });
}

function logVnLine(speaker, text, sceneLabel) {
  sceneLabel ||= "";
  if (!text) {
    return;
  }
  const last = vnHistory.at(-1);
  if (last?.type === "line" && last.speaker === speaker && last.text === text && last.sceneLabel === sceneLabel) return;
  vnHistory.push({ type: "line", speaker, text, sceneLabel });
  if (vnHistory.length > 300) {
    vnHistory.splice(0, vnHistory.length - 300);
  }
}

function logVnChoice(label) {
  if (!label) {
    return;
  }
  vnHistory.push({ type: "choice", speaker: "你", text: label });
  if (vnHistory.length > 300) {
    vnHistory.splice(0, vnHistory.length - 300);
  }
}

function openHistoryDialog() {
  renderHistory();
  const dialog = elements.historyDialog;
  if (!dialog.open) {
    dialog.showModal();
  }
}

function renderHistory() {
  const list = elements.historyList;
  list.replaceChildren();
  if (vnHistory.length === 0) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = "还没有说过的话。序章与柜台前的对话会记在这里。";
    list.append(empty);
    return;
  }

  vnHistory.forEach((entry) => {
    const item = document.createElement("div");
    item.className = `history-entry${entry.type === "choice" ? " is-choice" : ""}`;
    item.innerHTML = `
      <div class="history-entry-head">
        ${visibleSpeaker(entry.speaker) ? `<strong>${visibleSpeaker(entry.speaker)}</strong>` : ""}
        <span>${entry.sceneLabel || ""}</span>
      </div>
      <p>${entry.text}</p>
    `;
    list.append(item);
  });
  list.scrollTop = list.scrollHeight;
}

function characterArcIdForName(name) {
  const entry = Object.entries(CONTENT.characterArcs).find(([, arc]) => arc.name === name);
  return entry ? entry[0] : null;
}

function markCharacterMet(name) {
  const id = characterArcIdForName(name);
  if (!id) {
    return false;
  }
  state.metCharacters ||= [];
  if (state.metCharacters.includes(id)) {
    return false;
  }
  state.metCharacters.push(id);
  return true;
}

function renderCharacterCount() {
  if (!elements.characterNavCount) {
    return;
  }
  const total = Object.keys(CONTENT.characterArcs).length;
  const met = (state.metCharacters || []).length;
  elements.characterNavCount.textContent = `遇见 ${met}/${total}`;
}

function openCharacterDialog(expandId) {
  renderCharacters(expandId);
  if (!elements.characterDialog.open) {
    elements.characterDialog.showModal();
  }
}

function openSettingsDialog() {
  renderSettings();
  if (!elements.settingsDialog.open) {
    elements.settingsDialog.showModal();
    elements.settingsDialog.scrollTop = 0;
  }
}

function renderSettings() {
  const master = Math.round(settings.master * 100);
  const bgm = Math.round(settings.bgm * 100);
  const sfx = Math.round(settings.sfx * 100);
  elements.settingMaster.value = String(master);
  elements.settingBgm.value = String(bgm);
  elements.settingSfx.value = String(sfx);
  elements.settingMasterValue.textContent = `${master}%`;
  elements.settingBgmValue.textContent = `${bgm}%`;
  elements.settingSfxValue.textContent = `${sfx}%`;
  elements.settingMuted.checked = settings.muted;
  elements.settingReducedMotion.checked = settings.reducedMotion;
  document.querySelector("#setting-guide-mode").value = settings.guideMode;
  document.querySelectorAll("[data-text-speed]").forEach((button) => {
    const selected = button.dataset.textSpeed === settings.textSpeed;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function renderCharacters(expandId) {
  const list = elements.characterList;
  if (!list) {
    return;
  }
  list.replaceChildren();
  const met = state.metCharacters || [];
  const finalReveal = Boolean(state.finished && state.closingChoice === "openParcel");

  Object.entries(CONTENT.characterArcs).forEach(([id, arc]) => {
    const unlocked = met.includes(id) || finalReveal || pastUnlocked(id);
    const card = document.createElement("article");
    card.className = `character-card${unlocked ? " is-unlocked" : " is-locked"}`;
    card.dataset.characterId = id;

    if (!unlocked) {
      card.innerHTML = `
        <div class="character-card-head">
          <span class="character-avatar">${arc.initial || "?"}</span>
          <span class="character-summary">
            <strong>${arc.name}</strong>
            <span>还没有接待过</span>
          </span>
        </div>
        <p class="character-locked-note">${arc.lockedHint || "在柜台前接待这个人，才能读到完整前史。"}</p>
      `;
      list.append(card);
      return;
    }

    const letterUnlocked = finalReveal;
    const seenPast = (state.pastSeen || []).includes(id);
    const secretsSeen = finalReveal || (state.pastProgress?.[id] >= 3 && state.nightIndex >= 3);
    card.innerHTML = `
      <details>
        <summary class="character-card-head">
          <span class="character-avatar">${arc.initial || arc.name.slice(0, 1)}</span>
          <span class="character-summary">
            <strong>${arc.name}${secretsSeen && arc.realName ? ` · ${arc.realName}` : ""}</strong>
            <span>${arc.role || ""}</span>
          </span>
          <span class="character-question">${arc.question}</span>
        </summary>
        <div class="character-body">
          <p class="character-summary-line">${arc.summary || ""}</p>
          ${arc.innerVoice ? `<blockquote class="character-self-voice">${arc.innerVoice}</blockquote>` : ""}
          <div class="character-past-entry">
            ${seenPast
              ? `<button class="secondary-button character-past-button" type="button" data-character-past="${id}">回看已经历的片段</button>
                 <p>这段过去已经在你们的交谈中发生，记在这里供你回看。</p>`
              : `<p class="character-past-locked">继续在柜台前听 TA 说话。属于 TA 的过去会在故事里自然出现。</p>`}
          </div>
          <div class="character-note">
            <strong>在等什么</strong>
            <p>${secretsSeen ? arc.waiting || "" : arc.question}</p>
          </div>
          <div class="character-note">
            <strong>留下的东西</strong>
            <p>${arc.keepsake || ""}</p>
          </div>
          <div class="character-note">
            <strong>说话方式</strong>
            <p>${arc.voice || ""}</p>
          </div>
          ${secretsSeen ? `<div class="character-relationship-grid">
            <div class="character-note character-connection">
              <strong>TA 和谁有关</strong>
              <p>${arc.connection || ""}</p>
            </div>
            <div class="character-note character-player-link">
              <strong>你和 TA</strong>
              <p>${playerConnectionForArc(id, arc)}</p>
            </div>
          </div>` : ""}
          <div class="character-note">
            <strong>性格与动作</strong>
            <p>${arc.personality || ""}</p>
          </div>
          ${letterUnlocked ? `
            <blockquote class="character-letter">
              <span>包裹里的那一页</span>
              <p>${arc.letter || ""}</p>
            </blockquote>
          ` : `
            <div class="character-note">
              <strong>包裹里的那一页</strong>
              <p>还压在包裹最底下。只有真正拆开包裹之后，才能读到。</p>
            </div>
          `}
        </div>
      </details>
    `;
    if (id === expandId) {
      card.querySelector("details").open = true;
    }
    card.querySelector("[data-character-past]")?.addEventListener("click", () => {
      startPastScene(id);
    });
    list.append(card);
  });
}

function openMemoryDialog() {
  const dialog = document.querySelector("#memory-dialog");
  const list = document.querySelector("#memory-list");
  const intro = document.querySelector("#memory-intro");
  const wrapper = document.createElement("div");
  wrapper.className = "memory-list";

  if (state.memories.length === 0) {
    wrapper.innerHTML = `
      <div class="memory-empty-large">
        还没有记录。接待一位常客，或者让一件商品离开货架。
      </div>
    `;
  } else {
    state.memories.forEach((memory, index) => {
      const entry = document.createElement("div");
      entry.className = "memory-entry";
      entry.innerHTML = `
        <div>
          <p>${memory.text}</p>
          <time>第 ${memory.night || 1} 夜 · ${memory.place || "雾港公交站"} · ${memory.time}</time>
        </div>
      `;
      wrapper.append(entry);
      console.assert(entry.textContent.length > 0, `Memory ${index} must have text`);
    });
  }

  list.replaceChildren(wrapper);
  intro.hidden = state.memories.length > 0;
  openDialog(dialog);
}

function openDialog(dialog) {
  dialogIds.forEach((id) => {
    const other = document.querySelector(`#${id}`);
    if (other !== dialog && other.open) {
      other.close();
    }
  });
  if (!dialog.open) {
    dialog.showModal();
  }
}

function closeDialog(dialog) {
  if (dialog?.open) {
    dialog.close();
  }
}

function resetGame() {
  saveWriteBlocked = false;
  clearTimeout(typeTimer);
  clearTimeout(finaleTimer);
  vnHistory.length = 0;
  window.GameAudio?.restoreAmbience();
  state = createInitialState();
  dialogIds.forEach((id) => closeDialog(document.querySelector(`#${id}`)));
  closeDialog(elements.characterDialog);
  closeDialog(elements.historyDialog);
  closeDialog(elements.settingsDialog);
  document.body.classList.remove("finale-active");
  saveState();
  render();
  if (!state.introSeen) {
    openIntroDialog();
  } else {
    showToast("首章从第一夜重新开始了。");
  }
}

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => {
    closeDialog(document.querySelector(`#${button.dataset.close}`));
  });
});

dialogIds.forEach((id) => {
  const dialog = document.querySelector(`#${id}`);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog && id !== "intro-dialog" && id !== "interlude-dialog" && id !== "finale-dialog") {
      dialog.close();
    }
  });
});

document.querySelector("#intro-dialog").addEventListener("cancel", (event) => {
  event.preventDefault();
});
elements.interludeDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
});
elements.finaleDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
});
elements.finaleDialogue.addEventListener("click", (event) => {
  if (!event.target.closest("button")) {
    advanceFinale();
  }
});
elements.finaleStage.addEventListener("click", advanceFinale);
elements.finaleContinue.addEventListener("click", advanceFinale);
elements.vnDialogue.addEventListener("click", (event) => {
  if (!event.target.closest("button")) {
    advancePrologue();
  }
});
elements.vnStage.addEventListener("click", advancePrologue);
elements.vnHistory.addEventListener("click", openHistoryDialog);
elements.vnSettings.addEventListener("click", openSettingsDialog);
elements.vnSkip.addEventListener("click", finishPrologue);
elements.startShift.addEventListener("click", finishPrologue);
elements.historyDialog.addEventListener("click", (event) => {
  if (event.target === elements.historyDialog) {
    elements.historyDialog.close();
  }
});
elements.characterDialog.addEventListener("click", (event) => {
  if (event.target === elements.characterDialog) {
    elements.characterDialog.close();
  }
});
elements.settingsDialog.addEventListener("click", (event) => {
  if (event.target === elements.settingsDialog) {
    elements.settingsDialog.close();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.key !== " " && event.key !== "Enter") {
    return;
  }
  if (
    elements.historyDialog.open ||
    elements.settingsDialog.open ||
    document.querySelector("#nav-dialog")?.open ||
    document.querySelector("#help-dialog")?.open ||
    document.querySelector("#achievement-dialog")?.open
  ) {
    return;
  }
  if (elements.finaleDialog.open) {
    event.preventDefault();
    advanceFinale();
    return;
  }
  if (!document.querySelector("#intro-dialog").open) {
    return;
  }
  if (
    event.key === "Enter" &&
    event.target instanceof Element &&
    event.target.closest("button")
  ) {
    return;
  }
  if (
    event.key === " " &&
    event.target instanceof Element &&
    event.target.closest("#vn-choices, #start-shift")
  ) {
    return;
  }
  event.preventDefault();
  advancePrologue();
});
document.querySelector("#open-chapter-replay").addEventListener("click", openChapterReplay);
document.querySelector("#chapter-replay-active").addEventListener("click", openChapterReplay);
document.querySelector("#new-game-button").addEventListener("click", requestNewGame);
document.querySelector("#continue-game-button").addEventListener("click", continueGame);
document.querySelector("#confirm-new-game").addEventListener("click", startNewGameFromTitle);
document.querySelector("#open-help").addEventListener("click", () => openDialog(document.querySelector("#help-dialog")));
document.querySelector("#open-achievements").addEventListener("click", () => {
  renderAchievements();
  openDialog(document.querySelector("#achievement-dialog"));
});
document.querySelector("#open-settings").addEventListener("click", openSettingsDialog);
document.querySelector("#open-settings-nav").addEventListener("click", openSettingsDialog);
document.querySelector("#v7-open-settings").addEventListener("click", openSettingsDialog);
document.querySelector("#v7-open-memory").addEventListener("click", openMemoryDialog);
document.querySelector("#brand-home").addEventListener("click", (event) => {
  event.preventDefault();
  showTitleScreen();
});
document.querySelector("#open-closing").addEventListener("click", openClosingDialog);
document.querySelector("#revisit-shop").addEventListener("click", () => {
  const canRevisit = usesFirstNightScenes() ? state.firstNightExperience.combinedClues : state.exploration?.solved;
  if (!canRevisit || state.nightIndex !== 0 || state.nightClosed) return;
  state.revisitingShop = true;
  commit();
  document.querySelector("#exploration-root button")?.focus({ preventScroll: true });
});
document.querySelector("#next-step-button")?.addEventListener("click", performGuidedStep);
document.querySelector("#open-memory").addEventListener("click", openMemoryDialog);
document.querySelector("#open-characters").addEventListener("click", () => openCharacterDialog());
document.querySelector("#open-memory-secondary").addEventListener("click", openMemoryDialog);
document.querySelector("#open-nav").addEventListener("click", () => openDialog(document.querySelector("#nav-dialog")));
document.querySelector("#mobile-memory").addEventListener("click", () => {
  closeDialog(document.querySelector("#nav-dialog"));
  openMemoryDialog();
});
document.querySelector("#mobile-characters").addEventListener("click", () => {
  closeDialog(document.querySelector("#nav-dialog"));
  openCharacterDialog();
});
document.querySelector("#mobile-return-title").addEventListener("click", () => {
  closeDialog(document.querySelector("#nav-dialog"));
  showTitleScreen();
});
document.querySelector("#mobile-settings").addEventListener("click", () => {
  closeDialog(document.querySelector("#nav-dialog"));
  openSettingsDialog();
});
document.querySelector("#reset-side").addEventListener("click", requestNewGame);

const volumeBindings = [
  ["master", elements.settingMaster, elements.settingMasterValue],
  ["bgm", elements.settingBgm, elements.settingBgmValue],
  ["sfx", elements.settingSfx, elements.settingSfxValue]
];
volumeBindings.forEach(([key, input, output]) => {
  input.addEventListener("input", () => {
    settings[key] = Number(input.value) / 100;
    output.textContent = `${input.value}%`;
    saveSettings();
  });
});
elements.settingMuted.addEventListener("change", () => {
  settings.muted = elements.settingMuted.checked;
  saveSettings();
});
elements.settingReducedMotion.addEventListener("change", () => {
  settings.reducedMotion = elements.settingReducedMotion.checked;
  saveSettings();
});
document.querySelectorAll("[data-text-speed]").forEach((button) => {
  button.addEventListener("click", () => {
    settings.textSpeed = button.dataset.textSpeed;
    saveSettings();
    renderSettings();
  });
});
document.querySelector("#setting-guide-mode").addEventListener("change", event => {
  settings.guideMode = event.target.value;
  saveSettings();
  render();
});
document.querySelector("#setting-test-sound").addEventListener("click", () => {
  playSfx("success");
});

// Keep the native button activation; the attribute follows the physical press.
let heldButton = null;
let pressInput = null;

function beginButtonPress(event, input) {
  const button = event.target instanceof Element && event.target.closest("button:enabled");
  if (!button) return;
  releaseButtonPress();
  heldButton = button;
  pressInput = input;
  button.setAttribute("data-button-down", "");
}

function releaseButtonPress() {
  heldButton?.removeAttribute("data-button-down");
  heldButton = null;
  pressInput = null;
}

window.addEventListener("pointerdown", (event) => {
  if (event.isPrimary && event.button === 0) beginButtonPress(event, event.pointerId);
}, {capture: true, passive: true});
for (const type of ["pointerup", "pointercancel"]) {
  window.addEventListener(type, (event) => {
    if (pressInput === event.pointerId) releaseButtonPress();
  }, {capture: true, passive: true});
}
document.addEventListener("pointerout", (event) => {
  const related = event.relatedTarget instanceof Node ? event.relatedTarget : null;
  if (pressInput === event.pointerId && event.pointerType === "mouse" &&
      heldButton.contains(event.target) && !heldButton.contains(related)) {
    releaseButtonPress();
  }
});
document.addEventListener("keydown", (event) => {
  if (!event.repeat && (event.key === " " || event.key === "Enter")) beginButtonPress(event, event.key);
}, true);
document.addEventListener("keyup", (event) => {
  if (pressInput === event.key) releaseButtonPress();
}, true);
document.addEventListener("focusout", (event) => {
  if (event.target === heldButton && typeof pressInput === "string") releaseButtonPress();
});
window.addEventListener("blur", releaseButtonPress);

document.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest("button:enabled")) {
    playSfx("ui");
  }
});
window.addEventListener("pointerdown", () => {
  audioUnlocked = true;
}, { once: true });
window.addEventListener("keydown", () => {
  audioUnlocked = true;
}, { once: true });
applyAudioSettings();
applyMotionSetting();

render();
showTitleScreen();

const previewMode = new URLSearchParams(window.location.search).get("preview");
if (previewMode === "night") {
  document.querySelector("#game-title")?.remove();
  state = createInitialState();
  state.introSeen = true;
  state.memories = [
    {
      text: "阿澄把透明雨伞留在门边，说明天再来拿。",
      time: "22:40",
      night: 1,
      place: "雾港公交站"
    }
  ];
  elements.titleScreen.hidden = true;
  document.body.classList.remove("title-active");
  render();
}
if (previewMode === "finale") {
  state.route = "station";
  state.nightIndex = 7;
  state.finished = true;
  state.closingChoice = "openParcel";
  state.flags = {
    parcelOnCounter: true,
    achengClosure: true,
    xiaomanClosure: true
  };
  elements.titleScreen.hidden = true;
  document.body.classList.remove("title-active");
  startFinale("openParcel");
}
