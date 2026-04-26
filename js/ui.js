import { cardLabel, valueToRank } from "./game.js";

function getTypeName(type) {
  if (type === "monster") return "Monster";
  if (type === "weapon") return "Weapon";
  return "Potion";
}

function cardSuit(card) {
  return cardLabel(card).charAt(0);
}

function cardArtPath(card) {
  if (card.type === "potion") {
    return "./assets/heart.jpg";
  }

  if (card.suit === "clubs") {
    if (card.value <= 5) return "./assets/club-1.jpg";
    if (card.value <= 10) return "./assets/club-2.jpg";
    return "./assets/club-3.jpg";
  }

  if (card.suit === "spades") {
    if (card.value <= 5) return "./assets/spade-1.jpg";
    if (card.value <= 10) return "./assets/spade-2.jpg";
    return "./assets/spade-3.jpg";
  }

  if (card.suit === "diamonds") {
    if (card.value <= 4) return "./assets/diamond-1.jpg";
    if (card.value <= 7) return "./assets/diamond-2.jpg";
    return "./assets/diamond-3.jpg";
  }

  return "";
}

export function render(state, refs) {
  refs.healthMeter.value = Math.max(0, state.health);
  refs.healthText.textContent = `${Math.max(0, state.health)} / ${state.maxHealth}`;
  refs.turnText.textContent = String(state.turn);
  refs.deckText.textContent = String(state.deck.length);
  refs.discardText.textContent = `Discard: ${state.discard.length}`;

  if (state.weapon) {
    refs.weaponText.textContent = `♦${valueToRank(state.weapon.value)}`;
    refs.weaponHistory.textContent = `Last defeated: ${
      state.weapon.lastDefeatedValue ? valueToRank(state.weapon.lastDefeatedValue) : "—"
    }`;
  } else {
    refs.weaponText.textContent = "None equipped";
    refs.weaponHistory.textContent = "Last defeated: —";
  }

  refs.avoidBtn.disabled = !state.canAvoid || state.gameOver;
  refs.avoidBtn.setAttribute(
    "aria-label",
    !state.canAvoid ? "Avoid unavailable: cannot avoid twice in a row" : "Avoid room"
  );
  refs.roomHint.textContent = state.gameOver ? "Game ended." : "Choose 3 cards to resolve";

  renderRoom(state, refs);
  renderLog(state, refs);
  renderResult(state, refs);
  renderDebug(state, refs);
}

function renderRoom(state, refs) {
  refs.room.replaceChildren();

  state.room.forEach((card) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "game-card revealed";
    button.dataset.cardId = card.id;
    button.setAttribute("role", "listitem");
    button.setAttribute("aria-label", `${getTypeName(card.type)} ${cardLabel(card)}`);
    button.disabled = state.gameOver || state.resolvedIds.includes(card.id) || state.resolvedThisRoom >= 3;

    if (state.resolvedIds.includes(card.id)) {
      button.classList.add("resolved");
    }
    if (state.resolvedThisRoom >= 3 && !state.resolvedIds.includes(card.id)) {
      button.classList.add("locked");
    }

    button.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-back" aria-hidden="true"></div>
        <div class="card-face card-front ${card.type}">
          <div class="card-label">${getTypeName(card.type)}</div>
          <div class="card-rank">${cardSuit(card)}${valueToRank(card.value)}</div>
          <div class="card-meta">Click / Enter to resolve</div>
        </div>
      </div>
    `;

    const front = button.querySelector(".card-front");
    const artPath = cardArtPath(card);
    if (front && artPath) {
      front.style.backgroundImage = `linear-gradient(to bottom, rgba(8, 11, 22, 0.18), rgba(8, 11, 22, 0.72)), url("${artPath}")`;
    }

    refs.room.appendChild(button);
  });
}

function renderLog(state, refs) {
  refs.log.replaceChildren();
  state.log.slice(0, 120).forEach((entry) => {
    const p = document.createElement("p");
    p.className = "log-entry";
    p.textContent = entry;
    refs.log.appendChild(p);
  });
}

function renderResult(state, refs) {
  if (!state.gameOver) {
    refs.resultPanel.classList.add("hidden");
    refs.resultPanel.textContent = "";
    refs.resultPanel.classList.remove("win", "loss");
    return;
  }

  refs.resultPanel.classList.remove("hidden");
  refs.resultPanel.classList.add(state.outcome === "win" ? "win" : "loss");
  refs.resultPanel.classList.remove(state.outcome === "win" ? "loss" : "win");
  refs.resultPanel.textContent =
    state.outcome === "win"
      ? `Victory! Final score: ${state.score}.`
      : `Defeat. Final score: ${state.score}.`;
}

function renderDebug(state, refs) {
  const order = state.deck.map((card) => cardLabel(card)).join(" ");
  refs.deckOrderOutput.textContent = order || "(deck empty)";
}
