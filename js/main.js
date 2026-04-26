import { avoidRoom, createGame, initializeRoom, resolveCard } from "./game.js";
import { clearSave, loadGame, saveGame } from "./storage.js";
import { render } from "./ui.js";

const refs = {
  healthMeter: document.getElementById("health-meter"),
  healthText: document.getElementById("health-text"),
  weaponText: document.getElementById("weapon-text"),
  weaponHistory: document.getElementById("weapon-history"),
  turnText: document.getElementById("turn-text"),
  deckText: document.getElementById("deck-text"),
  discardText: document.getElementById("discard-text"),
  avoidBtn: document.getElementById("avoid-btn"),
  newGameBtn: document.getElementById("new-game-btn"),
  restartBtn: document.getElementById("restart-btn"),
  helpBtn: document.getElementById("help-btn"),
  closeHelpBtn: document.getElementById("close-help-btn"),
  debugToggleBtn: document.getElementById("debug-toggle-btn"),
  debugPanel: document.getElementById("debug-panel"),
  seedInput: document.getElementById("seed-input"),
  applySeedBtn: document.getElementById("apply-seed-btn"),
  deckOrderOutput: document.getElementById("deck-order-output"),
  room: document.getElementById("room"),
  roomHint: document.getElementById("room-hint"),
  log: document.getElementById("action-log"),
  resultPanel: document.getElementById("result-panel"),
  helpModal: document.getElementById("help-modal"),
};

let state = loadGame() ?? createGame();
initializeRoom(state);
saveGame(state);
render(state, refs);

function commit() {
  saveGame(state);
  render(state, refs);
}

function setNewGame(seed = "") {
  state = createGame(seed);
  commit();
}

refs.newGameBtn.addEventListener("click", () => {
  clearSave();
  setNewGame();
});

refs.restartBtn.addEventListener("click", () => {
  const saved = loadGame();
  if (saved) {
    state = saved;
    state.log.unshift("Saved game loaded.");
    commit();
    return;
  }

  state.log.unshift("No saved game found. Starting fresh.");
  commit();
});

refs.avoidBtn.addEventListener("click", () => {
  const result = avoidRoom(state);
  if (!result.ok) {
    state.log.unshift(result.reason);
  }
  commit();
});

refs.room.addEventListener("click", (event) => {
  const button = event.target.closest(".game-card");
  if (!button) {
    return;
  }

  const result = resolveCard(state, button.dataset.cardId);
  if (!result.ok) {
    state.log.unshift(result.reason);
  }
  commit();
});

refs.room.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }
  const button = event.target.closest(".game-card");
  if (!button) {
    return;
  }
  event.preventDefault();
  button.click();
});

refs.helpBtn.addEventListener("click", () => {
  refs.helpModal.showModal();
});

refs.closeHelpBtn.addEventListener("click", () => {
  refs.helpModal.close();
});

refs.helpModal.addEventListener("click", (event) => {
  const rect = refs.helpModal.getBoundingClientRect();
  const clickInDialog =
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom;
  if (!clickInDialog) {
    refs.helpModal.close();
  }
});

refs.debugToggleBtn.addEventListener("click", () => {
  const hidden = refs.debugPanel.classList.toggle("hidden");
  refs.debugToggleBtn.setAttribute("aria-expanded", String(!hidden));
});

refs.applySeedBtn.addEventListener("click", () => {
  setNewGame(refs.seedInput.value.trim());
  state.log.unshift(state.seed ? `Started seeded game: ${state.seed}` : "Started unseeded game.");
  commit();
});
