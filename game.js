const DECK_TARGET = 12;
const DECK_MAX_COPY = 4;
const HERO_HP = 25;
const BOARD_LIMIT = 5;

const cardPool = [
  { key: "scout", name: "白羽斥候", cost: 1, atk: 1, hp: 2, text: "低費鋪場" },
  { key: "spear", name: "重甲槍兵", cost: 2, atk: 2, hp: 3, text: "標準前排" },
  { key: "archer", name: "烈弓射手", cost: 3, atk: 3, hp: 2, text: "中速輸出" },
  { key: "cavalry", name: "虎豹騎", cost: 4, atk: 4, hp: 3, text: "壓制型武將" },
  { key: "vanguard", name: "先鋒都尉", cost: 5, atk: 5, hp: 5, text: "高費中堅" },
  { key: "guardian", name: "龍膽衛", cost: 6, atk: 6, hp: 7, text: "後期主力" }
];

const state = {
  selectedDeck: Object.fromEntries(cardPool.map((c) => [c.key, 0])),
  battle: null,
  running: false
};

const ui = {
  deckList: document.querySelector("#deckList"),
  deckCount: document.querySelector("#deckCount"),
  autoFillBtn: document.querySelector("#autoFillBtn"),
  resetDeckBtn: document.querySelector("#resetDeckBtn"),
  startBattleBtn: document.querySelector("#startBattleBtn"),
  playerHp: document.querySelector("#playerHp"),
  enemyHp: document.querySelector("#enemyHp"),
  playerEnergy: document.querySelector("#playerEnergy"),
  playerMaxEnergy: document.querySelector("#playerMaxEnergy"),
  enemyEnergy: document.querySelector("#enemyEnergy"),
  enemyMaxEnergy: document.querySelector("#enemyMaxEnergy"),
  playerDeckSize: document.querySelector("#playerDeckSize"),
  enemyDeckSize: document.querySelector("#enemyDeckSize"),
  playerHandSize: document.querySelector("#playerHandSize"),
  enemyHandSize: document.querySelector("#enemyHandSize"),
  turnNumber: document.querySelector("#turnNumber"),
  battleState: document.querySelector("#battleState"),
  nextTurnBtn: document.querySelector("#nextTurnBtn"),
  autoRunBtn: document.querySelector("#autoRunBtn"),
  newMatchBtn: document.querySelector("#newMatchBtn"),
  playerBoard: document.querySelector("#playerBoard"),
  enemyBoard: document.querySelector("#enemyBoard"),
  battleLog: document.querySelector("#battleLog")
};

function shuffle(arr) {
  const list = [...arr];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function totalDeckCount() {
  return Object.values(state.selectedDeck).reduce((a, b) => a + b, 0);
}

function updateDeckCountUI() {
  const count = totalDeckCount();
  ui.deckCount.textContent = String(count);
  ui.startBattleBtn.disabled = count !== DECK_TARGET;
}

function adjustDeck(key, delta) {
  const count = totalDeckCount();
  const current = state.selectedDeck[key];
  if (delta > 0) {
    if (count >= DECK_TARGET || current >= DECK_MAX_COPY) return;
    state.selectedDeck[key] += 1;
  } else {
    if (current <= 0) return;
    state.selectedDeck[key] -= 1;
  }
  renderDeckBuilder();
}

function resetDeck() {
  cardPool.forEach((c) => {
    state.selectedDeck[c.key] = 0;
  });
  renderDeckBuilder();
}

function autoFillDeck() {
  resetDeck();
  let remaining = DECK_TARGET;
  while (remaining > 0) {
    for (const c of cardPool) {
      if (remaining === 0) break;
      if (state.selectedDeck[c.key] >= DECK_MAX_COPY) continue;
      state.selectedDeck[c.key] += 1;
      remaining -= 1;
    }
  }
  renderDeckBuilder();
}

function renderDeckBuilder() {
  ui.deckList.innerHTML = "";
  cardPool.forEach((card) => {
    const row = document.createElement("div");
    row.className = "deck-row";
    row.innerHTML = `
      <h4>${card.name}</h4>
      <p>費用 ${card.cost}｜攻 ${card.atk} / 血 ${card.hp}</p>
      <p>${card.text}</p>
      <div class="counter">
        <button data-act="minus">-</button>
        <strong>${state.selectedDeck[card.key]}</strong>
        <button data-act="plus">+</button>
      </div>
    `;

    row.querySelector('[data-act="minus"]').addEventListener("click", () => adjustDeck(card.key, -1));
    row.querySelector('[data-act="plus"]').addEventListener("click", () => adjustDeck(card.key, 1));
    ui.deckList.append(row);
  });
  updateDeckCountUI();
}

function buildDeckFromSelection(selection) {
  const result = [];
  for (const c of cardPool) {
    const n = selection[c.key] || 0;
    for (let i = 0; i < n; i += 1) {
      result.push({
        id: crypto.randomUUID(),
        key: c.key,
        name: c.name,
        cost: c.cost,
        atk: c.atk,
        hp: c.hp,
        maxHp: c.hp
      });
    }
  }
  return shuffle(result);
}

function makeEnemyDeck() {
  const dummy = {};
  cardPool.forEach((c) => {
    dummy[c.key] = 0;
  });

  let remaining = DECK_TARGET;
  while (remaining > 0) {
    const c = cardPool[Math.floor(Math.random() * cardPool.length)];
    if (dummy[c.key] >= DECK_MAX_COPY) continue;
    dummy[c.key] += 1;
    remaining -= 1;
  }

  return buildDeckFromSelection(dummy);
}

function initBattle() {
  const playerDeck = buildDeckFromSelection(state.selectedDeck);
  const enemyDeck = makeEnemyDeck();

  state.battle = {
    turn: 1,
    over: false,
    winner: null,
    player: {
      hp: HERO_HP,
      energy: 0,
      maxEnergy: 0,
      deck: playerDeck,
      hand: [],
      board: []
    },
    enemy: {
      hp: HERO_HP,
      energy: 0,
      maxEnergy: 0,
      deck: enemyDeck,
      hand: [],
      board: []
    }
  };

  draw(state.battle.player, 3);
  draw(state.battle.enemy, 3);
  addLog("對局開始：雙方完成配牌，進入自動戰鬥。", true);
  setBattleControls(true);
  renderBattle();
}

function draw(side, n = 1) {
  for (let i = 0; i < n; i += 1) {
    if (!side.deck.length) return;
    side.hand.push(side.deck.pop());
  }
}

function addLog(text, clear = false) {
  if (clear) ui.battleLog.innerHTML = "";
  const p = document.createElement("p");
  p.textContent = `• ${text}`;
  ui.battleLog.prepend(p);
}

function setBattleControls(enabled) {
  ui.nextTurnBtn.disabled = !enabled;
  ui.autoRunBtn.disabled = !enabled;
  ui.newMatchBtn.disabled = !enabled;
}

function playUnitsAutomatically(side, tag) {
  let played = true;
  while (played) {
    played = false;
    const idx = side.hand.findIndex((c) => c.cost <= side.energy);
    if (idx >= 0 && side.board.length < BOARD_LIMIT) {
      const card = side.hand.splice(idx, 1)[0];
      side.energy -= card.cost;
      side.board.push({ ...card });
      addLog(`${tag} 召喚 ${card.name}（${card.atk}/${card.hp}）。`);
      played = true;
    }
  }
}

function resolveAttacks(attackerSide, defenderSide, attackerTag, defenderTag) {
  for (const unit of attackerSide.board) {
    if (unit.hp <= 0) continue;

    const defender = defenderSide.board.find((u) => u.hp > 0);
    if (defender) {
      defender.hp -= unit.atk;
      unit.hp -= defender.atk;
      addLog(`${attackerTag} ${unit.name} 攻擊 ${defenderTag} ${defender.name}。`);
      if (defender.hp <= 0) addLog(`${defenderTag} ${defender.name} 陣亡。`);
      if (unit.hp <= 0) addLog(`${attackerTag} ${unit.name} 陣亡。`);
    } else {
      defenderSide.hp -= unit.atk;
      addLog(`${attackerTag} ${unit.name} 直擊主公造成 ${unit.atk} 傷害。`);
      if (defenderSide.hp <= 0) break;
    }
  }

  attackerSide.board = attackerSide.board.filter((u) => u.hp > 0);
  defenderSide.board = defenderSide.board.filter((u) => u.hp > 0);
}

function checkWinner() {
  const b = state.battle;
  if (b.player.hp <= 0 && b.enemy.hp <= 0) {
    b.over = true;
    b.winner = "draw";
  } else if (b.enemy.hp <= 0) {
    b.over = true;
    b.winner = "player";
  } else if (b.player.hp <= 0) {
    b.over = true;
    b.winner = "enemy";
  }

  if (b.over) {
    const msg = b.winner === "draw" ? "平手" : b.winner === "player" ? "我方勝利" : "敵方勝利";
    addLog(`戰鬥結束：${msg}`);
    ui.battleState.textContent = `已結束（${msg}）`;
  }
}

function runOneTurn() {
  if (!state.battle || state.battle.over) return;
  const { player, enemy } = state.battle;

  addLog(`第 ${state.battle.turn} 回合開始`);

  for (const side of [player, enemy]) {
    side.maxEnergy = Math.min(10, side.maxEnergy + 1);
    side.energy = side.maxEnergy;
    draw(side, 1);
  }

  playUnitsAutomatically(player, "我方");
  playUnitsAutomatically(enemy, "敵方");

  resolveAttacks(player, enemy, "我方", "敵方");
  checkWinner();
  if (!state.battle.over) {
    resolveAttacks(enemy, player, "敵方", "我方");
    checkWinner();
  }

  state.battle.turn += 1;
  renderBattle();
}

async function autoRunToEnd() {
  if (!state.battle || state.battle.over || state.running) return;
  state.running = true;
  ui.nextTurnBtn.disabled = true;
  ui.autoRunBtn.disabled = true;

  while (state.battle && !state.battle.over) {
    runOneTurn();
    await new Promise((resolve) => window.setTimeout(resolve, 280));
  }

  state.running = false;
  setBattleControls(true);
  ui.nextTurnBtn.disabled = state.battle?.over;
  ui.autoRunBtn.disabled = state.battle?.over;
}

function renderBoard(sideEl, units) {
  sideEl.innerHTML = "";
  for (const u of units) {
    const card = document.querySelector("#unitTemplate").content.firstElementChild.cloneNode(true);
    card.querySelector(".name").textContent = u.name;
    card.querySelector(".stats").textContent = `${u.atk} / ${u.hp}`;
    sideEl.append(card);
  }
}

function renderBattle() {
  const b = state.battle;
  if (!b) return;

  ui.playerHp.textContent = Math.max(0, b.player.hp);
  ui.enemyHp.textContent = Math.max(0, b.enemy.hp);
  ui.playerEnergy.textContent = b.player.energy;
  ui.playerMaxEnergy.textContent = b.player.maxEnergy;
  ui.enemyEnergy.textContent = b.enemy.energy;
  ui.enemyMaxEnergy.textContent = b.enemy.maxEnergy;
  ui.playerDeckSize.textContent = b.player.deck.length;
  ui.enemyDeckSize.textContent = b.enemy.deck.length;
  ui.playerHandSize.textContent = b.player.hand.length;
  ui.enemyHandSize.textContent = b.enemy.hand.length;
  ui.turnNumber.textContent = b.turn;
  ui.battleState.textContent = b.over ? "已結束" : "進行中";

  ui.nextTurnBtn.disabled = b.over || state.running;
  ui.autoRunBtn.disabled = b.over || state.running;

  renderBoard(ui.playerBoard, b.player.board);
  renderBoard(ui.enemyBoard, b.enemy.board);
}

ui.autoFillBtn.addEventListener("click", autoFillDeck);
ui.resetDeckBtn.addEventListener("click", resetDeck);
ui.startBattleBtn.addEventListener("click", initBattle);
ui.nextTurnBtn.addEventListener("click", runOneTurn);
ui.autoRunBtn.addEventListener("click", autoRunToEnd);
ui.newMatchBtn.addEventListener("click", () => {
  if (totalDeckCount() === DECK_TARGET) initBattle();
});

renderDeckBuilder();
