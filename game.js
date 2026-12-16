const PATCH_GOAL = 6;
const FUN_POINT_INTERVAL = 750;
const TEACHER_ARRIVAL_MIN = 6500;
const TEACHER_ARRIVAL_MAX = 12500;
const TEACHER_WALK_DURATION = 6000;
const TEACHER_LOOK_DURATION = 1750;

const tasks = [
  {
    prompt: "The score should grow by one. Pick the missing line.",
    code: "function addPoint(score) { ___ }",
    choices: ["return score + 1;", "return score - 1;", "return null;"],
    answer: 0,
  },
  {
    prompt: "Start the game when the player presses the button.",
    code: "startButton.addEventListener('click', ___);",
    choices: ["removeButton", "startGame", "stopGame"],
    answer: 1,
  },
  {
    prompt: "Move the player to the right by its speed.",
    code: "player.x ___ speed;",
    choices: ["+= ", "-= ", "=== "],
    answer: 0,
  },
  {
    prompt: "Show the win screen when the score reaches the target.",
    code: "if (score >= target) { ___ }",
    choices: ["score = 0;", "showWinScreen();", "hidePlayer();"],
    answer: 1,
  },
  {
    prompt: "Save the player's best score in the browser.",
    code: "localStorage.setItem('best', ___);",
    choices: ["null", "'erase'", "score"],
    answer: 2,
  },
  {
    prompt: "Keep the game drawing smoothly, frame after frame.",
    code: "___(gameLoop);",
    choices: ["clearInterval", "requestAnimationFrame", "removeEventListener"],
    answer: 1,
  },
];

const elements = {
  arcadePrompt: document.querySelector("#arcade-prompt"),
  arcadeScreen: document.querySelector("#arcade-screen"),
  classroom: document.querySelector("#classroom"),
  codeButton: document.querySelector("#code-button"),
  codeButtonHelp: document.querySelector("#code-button-help"),
  codeButtonTitle: document.querySelector("#code-button-title"),
  codeChoices: document.querySelector("#code-choices"),
  codeScreen: document.querySelector("#code-screen"),
  choiceFeedback: document.querySelector("#choice-feedback"),
  funCount: document.querySelector("#fun-count"),
  patchCount: document.querySelector("#patch-count"),
  playButton: document.querySelector("#play-button"),
  playButtonHelp: document.querySelector("#play-button-help"),
  playButtonTitle: document.querySelector("#play-button-title"),
  restartButton: document.querySelector("#restart-button"),
  startButton: document.querySelector("#start-button"),
  statusBanner: document.querySelector("#status-banner"),
  statusChip: document.querySelector("#status-chip"),
  statusIcon: document.querySelector("#status-icon"),
  statusMessage: document.querySelector("#status-message"),
  statusTitle: document.querySelector("#status-title"),
  teacherFigure: document.querySelector("#teacher-figure"),
  teacherSpeech: document.querySelector("#teacher-speech"),
  monitorCodeView: document.querySelector("#monitor-code-view"),
  secondaryTaskLabel: document.querySelector("#secondary-task-label"),
  taskCode: document.querySelector("#code-sample"),
  taskIndex: document.querySelector("#task-index"),
  taskPrompt: document.querySelector("#task-prompt"),
  assignmentFill: document.querySelector("#assignment-fill"),
  assignmentMeter: document.querySelector("#assignment-meter"),
};

let phase = "ready";
let screen = "game";
let teacherState = "away";
let patches = 0;
let funPoints = 0;
let playHeld = false;
let keyboardPlay = false;
let teacherArrivalTimer = 0;
let teacherWalkTimer = 0;
let teacherLookTimer = 0;
let teacherLeaveTimer = 0;
let funPointTimer = 0;
let feedbackTimer = 0;

function setStatus(state, icon, title, message, chip) {
  elements.statusBanner.dataset.state = state;
  elements.statusIcon.textContent = icon;
  elements.statusTitle.textContent = title;
  elements.statusMessage.textContent = message;
  elements.statusChip.textContent = chip;
}

function setClassroomState(state) {
  elements.classroom.dataset.state = state;
  elements.classroom.dataset.screen = screen;
}

function updateButtons() {
  const active = phase === "playing";
  elements.startButton.hidden = phase !== "ready";
  elements.restartButton.hidden = phase !== "caught" && phase !== "complete";
  elements.playButton.disabled = !active || screen !== "game";
  elements.codeButton.disabled = !active;
  elements.playButtonTitle.textContent = playHeld ? "BLASTING!" : "HOLD TO PLAY";
  elements.playButtonHelp.textContent = playHeld
    ? "Release when you want to stop"
    : "Keep holding to collect Byte Stars";
  elements.codeButtonTitle.textContent = screen === "game" ? "VIBE CODE" : "BACK TO GAME";
  elements.codeButtonHelp.textContent = screen === "game"
    ? "Alt+Tab or tap to solve a coding task"
    : "Switch back whenever you want";
}

function renderProgress() {
  elements.patchCount.textContent = `${patches} / ${PATCH_GOAL} PATCHES`;
  elements.assignmentFill.style.width = `${(patches / PATCH_GOAL) * 100}%`;
  elements.assignmentMeter.setAttribute("aria-valuenow", String(patches));
  elements.funCount.textContent = String(funPoints).padStart(2, "0");
  elements.funCount.classList.remove("score-pop");
  void elements.funCount.offsetWidth;
  elements.funCount.classList.add("score-pop");
}

function renderTask() {
  const task = tasks[patches];
  if (!task) return;

  elements.taskIndex.textContent = String(patches + 1).padStart(2, "0");
  elements.taskPrompt.textContent = task.prompt;
  elements.taskCode.textContent = task.code;
  elements.secondaryTaskLabel.textContent = `PATCH ${String(patches + 1).padStart(2, "0")} · ${task.prompt}`;
  elements.codeChoices.replaceChildren();

  task.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    const code = document.createElement("code");
    button.className = "code-choice";
    button.type = "button";
    button.dataset.choiceIndex = String(index);
    code.textContent = choice;
    button.append(code);
    elements.codeChoices.append(button);
  });
}

function clearTeacherTimers() {
  window.clearTimeout(teacherArrivalTimer);
  window.clearTimeout(teacherWalkTimer);
  window.clearTimeout(teacherLookTimer);
  window.clearTimeout(teacherLeaveTimer);
}

function scheduleTeacher() {
  const delay = TEACHER_ARRIVAL_MIN + Math.random() * (TEACHER_ARRIVAL_MAX - TEACHER_ARRIVAL_MIN);
  teacherArrivalTimer = window.setTimeout(startTeacherVisit, delay);
}

function startTeacherVisit() {
  if (phase !== "playing" || screen !== "game") return;

  teacherState = "approaching";
  elements.teacherFigure.setAttribute("aria-hidden", "false");
  setClassroomState("approaching");
  teacherWalkTimer = window.setTimeout(startTeacherCheck, TEACHER_WALK_DURATION);
}

function startTeacherCheck() {
  if (phase !== "playing" || screen !== "game" || teacherState !== "approaching") return;

  teacherState = "checking";
  elements.teacherSpeech.setAttribute("aria-hidden", "false");
  setClassroomState("checking");
  teacherLookTimer = window.setTimeout(getCaught, TEACHER_LOOK_DURATION);
}

function switchToCode() {
  if (phase !== "playing" || screen === "code") return;

  const saved = teacherState === "approaching" || teacherState === "checking";
  window.clearTimeout(teacherArrivalTimer);
  window.clearTimeout(teacherWalkTimer);
  window.clearTimeout(teacherLookTimer);
  stopArcadeHold();
  screen = "code";
  elements.arcadeScreen.hidden = true;
  elements.arcadeScreen.setAttribute("aria-hidden", "true");
  elements.monitorCodeView.hidden = false;
  elements.monitorCodeView.setAttribute("aria-hidden", "false");
  elements.codeScreen.hidden = false;
  elements.codeScreen.setAttribute("aria-hidden", "false");
  elements.teacherSpeech.setAttribute("aria-hidden", "true");
  renderTask();

  if (saved) {
    teacherState = "leaving";
    setClassroomState("safe");
    setStatus("safe", "✓", "Nice save!", "El tach saw your code and kept walking.", "ALL CLEAR");
    teacherLeaveTimer = window.setTimeout(() => {
      if (teacherState !== "leaving") return;
      teacherState = "away";
      elements.teacherFigure.setAttribute("aria-hidden", "true");
      elements.teacherSpeech.setAttribute("aria-hidden", "true");
      setClassroomState("coding");
    }, 850);
  } else {
    teacherState = "away";
    elements.teacherFigure.setAttribute("aria-hidden", "true");
    elements.teacherSpeech.setAttribute("aria-hidden", "true");
    setClassroomState("coding");
    setStatus("coding", "</>", "Vibe code time", "Choose the right fix for this patch.", "YOUR MOVE");
  }

  updateButtons();
}

function switchToGame() {
  if (phase !== "playing" || screen === "game") return;

  window.clearTimeout(teacherLeaveTimer);
  teacherState = "away";
  screen = "game";
  elements.codeScreen.hidden = true;
  elements.codeScreen.setAttribute("aria-hidden", "true");
  elements.arcadeScreen.hidden = false;
  elements.arcadeScreen.setAttribute("aria-hidden", "false");
  elements.monitorCodeView.hidden = true;
  elements.monitorCodeView.setAttribute("aria-hidden", "true");
  elements.teacherFigure.setAttribute("aria-hidden", "true");
  elements.teacherSpeech.setAttribute("aria-hidden", "true");
  elements.secondaryTaskLabel.textContent = `Assignment ready · ${patches}/${PATCH_GOAL} patches shipped`;
  setClassroomState("playing");
  setStatus("playing", "▶", "Back in the game", "Hold the button to blast Byte Stars. Your move.", "YOUR MOVE");
  updateButtons();
  scheduleTeacher();
}

function startArcadeHold() {
  if (phase !== "playing" || screen !== "game" || playHeld) return;

  playHeld = true;
  elements.classroom.dataset.holding = "true";
  elements.arcadePrompt.textContent = "BOOST! KEEP HOLDING TO GRAB STARS!";
  setStatus("playing", "✦", "Byte Blaster is live!", "Keep holding to rack up fun points.", "PLAYING");
  updateButtons();

  funPointTimer = window.setInterval(() => {
    if (!playHeld || phase !== "playing" || screen !== "game") return;
    funPoints += 5;
    renderProgress();
  }, FUN_POINT_INTERVAL);
}

function stopArcadeHold() {
  if (!playHeld) return;

  playHeld = false;
  window.clearInterval(funPointTimer);
  elements.classroom.dataset.holding = "false";
  elements.arcadePrompt.textContent = "Hold the button to blast and collect stars!";
  if (phase === "playing" && screen === "game" && teacherState === "away") {
    setStatus("playing", "✦", "Nice run!", "Hold again for more stars, or switch over to your assignment.", "YOUR MOVE");
  }
  updateButtons();
}

function chooseCode(event) {
  const button = event.target.closest("button[data-choice-index]");
  if (!button || !elements.codeChoices.contains(button) || phase !== "playing" || screen !== "code") return;

  const choiceIndex = Number(button.dataset.choiceIndex);
  const task = tasks[patches];
  if (!task) return;

  window.clearTimeout(feedbackTimer);
  if (choiceIndex !== task.answer) {
    elements.choiceFeedback.textContent = "Bug found! Try a different line.";
    elements.choiceFeedback.dataset.result = "wrong";
    elements.codeScreen.classList.remove("choice-wrong");
    void elements.codeScreen.offsetWidth;
    elements.codeScreen.classList.add("choice-wrong");
    feedbackTimer = window.setTimeout(() => {
      elements.codeScreen.classList.remove("choice-wrong");
    }, 420);
    return;
  }

  patches += 1;
  funPoints += 5;
  renderProgress();
  elements.choiceFeedback.textContent = "Patch shipped! Nice work.";
  elements.choiceFeedback.dataset.result = "correct";

  if (patches >= PATCH_GOAL) {
    finishAssignment();
    return;
  }

  renderTask();
  setStatus("coding", "✓", "Patch shipped!", "Keep coding or switch back to Byte Blaster.", "BUILDING");
}

function getCaught() {
  if (phase !== "playing" || screen !== "game") return;

  clearTeacherTimers();
  stopArcadeHold();
  phase = "caught";
  teacherState = "checking";
  elements.teacherFigure.setAttribute("aria-hidden", "false");
  elements.teacherSpeech.setAttribute("aria-hidden", "false");
  setClassroomState("caught");
  setStatus("caught", "×", "Busted by El tach!", `You shipped ${patches} of ${PATCH_GOAL} patches. Try another run.`, "BUSTED");
  updateButtons();
}

function finishAssignment() {
  clearTeacherTimers();
  stopArcadeHold();
  phase = "complete";
  screen = "code";
  teacherState = "away";
  elements.teacherFigure.setAttribute("aria-hidden", "true");
  elements.teacherSpeech.setAttribute("aria-hidden", "true");
  elements.arcadeScreen.hidden = true;
  elements.arcadeScreen.setAttribute("aria-hidden", "true");
  elements.monitorCodeView.hidden = false;
  elements.monitorCodeView.setAttribute("aria-hidden", "false");
  elements.codeScreen.hidden = false;
  elements.codeScreen.setAttribute("aria-hidden", "false");
  elements.taskPrompt.textContent = "All six patches shipped. You're the IT class legend!";
  elements.taskCode.textContent = "deploy(myAwesomeGame);";
  elements.secondaryTaskLabel.textContent = "ALL SIX PATCHES SHIPPED · GG!";
  elements.codeChoices.replaceChildren();
  elements.choiceFeedback.textContent = "Assignment complete!";
  elements.choiceFeedback.dataset.result = "correct";
  setClassroomState("complete");
  setStatus("complete", "✓", "Assignment shipped!", `You scored ${funPoints} fun points. GG!`, "GG!");
  updateButtons();
}

function resetGame() {
  clearTeacherTimers();
  window.clearInterval(funPointTimer);
  window.clearTimeout(feedbackTimer);
  phase = "ready";
  screen = "game";
  teacherState = "away";
  elements.teacherFigure.setAttribute("aria-hidden", "true");
  elements.teacherSpeech.setAttribute("aria-hidden", "true");
  patches = 0;
  funPoints = 0;
  playHeld = false;
  keyboardPlay = false;
  elements.classroom.dataset.holding = "false";
  elements.arcadeScreen.hidden = false;
  elements.arcadeScreen.setAttribute("aria-hidden", "false");
  elements.monitorCodeView.hidden = true;
  elements.monitorCodeView.setAttribute("aria-hidden", "true");
  elements.codeScreen.hidden = true;
  elements.codeScreen.setAttribute("aria-hidden", "true");
  elements.choiceFeedback.textContent = "";
  delete elements.choiceFeedback.dataset.result;
  renderProgress();
  renderTask();
  setClassroomState("ready");
  setStatus("ready", "▶", "Class is in session", "Choose your move: hold to play or switch over and solve a coding task.", "READY");
  updateButtons();
}

elements.startButton.addEventListener("click", () => {
  if (phase !== "ready") return;

  phase = "playing";
  screen = "game";
  elements.teacherFigure.setAttribute("aria-hidden", "true");
  elements.teacherSpeech.setAttribute("aria-hidden", "true");
  elements.arcadeScreen.hidden = false;
  elements.arcadeScreen.setAttribute("aria-hidden", "false");
  elements.monitorCodeView.hidden = true;
  elements.monitorCodeView.setAttribute("aria-hidden", "true");
  elements.codeScreen.hidden = true;
  elements.codeScreen.setAttribute("aria-hidden", "true");
  setClassroomState("playing");
  setStatus("playing", "✦", "Class is in session", "Hold to play Byte Blaster or switch over and vibe code.", "YOUR MOVE");
  updateButtons();
  scheduleTeacher();
});

elements.restartButton.addEventListener("click", resetGame);
elements.codeButton.addEventListener("click", () => {
  if (screen === "game") {
    switchToCode();
  } else {
    switchToGame();
  }
});
elements.codeChoices.addEventListener("click", chooseCode);

elements.playButton.addEventListener("pointerdown", (event) => {
  if (phase !== "playing" || screen !== "game") return;

  event.preventDefault();
  elements.playButton.setPointerCapture(event.pointerId);
  startArcadeHold();
});
elements.playButton.addEventListener("pointerup", stopArcadeHold);
elements.playButton.addEventListener("pointercancel", stopArcadeHold);
elements.playButton.addEventListener("lostpointercapture", stopArcadeHold);

elements.playButton.addEventListener("keydown", (event) => {
  if (event.code !== "Space" && event.code !== "Enter") return;
  event.preventDefault();
  if (event.repeat || keyboardPlay) return;

  keyboardPlay = true;
  startArcadeHold();
});
elements.playButton.addEventListener("keyup", (event) => {
  if ((event.code !== "Space" && event.code !== "Enter") || !keyboardPlay) return;
  event.preventDefault();
  keyboardPlay = false;
  stopArcadeHold();
});

function switchWhenWindowLeaves() {
  if (phase === "playing" && screen === "game" && (teacherState === "approaching" || teacherState === "checking")) {
    switchToCode();
  }
}

window.addEventListener("blur", switchWhenWindowLeaves);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) switchWhenWindowLeaves();
});
window.addEventListener("keydown", (event) => {
  if (event.altKey && event.key.toLowerCase() === "tab") {
    switchWhenWindowLeaves();
  }
});

renderProgress();
renderTask();
updateButtons();
