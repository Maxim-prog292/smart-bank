const TOTAL_COINS = 10;
const COIN_VALUE = 10;
const INACTIVITY_TIMEOUT = 60 * 1000;

const banks = [
  {
    id: "spend",
    title: "Трачу",
    caption: "Деньги на радость сегодня",
    color: "#d89c65",
  },
  {
    id: "save",
    title: "Коплю",
    caption: "Деньги на мечту",
    color: "#8fb3d7",
  },
  {
    id: "help",
    title: "Помогаю",
    caption: "Деньги на доброе дело",
    color: "#91bd87",
  },
];

const choices = {
  spend: [
    { id: "sweets", title: "Вкусняшки", text: "Конфеты или мороженое", price: 20, icon: "А" },
    { id: "toy", title: "Игрушка", text: "Игрушка или настольная игра", price: 50, icon: "Б" },
    { id: "book", title: "Книга", text: "Книга или раскраска", price: 30, icon: "В" },
  ],
  save: [
    { id: "bike", title: "Велосипед", text: "Или самокат для прогулок", price: 50, icon: "А" },
    { id: "gift", title: "Подарок", text: "Для друга или семьи", price: 30, icon: "Б" },
    { id: "dream", title: "Большая игрушка", text: "Настоящая мечта", price: 40, icon: "В" },
  ],
  help: [
    { id: "animals", title: "Животные", text: "Корм для бездомных животных", price: 10, icon: "А" },
    { id: "children", title: "Дети", text: "Подарок ребенку в детский дом", price: 10, icon: "Б" },
    { id: "school", title: "Школа", text: "Помощь в школе или классе", price: 10, icon: "В" },
  ],
};

const endings = {
  sweets: "вкусняшки",
  toy: "игрушку",
  book: "книгу",
  bike: "велосипед",
  gift: "подарок для близких",
  dream: "большую игрушку мечты",
  animals: "корм для животных",
  children: "подарок ребенку",
  school: "помощь школе или классу",
};

let currentScreen = "distribution";
let selectedCoin = null;
let inactivityTimer = 0;
let coinOwners = Array(TOTAL_COINS).fill(null);
let selectedChoices = { spend: null, save: null, help: null };
let dragState = null;

const app = document.querySelector(".app");
const screenTitle = document.getElementById("screenTitle");
const budgetLabel = document.getElementById("budgetLabel");
const storyText = document.getElementById("storyText");
const tipBox = document.getElementById("tipBox");
const coinTray = document.getElementById("coinTray");
const banksEl = document.getElementById("banks");
const choiceStage = document.getElementById("choiceStage");
const choiceGrid = document.getElementById("choiceGrid");
const summaryScreen = document.getElementById("summaryScreen");
const summaryCard = document.getElementById("summaryCard");
const summaryLines = document.getElementById("summaryLines");
const backButton = document.getElementById("backButton");
const mainButton = document.getElementById("mainButton");
const saveButton = document.getElementById("saveButton");
const restartButton = document.getElementById("restartButton");
const messagePanel = document.getElementById("messagePanel");
const messageEyebrow = document.getElementById("messageEyebrow");
const messageTitle = document.getElementById("messageTitle");
const messageText = document.getElementById("messageText");
const messageButton = document.getElementById("messageButton");
const startPanel = document.getElementById("startPanel");
const startButton = document.getElementById("startButton");

function blockBrowserEvents() {
  ["contextmenu", "selectstart", "dragstart"].forEach((eventName) => {
    document.addEventListener(eventName, (event) => event.preventDefault());
  });

  document.addEventListener(
    "touchmove",
    (event) => {
      event.preventDefault();
    },
    { passive: false },
  );

  document.addEventListener("keydown", (event) => {
    const blockedKeys = ["F5", "F11", "F12"];
    const blockedCombo =
      (event.ctrlKey || event.metaKey) &&
      ["a", "c", "p", "r", "s", "u", "+", "-", "0"].includes(event.key.toLowerCase());

    if (blockedKeys.includes(event.key) || blockedCombo) {
      event.preventDefault();
    }
  });
}

function fitApp() {
  const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  app.style.transform = `scale(${scale})`;
  app.style.marginLeft = `${(window.innerWidth - 1920 * scale) / 2}px`;
  app.style.marginTop = `${(window.innerHeight - 1080 * scale) / 2}px`;
}

function requestFullscreenMode() {
  const target = document.documentElement;
  if (document.fullscreenElement || !target.requestFullscreen) return;
  target.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
}

function resetInactivityTimer() {
  window.clearTimeout(inactivityTimer);
  if (!startPanel.hidden) return;
  inactivityTimer = window.setTimeout(returnToStart, INACTIVITY_TIMEOUT);
}

function sumFor(bankId) {
  return coinOwners.filter((owner) => owner === bankId).length * COIN_VALUE;
}

function totalAssigned() {
  return coinOwners.filter(Boolean).length * COIN_VALUE;
}

function remainingMoney() {
  return TOTAL_COINS * COIN_VALUE - totalAssigned();
}

function everyBankHasMoney() {
  return banks.every((bank) => sumFor(bank.id) > 0);
}

function renderCoins() {
  coinTray.innerHTML = "";

  coinOwners.forEach((owner, index) => {
    const coin = document.createElement("button");
    coin.className = `coin${owner ? " assigned" : ""}${selectedCoin === index ? " selected" : ""}`;
    coin.textContent = "10 ₽";
    coin.dataset.index = index;
    coin.addEventListener("pointerdown", (event) => startCoinPointer(event, index));

    coinTray.append(coin);
  });
}

function renderBanks() {
  banksEl.innerHTML = "";

  banks.forEach((bank) => {
    const article = document.createElement("button");
    article.className = "bank";
    article.dataset.bank = bank.id;
    article.innerHTML = `
      <div class="bank-shape" style="--bank-color: ${bank.color}">
        <div class="bank-face" aria-hidden="true"><span></span><span></span></div>
      </div>
      <h2 class="bank-title">${bank.title}</h2>
      <p class="bank-count">${sumFor(bank.id)} ₽</p>
      <p class="bank-caption">${bank.caption}</p>
    `;

    article.addEventListener("click", () => assignSelectedCoin(bank.id));

    banksEl.append(article);
  });
}

function clearDropTargets() {
  document.querySelectorAll(".bank.drop-target").forEach((bank) => bank.classList.remove("drop-target"));
}

function startCoinPointer(event, index) {
  if (currentScreen !== "distribution") return;

  requestFullscreenMode();
  resetInactivityTimer();
  event.preventDefault();

  const source = event.currentTarget;
  dragState = {
    index,
    source,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
    ghost: null,
  };

  source.setPointerCapture(event.pointerId);
  source.addEventListener("pointermove", moveCoinPointer);
  source.addEventListener("pointerup", finishCoinPointer);
  source.addEventListener("pointercancel", cancelCoinPointer);
}

function moveCoinPointer(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;

  const dx = event.clientX - dragState.startX;
  const dy = event.clientY - dragState.startY;

  if (!dragState.moved && Math.hypot(dx, dy) < 10) return;

  if (!dragState.moved) {
    dragState.moved = true;
    dragState.source.classList.add("dragging-source");
    dragState.ghost = dragState.source.cloneNode(true);
    dragState.ghost.className = "coin coin-ghost";
    document.body.append(dragState.ghost);
  }

  dragState.ghost.style.left = `${event.clientX}px`;
  dragState.ghost.style.top = `${event.clientY}px`;

  const target = findBankAt(event.clientX, event.clientY);
  clearDropTargets();
  if (target) target.classList.add("drop-target");
}

function finishCoinPointer(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;

  const state = dragState;
  const target = findBankAt(event.clientX, event.clientY);
  cleanupCoinPointer();

  if (state.moved && target) {
    moveCoin(state.index, target.dataset.bank);
  } else if (!state.moved) {
    selectCoin(state.index);
  }
}

function cancelCoinPointer() {
  cleanupCoinPointer();
}

function cleanupCoinPointer() {
  if (!dragState) return;

  dragState.source.classList.remove("dragging-source");
  try {
    dragState.source.releasePointerCapture?.(dragState.pointerId);
  } catch {
    // The pointer may already be released by the browser.
  }
  dragState.source.removeEventListener("pointermove", moveCoinPointer);
  dragState.source.removeEventListener("pointerup", finishCoinPointer);
  dragState.source.removeEventListener("pointercancel", cancelCoinPointer);
  dragState.ghost?.remove();
  dragState = null;
  clearDropTargets();
}

function findBankAt(x, y) {
  return document.elementFromPoint(x, y)?.closest?.(".bank");
}

function selectCoin(index) {
  requestFullscreenMode();
  resetInactivityTimer();

  if (coinOwners[index]) {
    coinOwners[index] = null;
    selectedCoin = null;
  } else {
    selectedCoin = selectedCoin === index ? null : index;
  }

  renderDistribution();
}

function assignSelectedCoin(bankId) {
  requestFullscreenMode();
  resetInactivityTimer();
  if (selectedCoin === null) return;
  moveCoin(selectedCoin, bankId);
}

function moveCoin(index, bankId) {
  if (Number.isNaN(index)) return;
  coinOwners[index] = bankId;
  selectedCoin = null;
  renderDistribution();
}

function renderDistribution() {
  currentScreen = "distribution";
  app.classList.remove("focused-mode");
  selectedChoices = { spend: null, save: null, help: null };
  const isReady = remainingMoney() === 0 && everyBankHasMoney();
  screenTitle.textContent = "У тебя есть деньги!";
  budgetLabel.textContent = `${remainingMoney()} ₽`;
  storyText.textContent =
    "Привет! У тебя есть 100 рублей. Ты можешь потратить их, отложить на мечту или помочь кому-то. Распредели все монетки по трем копилкам.";
  tipBox.textContent = isReady
    ? "Отлично: в каждой копилке есть деньги. Можно идти дальше."
    : "Нажми на монетку и выбери копилку. В каждой копилке должна быть хотя бы одна монетка.";
  coinTray.hidden = false;
  banksEl.hidden = false;
  choiceStage.hidden = true;
  summaryScreen.hidden = true;
  backButton.hidden = true;
  mainButton.hidden = false;
  mainButton.textContent = "Готово";
  mainButton.disabled = !isReady;
  renderCoins();
  renderBanks();
}

function renderChoice(bankId) {
  currentScreen = bankId;
  app.classList.add("focused-mode");
  selectedCoin = null;

  const amount = sumFor(bankId);
  const titles = {
    spend: ["На что потратить?", `Ты решил потратить ${amount} рублей.`],
    save: ["На что копить?", `Ты отложил ${amount} рублей.`],
    help: ["Кому помочь?", `Ты решил отдать ${amount} рублей на доброе дело.`],
  };

  screenTitle.textContent = titles[bankId][0];
  budgetLabel.textContent = `${amount} ₽`;
  storyText.textContent = `${titles[bankId][1]} Выбери один вариант.`;
  tipBox.textContent =
    bankId === "save"
      ? "Если сейчас денег меньше цели, это все равно хороший старт: копить можно постепенно."
      : "Вариант попадет в твою личную финансовую историю.";

  coinTray.hidden = true;
  banksEl.hidden = true;
  choiceStage.hidden = false;
  summaryScreen.hidden = true;
  backButton.hidden = false;
  mainButton.hidden = false;
  mainButton.textContent = bankId === "help" ? "Показать итог" : "Дальше";
  mainButton.disabled = !selectedChoices[bankId];
  choiceGrid.innerHTML = "";

  choices[bankId].forEach((choice) => {
    const card = document.createElement("button");
    const isUnavailable = choice.price > amount;
    card.className = `choice-card${selectedChoices[bankId]?.id === choice.id ? " selected" : ""}${isUnavailable ? " unavailable" : ""}`;
    card.innerHTML = `
      <div>
        <div class="choice-icon">${choice.icon}</div>
        <h2>${choice.title}</h2>
        <p>${choice.text}</p>
      </div>
      <div class="choice-price">${choice.price} ₽</div>
    `;
    card.addEventListener("click", () => chooseOption(bankId, choice));
    choiceGrid.append(card);
  });
}

function chooseOption(bankId, choice) {
  requestFullscreenMode();
  resetInactivityTimer();

  if (choice.price > sumFor(bankId)) {
    showMessage(
      "Не хватает",
      "Ты на это не откладывал",
      "Для этого варианта нужно больше денег в этой копилке. Выбери то, на что хватает сейчас.",
      null,
    );
    return;
  }

  selectedChoices[bankId] = choice;
  renderChoice(bankId);

  if (bankId === "save" && choice.price > sumFor("save")) {
    showMessage(
      "Хороший старт",
      "Мечта любит привычку",
      "Чтобы накопить на это, нужно откладывать регулярно. У тебя уже есть начало!",
      null,
    );
  }
}

function nextScreen() {
  requestFullscreenMode();
  resetInactivityTimer();

  if (currentScreen === "distribution") {
    renderChoice("spend");
  } else if (currentScreen === "spend") {
    renderChoice("save");
  } else if (currentScreen === "save") {
    renderChoice("help");
  } else if (currentScreen === "help") {
    renderSummary();
  }
}

function goBack() {
  requestFullscreenMode();
  resetInactivityTimer();

  if (currentScreen === "spend") renderDistribution();
  if (currentScreen === "save") renderChoice("spend");
  if (currentScreen === "help") renderChoice("save");
  if (currentScreen === "summary") renderChoice("help");
}

function renderSummary() {
  currentScreen = "summary";
  app.classList.remove("focused-mode");
  const spend = selectedChoices.spend;
  const save = selectedChoices.save;
  const help = selectedChoices.help;

  screenTitle.textContent = "Твой финансовый итог";
  budgetLabel.textContent = "100 ₽";
  storyText.textContent = "Вот какая история получилась из твоих первых денег.";
  tipBox.textContent = "Можно сохранить карточку или начать заново и попробовать другой путь.";
  coinTray.hidden = true;
  banksEl.hidden = true;
  choiceStage.hidden = true;
  summaryScreen.hidden = false;
  backButton.hidden = true;
  mainButton.hidden = true;

  summaryLines.innerHTML = `
    <div class="summary-line">Ты потратил ${sumFor("spend")} рублей на ${endings[spend.id]}.</div>
    <div class="summary-line">Отложил ${sumFor("save")} рублей на ${endings[save.id]}.</div>
    <div class="summary-line">И помог ${sumFor("help")} рублями: выбрал ${endings[help.id]}.</div>
  `;
}

function showMessage(eyebrow, title, text, callback) {
  messageEyebrow.textContent = eyebrow;
  messageTitle.textContent = title;
  messageText.textContent = text;
  messagePanel.hidden = false;
  messageButton.onclick = () => {
    messagePanel.hidden = true;
    if (callback) callback();
  };
}

function restartGame() {
  coinOwners = Array(TOTAL_COINS).fill(null);
  selectedChoices = { spend: null, save: null, help: null };
  selectedCoin = null;
  cleanupCoinPointer();
  messagePanel.hidden = true;
  renderDistribution();
}

function returnToStart() {
  restartGame();
  startPanel.hidden = false;
}

function saveResultCard() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  const spend = selectedChoices.spend;
  const save = selectedChoices.save;
  const help = selectedChoices.help;

  ctx.fillStyle = "#fff8eb";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#8f6c3b";
  ctx.lineWidth = 14;
  ctx.strokeRect(34, 34, canvas.width - 68, canvas.height - 68);
  ctx.strokeStyle = "#d8bd82";
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 54, canvas.width - 108, canvas.height - 108);

  drawCardText(ctx, "Умная копилка", 600, 130, 72, "#2b2118", "700", "center");
  drawCardText(ctx, "100 рублей распределены с умом", 600, 202, 34, "#8f6c3b", "700", "center");
  drawCardLine(ctx, `Трачу: ${sumFor("spend")} ₽ на ${endings[spend.id]}`, 150, 330);
  drawCardLine(ctx, `Коплю: ${sumFor("save")} ₽ на ${endings[save.id]}`, 150, 440);
  drawCardLine(ctx, `Помогаю: ${sumFor("help")} ₽ - ${endings[help.id]}`, 150, 550);
  drawCardText(ctx, "Деньги можно тратить с умом, копить и помогать другим.", 600, 690, 34, "#4c3929", "400", "center");

  const link = document.createElement("a");
  link.download = "umnaya-kopilka-result.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function drawCardLine(ctx, text, x, y) {
  ctx.fillStyle = "#f1e0be";
  ctx.fillRect(x - 28, y - 44, 900, 76);
  ctx.fillStyle = "#b8893b";
  ctx.fillRect(x - 28, y - 44, 10, 76);
  drawCardText(ctx, text, x, y, 36, "#2b2118", "400", "left");
}

function drawCardText(ctx, text, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

startButton.addEventListener("click", () => {
  requestFullscreenMode();
  restartGame();
  startPanel.hidden = true;
  resetInactivityTimer();
});

mainButton.addEventListener("click", nextScreen);
backButton.addEventListener("click", goBack);
restartButton.addEventListener("click", restartGame);
saveButton.addEventListener("click", saveResultCard);
document.addEventListener("pointerdown", requestFullscreenMode, { once: true });
["pointerdown", "pointermove", "keydown"].forEach((eventName) => {
  document.addEventListener(eventName, resetInactivityTimer);
});
window.addEventListener("resize", fitApp);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && startPanel.hidden) {
    setTimeout(requestFullscreenMode, 200);
  }
});

blockBrowserEvents();
fitApp();
renderDistribution();
