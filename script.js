/* ==========================================================================
   STONE PAPER SCISSORS - GAME LOGIC, SOUND, ANIMATIONS & LOCAL STORAGE
   ========================================================================== */

const STORAGE_KEYS = {
  STATE: "sps_game_state_v1",
  THEME: "sps_theme_v1",
  SOUND: "sps_sound_v1"
};

const TARGET_WIN_SCORE = 5;

const CHOICES = {
  stone: {
    label: "Stone",
    emoji: "✊",
    beats: "scissors"
  },
  paper: {
    label: "Paper",
    emoji: "✋",
    beats: "stone"
  },
  scissors: {
    label: "Scissors",
    emoji: "✌️",
    beats: "paper"
  }
};

const CHOICE_KEYS = Object.keys(CHOICES);

const MOTIVATIONAL_MESSAGES = [
  "Sharp instinct! You outsmarted the bot!",
  "Unstoppable! Keep that momentum rolling!",
  "Clean read! The computer never saw that coming!",
  "Victory looks good on you!",
  "Awesome move! You're on fire today!"
];

// Game State
let gameState = {
  playerScore: 0,
  computerScore: 0,
  drawScore: 0,
  winStreak: 0,
  highScore: 0,
  roundCount: 1,
  raceToFive: false,
  matchOver: false,
  history: [] // Up to last 5 rounds
};

let isCountdownRunning = false;
let countdownTimerId = null;
let soundEnabled = true;
let audioCtx = null;

// DOM References
const els = {
  playerScore: document.getElementById("playerScore"),
  computerScore: document.getElementById("computerScore"),
  drawScore: document.getElementById("drawScore"),
  winStreak: document.getElementById("winStreak"),
  highScore: document.getElementById("highScore"),
  roundIndicator: document.getElementById("roundIndicator"),
  raceProgress: document.getElementById("raceProgress"),

  playerStage: document.getElementById("playerStage"),
  computerStage: document.getElementById("computerStage"),
  playerAvatar: document.getElementById("playerAvatar"),
  computerAvatar: document.getElementById("computerAvatar"),
  playerChoiceName: document.getElementById("playerChoiceName"),
  computerChoiceName: document.getElementById("computerChoiceName"),

  resultCard: document.getElementById("resultCard"),
  countdownBadge: document.getElementById("countdownBadge"),
  resultTitle: document.getElementById("resultTitle"),
  resultDetail: document.getElementById("resultDetail"),
  motivationBanner: document.getElementById("motivationBanner"),

  playAgainBtn: document.getElementById("playAgainBtn"),
  resetGameBtn: document.getElementById("resetGameBtn"),
  choiceBtns: Array.from(document.querySelectorAll(".choice-btn")),

  historyList: document.getElementById("historyList"),

  modeToggleBtn: document.getElementById("modeToggleBtn"),
  modeLabel: document.getElementById("modeLabel"),
  soundToggleBtn: document.getElementById("soundToggleBtn"),
  soundIcon: document.getElementById("soundIcon"),
  soundLabel: document.getElementById("soundLabel"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  themeIcon: document.getElementById("themeIcon"),
  themeLabel: document.getElementById("themeLabel"),

  matchModal: document.getElementById("matchModal"),
  modalBadge: document.getElementById("modalBadge"),
  modalTitle: document.getElementById("modalTitle"),
  modalMessage: document.getElementById("modalMessage"),
  modalPlayAgainBtn: document.getElementById("modalPlayAgainBtn")
};

/* --------------------------------------------------------------------------
   Web Audio API Sound Effects (Zero external audio files required)
   -------------------------------------------------------------------------- */
function playSound(type) {
  if (!soundEnabled) return;

  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    if (type === "tick") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === "win") {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.12, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.22);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.24);
      });
    } else if (type === "lose") {
      const notes = [349.23, 293.66, 220.0];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.07, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.24);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.25);
      });
    } else if (type === "draw") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(392, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    }
  } catch (_) {
    // Ignore audio errors if blocked by browser policy
  }
}

/* --------------------------------------------------------------------------
   Local Storage Persistence
   -------------------------------------------------------------------------- */
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(gameState));
  } catch (_) {
    // Ignore storage quota issues
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATE);
    if (raw) {
      const parsed = JSON.parse(raw);
      gameState = {
        ...gameState,
        ...parsed,
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 5) : []
      };
    }

    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    if (savedTheme === "dark" || savedTheme === "light") {
      applyTheme(savedTheme);
    }

    const savedSound = localStorage.getItem(STORAGE_KEYS.SOUND);
    if (savedSound !== null) {
      soundEnabled = savedSound === "true";
      updateSoundButtonUI();
    }
  } catch (_) {
    // Fallback to default state
  }
}

/* --------------------------------------------------------------------------
   Theme & Utility Controls
   -------------------------------------------------------------------------- */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const isDark = theme === "dark";
  els.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
  els.themeIcon.textContent = isDark ? "☀️" : "🌙";
  els.themeLabel.textContent = isDark ? "Light" : "Dark";
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch (_) {}
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(current === "light" ? "dark" : "light");
}

function updateSoundButtonUI() {
  els.soundToggleBtn.setAttribute("aria-pressed", String(soundEnabled));
  els.soundIcon.textContent = soundEnabled ? "🔊" : "🔇";
  els.soundLabel.textContent = soundEnabled ? "Sound: ON" : "Sound: OFF";
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  updateSoundButtonUI();
  try {
    localStorage.setItem(STORAGE_KEYS.SOUND, String(soundEnabled));
  } catch (_) {}
  if (soundEnabled) {
    playSound("tick");
  }
}

function updateModeButtonUI() {
  els.modeToggleBtn.setAttribute("aria-pressed", String(gameState.raceToFive));
  els.modeToggleBtn.classList.toggle("active-mode", gameState.raceToFive);
  els.modeLabel.textContent = gameState.raceToFive ? "Mode: First to 5" : "Mode: Endless";
  els.raceProgress.classList.toggle("hidden", !gameState.raceToFive);
  els.raceProgress.textContent = `Race to ${TARGET_WIN_SCORE}: You ${gameState.playerScore} – ${gameState.computerScore} Bot`;
}

function toggleRaceMode() {
  if (isCountdownRunning) return;
  gameState.raceToFive = !gameState.raceToFive;
  gameState.matchOver = false;
  els.matchModal.classList.add("hidden");
  updateModeButtonUI();
  prepareNextRound();
  saveState();
}

/* --------------------------------------------------------------------------
   Core Game Rules & Flow
   -------------------------------------------------------------------------- */
function getComputerChoice() {
  const randomIndex = Math.floor(Math.random() * CHOICE_KEYS.length);
  return CHOICE_KEYS[randomIndex];
}

function determineWinner(playerChoice, computerChoice) {
  if (playerChoice === computerChoice) {
    return "draw";
  }
  if (CHOICES[playerChoice].beats === computerChoice) {
    return "win";
  }
  return "lose";
}

function clearOutcomeClasses() {
  els.playerStage.classList.remove("win-glow", "lose-shake", "draw-pulse");
  els.computerStage.classList.remove("win-glow", "lose-shake", "draw-pulse");
  els.resultCard.classList.remove("result-win", "result-lose", "result-draw");
  els.playerAvatar.classList.remove("choice-pop", "suspense-wobble");
  els.computerAvatar.classList.remove("choice-pop", "suspense-wobble");
}

function setChoiceEmoji(avatarEl, emoji) {
  avatarEl.innerHTML = `<span class="choice-emoji">${emoji}</span>`;
}

function setButtonsDisabled(disabled) {
  els.choiceBtns.forEach((btn) => {
    btn.disabled = disabled || gameState.matchOver;
  });
}

function startRound(playerChoice) {
  if (isCountdownRunning || gameState.matchOver) return;

  isCountdownRunning = true;
  clearOutcomeClasses();
  setButtonsDisabled(true);
  els.playAgainBtn.classList.add("hidden");
  els.motivationBanner.classList.add("hidden");

  // Highlight player's chosen button
  els.choiceBtns.forEach((btn) => {
    btn.classList.toggle("selected-choice", btn.dataset.choice === playerChoice);
  });

  // Show player's choice immediately with pop animation
  const pInfo = CHOICES[playerChoice];
  setChoiceEmoji(els.playerAvatar, pInfo.emoji);
  els.playerAvatar.classList.add("choice-pop");
  els.playerChoiceName.textContent = pInfo.label;

  // Set computer to suspense mode
  setChoiceEmoji(els.computerAvatar, "🤔");
  els.computerAvatar.classList.add("suspense-wobble");
  els.computerChoiceName.textContent = "Choosing...";

  // 3-second countdown before revealing computer's choice
  let secondsLeft = 3;
  els.countdownBadge.classList.remove("hidden");
  els.countdownBadge.textContent = String(secondsLeft);
  els.resultTitle.textContent = "Get Ready...";
  els.resultDetail.textContent = "Revealing computer's move in 3 seconds...";
  playSound("tick");

  countdownTimerId = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft > 0) {
      els.countdownBadge.textContent = String(secondsLeft);
      playSound("tick");
    } else {
      clearInterval(countdownTimerId);
      countdownTimerId = null;
      els.countdownBadge.classList.add("hidden");
      revealRoundOutcome(playerChoice);
    }
  }, 1000);
}

function revealRoundOutcome(playerChoice) {
  const computerChoice = getComputerChoice();
  const outcome = determineWinner(playerChoice, computerChoice);

  const pInfo = CHOICES[playerChoice];
  const cInfo = CHOICES[computerChoice];

  // Reveal computer's choice
  els.computerAvatar.classList.remove("suspense-wobble");
  setChoiceEmoji(els.computerAvatar, cInfo.emoji);
  els.computerAvatar.classList.add("choice-pop");
  els.computerChoiceName.textContent = cInfo.label;

  // Update scores, streak & high score
  if (outcome === "win") {
    gameState.playerScore += 1;
    gameState.winStreak += 1;
    if (gameState.playerScore > gameState.highScore) {
      gameState.highScore = gameState.playerScore;
    }
    if (gameState.winStreak > gameState.highScore) {
      gameState.highScore = gameState.winStreak;
    }

    els.resultTitle.textContent = "You Win!";
    els.resultDetail.textContent = `${pInfo.label} (${pInfo.emoji}) beats ${cInfo.label} (${cInfo.emoji})`;
    els.resultCard.classList.add("result-win");
    els.playerStage.classList.add("win-glow");
    els.computerStage.classList.add("lose-shake");

    const randomMotivation =
      MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];
    els.motivationBanner.textContent = `✨ ${randomMotivation}`;
    els.motivationBanner.classList.remove("hidden");
    playSound("win");
  } else if (outcome === "lose") {
    gameState.computerScore += 1;
    gameState.winStreak = 0;

    els.resultTitle.textContent = "Computer Wins!";
    els.resultDetail.textContent = `${cInfo.label} (${cInfo.emoji}) beats ${pInfo.label} (${pInfo.emoji})`;
    els.resultCard.classList.add("result-lose");
    els.computerStage.classList.add("win-glow");
    els.playerStage.classList.add("lose-shake");
    playSound("lose");
  } else {
    gameState.drawScore += 1;

    els.resultTitle.textContent = "It's a Draw!";
    els.resultDetail.textContent = `Both picked ${pInfo.label} (${pInfo.emoji})`;
    els.resultCard.classList.add("result-draw");
    els.playerStage.classList.add("draw-pulse");
    els.computerStage.classList.add("draw-pulse");
    playSound("draw");
  }

  // Record in last 5 rounds history
  gameState.history.unshift({
    round: gameState.roundCount,
    playerChoice: pInfo.label,
    playerEmoji: pInfo.emoji,
    computerChoice: cInfo.label,
    computerEmoji: cInfo.emoji,
    outcome
  });
  gameState.history = gameState.history.slice(0, 5);
  gameState.roundCount += 1;

  // Check First-to-5 match completion
  if (
    gameState.raceToFive &&
    (gameState.playerScore >= TARGET_WIN_SCORE || gameState.computerScore >= TARGET_WIN_SCORE)
  ) {
    gameState.matchOver = true;
    const playerWonMatch = gameState.playerScore >= TARGET_WIN_SCORE;
    els.modalBadge.textContent = playerWonMatch ? "🏆" : "🤖";
    els.modalTitle.textContent = playerWonMatch ? "You Won the Match!" : "Computer Won the Match!";
    els.modalMessage.textContent = playerWonMatch
      ? `First to ${TARGET_WIN_SCORE} achieved! Final score: ${gameState.playerScore} – ${gameState.computerScore}.`
      : `Computer reached ${TARGET_WIN_SCORE} first! Final score: ${gameState.playerScore} – ${gameState.computerScore}.`;
    els.matchModal.classList.remove("hidden");
  }

  isCountdownRunning = false;
  updateUI();
  saveState();

  if (!gameState.matchOver) {
    els.playAgainBtn.classList.remove("hidden");
    setButtonsDisabled(false);
  }
}

function prepareNextRound() {
  if (isCountdownRunning) return;
  clearOutcomeClasses();
  els.countdownBadge.classList.add("hidden");
  els.motivationBanner.classList.add("hidden");
  els.playAgainBtn.classList.add("hidden");

  els.choiceBtns.forEach((btn) => btn.classList.remove("selected-choice"));

  setChoiceEmoji(els.playerAvatar, "❔");
  els.playerChoiceName.textContent = "Select a move";
  setChoiceEmoji(els.computerAvatar, "🤖");
  els.computerChoiceName.textContent = "Waiting...";

  els.resultTitle.textContent = "Make Your Move!";
  els.resultDetail.textContent = "Pick Stone, Paper, or Scissors to start the countdown.";

  setButtonsDisabled(false);
  updateUI();
}

function resetGame() {
  if (countdownTimerId) {
    clearInterval(countdownTimerId);
    countdownTimerId = null;
  }
  isCountdownRunning = false;

  const preservedHighScore = gameState.highScore;
  const preservedMode = gameState.raceToFive;

  gameState = {
    playerScore: 0,
    computerScore: 0,
    drawScore: 0,
    winStreak: 0,
    highScore: preservedHighScore,
    roundCount: 1,
    raceToFive: preservedMode,
    matchOver: false,
    history: []
  };

  els.matchModal.classList.add("hidden");
  prepareNextRound();
  saveState();
}

/* --------------------------------------------------------------------------
   UI Rendering
   -------------------------------------------------------------------------- */
function updateUI() {
  els.playerScore.textContent = String(gameState.playerScore);
  els.computerScore.textContent = String(gameState.computerScore);
  els.drawScore.textContent = String(gameState.drawScore);
  els.winStreak.textContent = String(gameState.winStreak);
  els.highScore.textContent = String(gameState.highScore);
  els.roundIndicator.textContent = `Round ${gameState.roundCount}`;
  els.raceProgress.textContent = `Race to ${TARGET_WIN_SCORE}: You ${gameState.playerScore} – ${gameState.computerScore} Bot`;

  renderHistory();
}

function renderHistory() {
  if (!gameState.history.length) {
    els.historyList.innerHTML =
      '<li class="history-empty">No rounds played yet. Pick Stone, Paper, or Scissors to start!</li>';
    return;
  }

  els.historyList.innerHTML = gameState.history
    .map((item) => {
      const badgeText =
        item.outcome === "win" ? "Win" : item.outcome === "lose" ? "Loss" : "Draw";
      return `
        <li class="history-item">
          <span class="history-matchup">
            <strong>#${item.round}</strong> • You ${item.playerEmoji} ${item.playerChoice} vs ${item.computerEmoji} ${item.computerChoice} Bot
          </span>
          <span class="history-badge ${item.outcome}">${badgeText}</span>
        </li>
      `;
    })
    .join("");
}

/* --------------------------------------------------------------------------
   Event Listeners & Initialization
   -------------------------------------------------------------------------- */
function attachEvents() {
  els.choiceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.dataset.choice;
      if (choice) {
        startRound(choice);
      }
    });
  });

  els.playAgainBtn.addEventListener("click", prepareNextRound);
  els.resetGameBtn.addEventListener("click", resetGame);
  els.modalPlayAgainBtn.addEventListener("click", resetGame);

  els.themeToggleBtn.addEventListener("click", toggleTheme);
  els.soundToggleBtn.addEventListener("click", toggleSound);
  els.modeToggleBtn.addEventListener("click", toggleRaceMode);
}

function init() {
  loadState();
  attachEvents();
  updateModeButtonUI();
  updateUI();
}

document.addEventListener("DOMContentLoaded", init);
