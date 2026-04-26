# Scoundrel (Static Web App)

A polished, browser-only implementation of the solo card game **Scoundrel** using vanilla HTML, CSS, and JavaScript.

## Game Overview

Scoundrel is a solo dungeon crawl with cards:

- Start with **20 health**.
- Survive monsters (all black suits).
- Equip weapons (♦2-10) and use potions (♥2-10).
- Clear the deck to win.

## Core Rules Implemented

- 44-card dungeon deck:
  - 26 monsters: all ♣/♠ cards (2-10, J/Q/K/A as 11/12/13/14)
  - 9 weapons: ♦2-10
  - 9 potions: ♥2-10
- Draw to 4 visible cards each room.
- Choose each turn:
  - **Avoid**: place all 4 cards on deck bottom (cannot avoid twice in a row).
  - **Face**: resolve 3 of 4 cards in any order; 4th carries to next room.
- Combat and item rules:
  - Bare-handed monster damage = monster value.
  - With weapon damage = `max(0, monster - weapon)`.
  - Weapon chain rule: weapon can only attack monsters in a non-increasing value sequence.
  - Potion rule: only one potion heals per room; extra potions are discarded.
- End conditions:
  - Health <= 0 -> loss.
  - Deck empty -> win.
- Scoring:
  - Win: remaining health.
  - Loss: negative sum of monster values still in deck.

## Accessibility & UX

- Fully keyboard-operable card actions and controls.
- Visible focus styles.
- Action log uses ARIA live log region.
- Responsive mobile-first layout.
- `prefers-reduced-motion` respected.
- Help/Rules modal included.

## Persistence

- Game state is saved in `localStorage`.
- **Restart Saved** loads the persisted game.

## Optional Debug Tools

- Hidden-by-default Debug panel:
  - Seed input for deterministic shuffles.
  - Deck order preview.

## How to Run

1. Open `index.html` directly in any modern browser.
2. No install, no server, no build step required.

## File Responsibilities

- `index.html`  
  App structure: HUD, controls, room grid, action log, result panel, help modal.

- `styles.css`  
  Theme variables, layout, responsive behavior, card visuals, motion/accessibility rules.

- `js/game.js`  
  Game model and rules: deck setup, Fisher-Yates shuffle, room lifecycle, card resolution, scoring.

- `js/storage.js`  
  LocalStorage save/load helpers.

- `js/ui.js`  
  Rendering functions for HUD, room cards, log, result, and debug output.

- `js/main.js`  
  App bootstrap and UI event wiring.
