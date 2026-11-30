# STONE PAPER SCISSORS — Interactive Mini-Game

A modern, responsive **Stone Paper Scissors** web game built with clean, well-commented **HTML5**, **CSS3**, and **Vanilla JavaScript** (no external libraries).

## Folder Structure

```text
stone-paper-scissors/
├── index.html   # Game layout, scoreboard, VS arena, history & modal
├── style.css    # Lavender, White & Soft Purple theme, animations & responsive rules
├── script.js    # Game logic, 3-second countdown, Web Audio SFX & Local Storage
└── README.md    # Project overview
```

## Features Included

- **Player vs Computer**: Stone (`✊`), Paper (`✋`), and Scissors (`✌️`) with full rule evaluation.
- **3-Second Countdown & Animations**: Suspense countdown, choice pop-in, win glow/bounce, loss shake, and draw pulse.
- **Live Scoreboard & Streak Tracking**: Player Score, Computer Score, Draws, current Win Streak, and persistent Highest Score in `localStorage`.
- **Last 5 Rounds History**: Persisted in `localStorage` and rendered dynamically.
- **Game Modes & Controls**: Endless mode or **First-to-5** race mode, optional Web Audio sound effects (Win/Lose/Draw/Countdown tick), **Light/Dark mode** toggle, **Play Again**, and **Reset Game**.

## How to Run

Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari) or serve the folder using a local static server.
