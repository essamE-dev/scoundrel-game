const MAX_HEALTH = 20;
const STORAGE_VERSION = 1;

export const SUITS = {
  HEARTS: "hearts",
  DIAMONDS: "diamonds",
  CLUBS: "clubs",
  SPADES: "spades",
};

function createSeededRng(seedText = "") {
  if (!seedText) {
    return Math.random;
  }

  let h = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    h ^= seedText.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }

  return function seeded() {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rankToValue(rank) {
  if (typeof rank === "number") {
    return rank;
  }

  const map = { J: 11, Q: 12, K: 13, A: 14 };
  return map[rank] ?? Number(rank);
}

export function valueToRank(value) {
  const map = { 11: "J", 12: "Q", 13: "K", 14: "A" };
  return map[value] ?? String(value);
}

function suitSymbol(suit) {
  const map = {
    [SUITS.HEARTS]: "♥",
    [SUITS.DIAMONDS]: "♦",
    [SUITS.CLUBS]: "♣",
    [SUITS.SPADES]: "♠",
  };
  return map[suit];
}

export function cardLabel(card) {
  return `${suitSymbol(card.suit)}${valueToRank(card.value)}`;
}

function buildDeck() {
  const deck = [];
  const blackSuits = [SUITS.CLUBS, SUITS.SPADES];

  for (const suit of blackSuits) {
    for (let value = 2; value <= 14; value += 1) {
      deck.push({ id: crypto.randomUUID(), suit, value, type: "monster" });
    }
  }

  for (let value = 2; value <= 10; value += 1) {
    deck.push({ id: crypto.randomUUID(), suit: SUITS.DIAMONDS, value, type: "weapon" });
    deck.push({ id: crypto.randomUUID(), suit: SUITS.HEARTS, value, type: "potion" });
  }

  return deck;
}

export function fisherYatesShuffle(inputDeck, seed = "") {
  const deck = [...inputDeck];
  const rand = createSeededRng(seed);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function baseState(seed = "") {
  const deck = fisherYatesShuffle(buildDeck(), seed);
  return {
    version: STORAGE_VERSION,
    seed,
    health: MAX_HEALTH,
    maxHealth: MAX_HEALTH,
    turn: 1,
    room: [],
    discard: [],
    deck,
    weapon: null,
    canAvoid: true,
    potionUsedThisRoom: false,
    resolvedThisRoom: 0,
    resolvedIds: [],
    gameOver: false,
    outcome: null,
    score: null,
    log: ["New game started."],
  };
}

function sumRemainingMonsterValues(deck) {
  return deck.filter((card) => card.type === "monster").reduce((acc, c) => acc + c.value, 0);
}

function drawToRoom(state) {
  while (state.room.length < 4 && state.deck.length > 0) {
    state.room.push(state.deck.shift());
  }
}

function finishGame(state, won) {
  state.gameOver = true;
  state.outcome = won ? "win" : "loss";
  if (won) {
    state.score = state.health;
    state.log.unshift(`Dungeon cleared. You win with score ${state.score}.`);
  } else {
    const remainingMonsters = sumRemainingMonsterValues(state.deck);
    state.score = -remainingMonsters;
    state.log.unshift(`You were defeated. Score ${state.score} (negative remaining monsters).`);
  }
}

function checkEndGame(state) {
  if (state.health <= 0 && !state.gameOver) {
    finishGame(state, false);
    return true;
  }

  if (state.deck.length === 0 && !state.gameOver) {
    finishGame(state, true);
    return true;
  }

  return false;
}

export function initializeRoom(state) {
  if (state.gameOver) {
    return;
  }
  drawToRoom(state);
  checkEndGame(state);
}

export function createGame(seed = "") {
  const state = baseState(seed);
  initializeRoom(state);
  return state;
}

export function resolveCard(state, cardId) {
  if (state.gameOver) {
    return { ok: false, reason: "Game already over." };
  }

  const card = state.room.find((item) => item.id === cardId);
  if (!card) {
    return { ok: false, reason: "Card not found." };
  }
  if (state.resolvedIds.includes(cardId)) {
    return { ok: false, reason: "Card already resolved." };
  }
  if (state.resolvedThisRoom >= 3) {
    return { ok: false, reason: "Three cards already resolved." };
  }

  if (card.type === "weapon") {
    if (state.weapon) {
      state.discard.push(...state.weapon.defeatedMonsters);
      state.log.unshift(`Discarded old weapon stack (${state.weapon.defeatedMonsters.length} monster cards).`);
    }
    state.weapon = { value: card.value, lastDefeatedValue: null, defeatedMonsters: [] };
    state.discard.push(card);
    state.log.unshift(`Equipped ${cardLabel(card)}.`);
  }

  if (card.type === "potion") {
    /**
     * Potion room rule example:
     * Room has ♥6 and ♥4. If ♥6 is consumed first, health increases by 6.
     * Resolving ♥4 later in same room discards it with no heal.
     */
    if (state.potionUsedThisRoom) {
      state.discard.push(card);
      state.log.unshift(`${cardLabel(card)} fizzles (only one potion per room).`);
    } else {
      const before = state.health;
      state.health = Math.min(state.maxHealth, state.health + card.value);
      state.potionUsedThisRoom = true;
      state.discard.push(card);
      state.log.unshift(`Drank ${cardLabel(card)}: healed ${state.health - before}.`);
    }
  }

  if (card.type === "monster") {
    let damage = card.value;

    if (state.weapon) {
      const threshold = state.weapon.lastDefeatedValue;
      /**
       * Non-increasing weapon sequence example:
       * If weapon already defeated 9, then 10 is invalid for weapon use.
       * Player must take full 10 damage bare-handed.
       */
      const canUseWeapon = threshold === null || card.value <= threshold;
      if (canUseWeapon) {
        damage = Math.max(0, card.value - state.weapon.value);
        if (damage === 0) {
          state.weapon.defeatedMonsters.push(card);
          state.weapon.lastDefeatedValue = card.value;
          state.log.unshift(`${cardLabel(card)} defeated with weapon.`);
        } else {
          state.log.unshift(`${cardLabel(card)} hits for ${damage} (after weapon block).`);
          state.discard.push(card);
        }
      } else {
        state.log.unshift(
          `${cardLabel(card)} exceeds weapon chain (${threshold}). Took ${damage} bare-handed.`
        );
        state.discard.push(card);
      }
    } else {
      state.log.unshift(`${cardLabel(card)} hits for ${damage} (bare-handed).`);
      state.discard.push(card);
    }

    state.health -= damage;
  }

  state.resolvedIds.push(card.id);
  state.resolvedThisRoom += 1;

  if (checkEndGame(state)) {
    return { ok: true };
  }

  if (state.resolvedThisRoom === 3) {
    const carried = state.room.find((item) => !state.resolvedIds.includes(item.id));
    state.room = carried ? [carried] : [];
    state.resolvedIds = [];
    state.resolvedThisRoom = 0;
    state.potionUsedThisRoom = false;
    state.turn += 1;
    state.canAvoid = true;
    state.log.unshift(`Turn ${state.turn}: carried ${carried ? cardLabel(carried) : "none"}.`);
    drawToRoom(state);
    checkEndGame(state);
  }

  return { ok: true };
}

export function avoidRoom(state) {
  if (state.gameOver) {
    return { ok: false, reason: "Game over." };
  }
  if (!state.canAvoid) {
    return { ok: false, reason: "Cannot avoid twice in a row." };
  }
  if (state.room.length < 4) {
    drawToRoom(state);
  }
  if (state.room.length === 0) {
    return { ok: false, reason: "No room to avoid." };
  }

  state.deck.push(...state.room);
  state.room = [];
  state.resolvedIds = [];
  state.resolvedThisRoom = 0;
  state.potionUsedThisRoom = false;
  state.turn += 1;
  state.canAvoid = false;
  state.log.unshift(`Avoided room. Cards moved to deck bottom.`);
  drawToRoom(state);
  checkEndGame(state);
  return { ok: true };
}

export function serializeState(state) {
  return JSON.stringify(state);
}

export function deserializeState(text) {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || parsed.version !== STORAGE_VERSION) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
