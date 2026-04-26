import { deserializeState, serializeState } from "./game.js";

const STORAGE_KEY = "scoundrel-save-v1";

export function saveGame(state) {
  localStorage.setItem(STORAGE_KEY, serializeState(state));
}

export function loadGame() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) {
    return null;
  }
  return deserializeState(data);
}

export function clearSave() {
  localStorage.removeItem(STORAGE_KEY);
}
