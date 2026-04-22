const MAX_BOARD = 5;
const HERO_HP = 20;
const START_HAND = 3;
const DECK_SIZE = 30;

const unitPool = [
  { name: "白羽斥候", cost: 1, atk: 1, hp: 2, text: "低費鋪場。" },
  { name: "重甲槍兵", cost: 2, atk: 2, hp: 3, text: "標準前排。" },
  { name: "烈弓射手", cost: 3, atk: 3, hp: 2, text: "高攻低血。" },
  { name: "虎豹騎", cost: 4, atk: 4, hp: 3, text: "中期壓制。" },
  { name: "飛將突騎", cost: 5, atk: 5, hp: 4, text: "終結壓力。" },
  { name: "龍膽衛", cost: 6, atk: 6, hp: 6, text: "重型武將。" }
];

const spellPool = [
  { name: "火計", cost: 2, damage: 2, text: "對任一敵方目標造成 2 點傷害。" },
  { name: "突襲", cost: 3, damage: 3, text: "對任一敵方目標造成 3 點傷害。" }
];

const state = {
  turn: 1,
  active: "player",
  selectedAttackerId: null,
  player: null,
  enemy: null,
  over: false
};

const ui = {
  playerHp: document.querySelector("#playerHp"),
  enemyHp: document.querySelector("#enemyHp"),
  playerEnergy: document.querySelector("#playerEnergy"),
  playerMaxEnergy: document.querySelector("#playerMaxEnergy"),
  enemyEnergy: document.querySelector("#enemyEnergy"),
  enemyMaxEnergy: document.querySelector("#enemyMaxEnergy"),
  playerDeck: document.querySelector("#playerDeck"),
  enemyDeck: document.querySelector("#enemyDeck"),
  playerHandCount: document.querySelector("#playerHandCount"),
  enemyHand: document.querySelector("#enemyHand"),
  turnLabel: document.querySelector("#turnLabel"),
  activeLabel: document.querySelector("#activeLabel"),
  hint: document.querySelector("#hint"),
  playerBoard: document.querySelector("#playerBoard"),
  enemyBoard: document.querySelector("#enemyBoard"),
  playerHand: document.querySelector("#playerHand"),
  log: document.querySelector("#log"),
  endTurnBtn: document.querySelector("#endTurnBtn"),
  newGameBtn: document.querySelector("#newGameBtn"),
  enemyHeroCard: document.querySelector("#enemyHeroCard")
};

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildDeck() {
  const deck = [];
  for (let i = 0; i < DECK_SIZE; i += 1) {
    if (Math.random() < 0.75) {
      const base = unitPool[Math.floor(Math.random() * unitPool.length)];
      deck.push({
        id: crypto.randomUUID(),
        type: "unit",
        ...base,
        maxHp: base.hp,
        canAttack: false
      });
    } else {
      const base = spellPool[Math.floor(Math.random() * spellPool.length)];
      deck.push({ id: crypto.randomUUID(), type: "spell", ...base });
    }
  }
  return shuffle(deck);
}

function makeSide(name) {
  return {
    name,
    hp: HERO_HP,
    energy: 0,
    maxEnergy: 0,
    deck: buildDeck(),
    hand: [],
    board: []
  };
}

function addLog(text) {
  const p = document.createElement("p");
  p.textContent = `• ${text}`;
  ui.log.prepend(p);
}

function draw(side, n = 1) {
  for (let i = 0; i < n; i += 1) {
    if (!side.deck.length) return;
    side.hand.push(side.deck.pop());
  }
}

function resetGame() {
  state.turn = 1;
  state.active = "player";
  state.selectedAttackerId = null;
  state.over = false;
  state.player = makeSide("player");
  state.enemy = makeSide("enemy");

  draw(state.player, START_HAND);
  draw(state.enemy, START_HAND);

  startTurn("player", true);
  addLog("新對局開始。你的回合。\n");
  render();
}

function startTurn(sideName, keepTurn = false) {
  const side = state[sideName];
  if (!keepTurn) {
    state.turn += sideName === "player" ? 1 : 0;
  }
  side.maxEnergy = Math.min(10, side.maxEnergy + 1);
  side.energy = side.maxEnergy;
  draw(side, 1);
  side.board.forEach((u) => {
    u.canAttack = true;
  });
}

function endTurn() {
  if (state.over || state.active !== "player") return;
  state.selectedAttackerId = null;
  state.active = "enemy";
  startTurn("enemy");
  render();
  window.setTimeout(aiTurn, 450);
}

function spendEnergy(side, cost) {
  if (side.energy < cost) return false;
  side.energy -= cost;
  return true;
}

function summonUnit(sideName, cardIndex) {
  const side = state[sideName];
  if (state.over || side.board.length >= MAX_BOARD) return;
  const card = side.hand[cardIndex];
  if (!card || card.type !== "unit") return;
  if (!spendEnergy(side, card.cost)) return;
  side.hand.splice(cardIndex, 1);
  side.board.push({ ...card, canAttack: false, id: crypto.randomUUID() });
  addLog(`${sideName === "player" ? "你" : "敵方"}召喚「${card.name}」。`);
  checkGameOver();
  render();
}

function castSpell(sideName, cardIndex, targetType = "hero", targetId = null) {
  const self = state[sideName];
  const foe = sideName === "player" ? state.enemy : state.player;
  const card = self.hand[cardIndex];
  if (!card || card.type !== "spell" || !spendEnergy(self, card.cost)) return false;

  self.hand.splice(cardIndex, 1);
  if (targetType === "unit") {
    const target = foe.board.find((u) => u.id === targetId);
    if (!target) return false;
    target.hp -= card.damage;
    addLog(`${sideName === "player" ? "你" : "敵方"}施放「${card.name}」對「${target.name}」造成 ${card.damage} 傷害。`);
    if (target.hp <= 0) {
      foe.board = foe.board.filter((u) => u.id !== target.id);
      addLog(`「${target.name}」陣亡。`);
    }
  } else {
    foe.hp -= card.damage;
    addLog(`${sideName === "player" ? "你" : "敵方"}施放「${card.name}」對主公造成 ${card.damage} 傷害。`);
  }
  checkGameOver();
  render();
  return true;
}

function unitAttack(attackerId, targetType = "hero", targetId = null) {
  if (state.over) return;
  const atkSide = state.active === "player" ? state.player : state.enemy;
  const defSide = state.active === "player" ? state.enemy : state.player;
  const attacker = atkSide.board.find((u) => u.id === attackerId);
  if (!attacker || !attacker.canAttack) return;

  attacker.canAttack = false;

  if (targetType === "unit") {
    const defender = defSide.board.find((u) => u.id === targetId);
    if (!defender) return;

    defender.hp -= attacker.atk;
    attacker.hp -= defender.atk;
    addLog(`「${attacker.name}」攻擊「${defender.name}」。`);

    if (defender.hp <= 0) {
      defSide.board = defSide.board.filter((u) => u.id !== defender.id);
      addLog(`「${defender.name}」陣亡。`);
    }
    if (attacker.hp <= 0) {
      atkSide.board = atkSide.board.filter((u) => u.id !== attacker.id);
      addLog(`「${attacker.name}」陣亡。`);
      if (state.selectedAttackerId === attackerId) state.selectedAttackerId = null;
    }
  } else {
    defSide.hp -= attacker.atk;
    addLog(`「${attacker.name}」直擊主公，造成 ${attacker.atk} 傷害。`);
  }

  checkGameOver();
  render();
}

function onPlayerUnitClick(unitId) {
  if (state.active !== "player" || state.over) return;
  const unit = state.player.board.find((u) => u.id === unitId);
  if (!unit?.canAttack) return;
  state.selectedAttackerId = state.selectedAttackerId === unitId ? null : unitId;
  render();
}

function onEnemyUnitClick(unitId) {
  if (state.active !== "player" || !state.selectedAttackerId || state.over) return;
  unitAttack(state.selectedAttackerId, "unit", unitId);
  state.selectedAttackerId = null;
}

function onEnemyHeroClick() {
  if (state.active !== "player" || !state.selectedAttackerId || state.over) return;
  unitAttack(state.selectedAttackerId, "hero");
  state.selectedAttackerId = null;
}

function aiTurn() {
  if (state.over || state.active !== "enemy") return;
  const ai = state.enemy;
  const player = state.player;

  let played = true;
  while (played) {
    played = false;

    const spellIndex = ai.hand.findIndex((c) => c.type === "spell" && c.cost <= ai.energy);
    if (spellIndex >= 0) {
      if (player.board.length && Math.random() < 0.65) {
        const target = player.board[Math.floor(Math.random() * player.board.length)];
        castSpell("enemy", spellIndex, "unit", target.id);
      } else {
        castSpell("enemy", spellIndex, "hero");
      }
      played = true;
      continue;
    }

    const unitIndex = ai.hand.findIndex((c) => c.type === "unit" && c.cost <= ai.energy);
    if (unitIndex >= 0 && ai.board.length < MAX_BOARD) {
      summonUnit("enemy", unitIndex);
      played = true;
    }
  }

  [...ai.board].forEach((u) => {
    if (!u.canAttack || state.over) return;
    if (player.board.length && Math.random() < 0.7) {
      const target = player.board[Math.floor(Math.random() * player.board.length)];
      unitAttack(u.id, "unit", target.id);
    } else {
      unitAttack(u.id, "hero");
    }
  });

  if (!state.over) {
    state.active = "player";
    startTurn("player");
    addLog("你的回合開始。\n");
    render();
  }
}

function checkGameOver() {
  if (state.player.hp <= 0 || state.enemy.hp <= 0) {
    state.over = true;
    if (state.player.hp <= 0 && state.enemy.hp <= 0) {
      addLog("雙方主公同歸於盡，平手！");
    } else if (state.enemy.hp <= 0) {
      addLog("你獲勝了！");
    } else {
      addLog("你落敗了，再戰一場！");
    }
  }
}

function renderBoard(sideName) {
  const side = state[sideName];
  const el = sideName === "player" ? ui.playerBoard : ui.enemyBoard;
  el.innerHTML = "";

  side.board.forEach((u) => {
    const card = document.querySelector("#cardTemplate").content.firstElementChild.cloneNode(true);
    card.querySelector(".card-title").textContent = u.name;
    card.querySelector(".card-cost").textContent = u.cost;
    card.querySelector(".stats").textContent = `攻 ${u.atk} / 血 ${u.hp}`;
    card.querySelector(".card-text").textContent = u.canAttack ? "可攻擊" : "本回合不可攻擊";

    if (!u.canAttack) card.classList.add("exhausted");

    if (sideName === "player") {
      card.addEventListener("click", () => onPlayerUnitClick(u.id));
      if (state.selectedAttackerId === u.id) card.classList.add("selected");
    } else {
      card.addEventListener("click", () => onEnemyUnitClick(u.id));
    }

    el.append(card);
  });
}

function renderHand() {
  ui.playerHand.innerHTML = "";
  state.player.hand.forEach((cardData, idx) => {
    const card = document.querySelector("#cardTemplate").content.firstElementChild.cloneNode(true);
    card.querySelector(".card-title").textContent = cardData.name;
    card.querySelector(".card-cost").textContent = cardData.cost;
    if (cardData.type === "unit") {
      card.querySelector(".stats").textContent = `攻 ${cardData.atk} / 血 ${cardData.hp}`;
    } else {
      card.querySelector(".stats").textContent = "法術";
    }
    card.querySelector(".card-text").textContent = cardData.text;

    const canPlay = state.active === "player" && !state.over && cardData.cost <= state.player.energy;
    card.disabled = !canPlay;

    card.addEventListener("click", () => {
      if (cardData.type === "unit") {
        summonUnit("player", idx);
      } else if (state.enemy.board.length) {
        // 玩家法術會自動優先打最左邊敵方武將，沒有則打主公
        castSpell("player", idx, "unit", state.enemy.board[0].id);
      } else {
        castSpell("player", idx, "hero");
      }
    });

    ui.playerHand.append(card);
  });
}

function render() {
  ui.playerHp.textContent = Math.max(0, state.player.hp);
  ui.enemyHp.textContent = Math.max(0, state.enemy.hp);
  ui.playerEnergy.textContent = state.player.energy;
  ui.playerMaxEnergy.textContent = state.player.maxEnergy;
  ui.enemyEnergy.textContent = state.enemy.energy;
  ui.enemyMaxEnergy.textContent = state.enemy.maxEnergy;
  ui.playerDeck.textContent = state.player.deck.length;
  ui.enemyDeck.textContent = state.enemy.deck.length;
  ui.playerHandCount.textContent = state.player.hand.length;
  ui.enemyHand.textContent = state.enemy.hand.length;
  ui.turnLabel.textContent = `${state.turn}`;
  ui.activeLabel.textContent = state.active === "player" ? "我方" : "敵方";
  ui.endTurnBtn.disabled = state.active !== "player" || state.over;

  ui.hint.textContent = state.over
    ? "對局已結束，按「新遊戲」可重開。"
    : state.selectedAttackerId
      ? "已選定攻擊方，請點敵方武將或敵方主公。"
      : "提示：先打出武將，再用武將攻擊敵方武將或主公。";

  renderBoard("enemy");
  renderBoard("player");
  renderHand();
}

ui.endTurnBtn.addEventListener("click", endTurn);
ui.newGameBtn.addEventListener("click", resetGame);
ui.enemyHeroCard.addEventListener("click", onEnemyHeroClick);

resetGame();
