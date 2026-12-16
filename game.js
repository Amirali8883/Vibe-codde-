(() => {
  "use strict";

  const HIGH_SCORE_KEY = "vibe-coder-el-teach-high-score";
  const PLAYER_WALK_CUE_MS = 700;
  const STUDENT_THOUGHTS = ["Hmm...", "Good code.", "Focus!", "Nice setup.", "Keep going..."];
  const PACE_OPTIONS = [
    { name: "slow stroll", speed: 9 },
    { name: "normal walk", speed: 14 },
    { name: "fast power-walk", speed: 21 },
  ];
  const WAYPOINTS = {
    Door: { x: 89, y: 34, scale: 0.39 },
    Student_1: { x: 15, y: 64, scale: 0.61 },
    Student_2: { x: 40, y: 55, scale: 0.52 },
    Student_3: { x: 66, y: 64, scale: 0.6 },
    Student_4: { x: 85, y: 54, scale: 0.51 },
    Player_Desk: { x: 51, y: 91, scale: 1.05 },
  };
  const STUDENT_WAYPOINTS = ["Student_1", "Student_2", "Student_3", "Student_4"];
  const $ = (selector) => document.querySelector(selector);
  const room = $("#room");
  const frontView = $("#front-view");
  const rearView = $("#rear-view");
  const patrolTeacher = $("#patrol-teacher");
  const patrolBubble = $("#patrol-bubble");
  const ui = {
    score: $("#score"),
    highScore: $("#high-score"),
    statusLine: $("#status-line"),
    statusIcon: $("#status-icon"),
    statusTitle: $("#status-title"),
    statusMessage: $("#status-message"),
    dangerFill: $("#danger-fill"),
    dangerMeter: $("#danger-meter"),
    dangerText: $("#danger-text"),
    storageNote: $("#storage-note"),
    leftGame: $("#left-game"),
    leftCode: $("#left-code"),
    rightYoutube: $("#right-youtube"),
    rightTeams: $("#right-teams"),
    leftMonitor: $("#left-monitor"),
    rightMonitor: $("#right-monitor"),
    leftToggle: $("#left-toggle"),
    rightToggle: $("#right-toggle"),
    leftToggleLabel: $("#left-toggle-label"),
    rightToggleLabel: $("#right-toggle-label"),
    lookButton: $("#look-button"),
    startScreen: $("#start-screen"),
    resultScreen: $("#result-screen"),
    resultBadge: $("#result-badge"),
    resultTitle: $("#result-title"),
    resultCopy: $("#result-copy"),
    finalScore: $("#final-score"),
    bestNote: $("#best-note"),
    lookPanel: $("#look-panel"),
    lookMessage: $("#look-message"),
    typedOutput: $("#typed-output"),
    typingCount: $("#typing-count"),
    ytProgress: $("#yt-progress"),
    ytVideo: $("#yt-video"),
    ytArt: $("#yt-art"),
    ytCaption: $("#yt-caption"),
    ytViews: $("#yt-views"),
    blastButton: $("#blast-button"),
    skipVideo: $("#skip-video"),
    soundButton: $("#sound-button"),
    soundIcon: $("#sound-icon"),
    soundLabel: $("#sound-label"),
    teacherNearShadow: $("#peripheral-shadow"),
  };

  let highScore = 0;
  let storageAvailable = true;
  try {
    highScore = Math.max(0, Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0);
  } catch (error) {
    storageAvailable = false;
    ui.storageNote.textContent = "High score storage is blocked in this browser.";
  }

  const state = {
    running: false,
    score: 0,
    left: "game",
    right: "youtube",
    soundOn: true,
    audio: null,
    suspicion: 0,
    lastTypingAt: -Infinity,
    recentTyping: [],
    typedChars: 0,
    codeBuffer: "",
    lastFrame: 0,
    isLooking: false,
    videoProgress: 0,
    videoElapsed: 0,
    videoIndex: 0,
    scoreFraction: 0,
    ai: null,
  };

  const videos = [
    { art: "🪐", caption: "I built a tiny game in IT class...", views: "42K views · 2 min ago" },
    { art: "🧪", caption: "3 coding tricks that feel like cheating", views: "18K views · 5 min ago" },
    { art: "👾", caption: "This space runner gets impossible fast", views: "91K views · 1 min ago" },
  ];

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function randomInt(min, max) {
    return Math.floor(randomBetween(min, max + 1));
  }

  function setStatus(title, message, tone = "normal", icon = "●") {
    ui.statusTitle.textContent = title;
    ui.statusMessage.textContent = message;
    ui.statusLine.dataset.tone = tone;
    ui.statusIcon.textContent = icon;
  }

  function updateHud() {
    const visibleScore = Math.floor(state.score);
    ui.score.textContent = String(visibleScore);
    ui.highScore.textContent = String(highScore);
    if (visibleScore <= highScore) return;

    highScore = visibleScore;
    ui.highScore.textContent = String(highScore);
    if (!storageAvailable) return;

    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
    } catch (error) {
      storageAvailable = false;
      ui.storageNote.textContent = "High score could not be saved; it will reset when you close this page.";
    }
  }

  function addScore(amount) {
    if (!state.running) return;
    state.score += amount;
    updateHud();
  }

  function setModes() {
    ui.leftGame.hidden = state.left !== "game";
    ui.leftCode.hidden = state.left !== "code";
    ui.rightYoutube.hidden = state.right !== "youtube";
    ui.rightTeams.hidden = state.right !== "teams";
    room.dataset.left = state.left;
    room.dataset.right = state.right;
    ui.leftToggleLabel.textContent = `Left: ${state.left === "game" ? "Game" : "VS Code"}`;
    ui.rightToggleLabel.textContent = `Right: ${state.right === "youtube" ? "YouTube" : "Teams"}`;
  }

  function flashMonitor(monitor) {
    monitor.classList.remove("is-switching");
    void monitor.offsetWidth;
    monitor.classList.add("is-switching");
    window.setTimeout(() => monitor.classList.remove("is-switching"), 220);
  }

  function isWorking() {
    return state.left === "code" && state.right === "teams";
  }

  function isActivelyTyping(now = performance.now()) {
    state.recentTyping = state.recentTyping.filter((time) => now - time <= 1500);
    return state.recentTyping.length >= 2 && now - state.lastTypingAt <= 1300;
  }

  function setTeacherPhase(phase) {
    state.ai.phase = phase;
    room.dataset.teacher = phase;
    patrolTeacher.dataset.phase = phase;
  }

  function setTeacherLookAccessibility() {
    patrolTeacher.setAttribute("aria-hidden", String(!state.isLooking));
    frontView.setAttribute("aria-hidden", String(state.isLooking));
    rearView.setAttribute("aria-hidden", String(!state.isLooking));
  }

  function describeLook() {
    const ai = state.ai;
    if (ai.phase === "door-pause") return "El Teach is by the classroom door, deciding where to go.";
    if (ai.phase === "student-inspect") return `He is checking ${ai.currentWaypoint.replace("_", " ")}: “${ai.thought}”`;
    if (ai.phase === "player-lean") return "He reached your desk and is leaning in. Check both screens!";
    if (ai.phase === "player-inspect") return "He is looking at both monitors right now.";
    if (ai.phase === "player-suspicious") return "He is lingering. Keep coding on both work screens.";
    if (ai.phase === "approval") return "“Nice work.” El Teach nods and heads off to another desk.";
    if (ai.targetWaypoint === "Player_Desk") {
      return `He is coming toward your desk at a ${ai.paceName}.`;
    }
    if (ai.targetWaypoint) {
      return `He is walking to ${ai.targetWaypoint.replace("_", " ")} at a ${ai.paceName}.`;
    }
    return "The class is in view. He is between patrol stops.";
  }

  function setLooking(looking) {
    if (!state.running && looking) return;
    if (state.isLooking === looking) return;
    state.isLooking = looking;
    room.dataset.looking = String(looking);
    ui.lookButton.setAttribute("aria-pressed", String(looking));
    ui.lookPanel.hidden = !looking;
    if (looking) {
      ui.lookMessage.textContent = describeLook();
      setTeacherLookAccessibility();
    } else {
      setTeacherLookAccessibility();
    }
  }

  function toggleLeft() {
    if (!state.running) return;
    state.left = state.left === "game" ? "code" : "game";
    setModes();
    flashMonitor(ui.leftMonitor);
    if (state.left === "code") ui.typedOutput.textContent = state.codeBuffer;
    if (isPlayerInspection() && !isWorking()) {
      catchPlayer("El Teach saw Byte Blaster while checking your desk.");
    }
  }

  function toggleRight() {
    if (!state.running) return;
    state.right = state.right === "youtube" ? "teams" : "youtube";
    setModes();
    flashMonitor(ui.rightMonitor);
    if (isPlayerInspection() && !isWorking()) {
      catchPlayer("El Teach saw YouTube while checking your desk.");
    }
  }

  function isPlayerInspection() {
    return state.ai.phase === "player-inspect" || state.ai.phase === "player-suspicious";
  }

  function beginAudio() {
    if (!state.soundOn || state.audio) return;
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) {
      ui.storageNote.textContent = "Footstep audio is unavailable; visual danger cues still work.";
      ui.soundButton.setAttribute("aria-pressed", "false");
      state.soundOn = false;
      return;
    }

    try {
      state.audio = new AudioContextType();
      state.audio.resume().catch(() => {
        ui.storageNote.textContent = "Footstep audio was blocked; visual danger cues still work.";
        state.soundOn = false;
        ui.soundButton.setAttribute("aria-pressed", "false");
      });
    } catch (error) {
      ui.storageNote.textContent = "Footstep audio could not start; visual danger cues still work.";
      state.soundOn = false;
      ui.soundButton.setAttribute("aria-pressed", "false");
    }
  }

  function playFootstep(proximity, isPlayerRoute) {
    if (!state.soundOn || !state.audio) return;
    const now = state.audio.currentTime;
    const level = isPlayerRoute ? 0.012 + proximity * 0.052 : 0.004 + proximity * 0.012;
    const oscillator = state.audio.createOscillator();
    const gain = state.audio.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(isPlayerRoute ? 52 + proximity * 24 : 47, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    oscillator.connect(gain);
    gain.connect(state.audio.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }

  function createAI(now) {
    const door = WAYPOINTS.Door;
    return {
      phase: "door-pause",
      currentWaypoint: "Door",
      targetWaypoint: null,
      x: door.x,
      y: door.y,
      scale: door.scale,
      from: { ...door },
      destination: null,
      moveStartedAt: now,
      moveDuration: 0,
      distanceAtStart: 0,
      paceName: "slow stroll",
      routeEvent: "none",
      routeEventAt: 0,
      routeEventDuration: 0,
      routeEventOffset: 0,
      nextFootstepAt: now + 500,
      nextActionAt: now + randomBetween(850, 1500),
      inspectUntil: 0,
      playerCueUntil: 0,
      approvalUntil: 0,
      visitsSincePlayer: 0,
      visitsBeforePlayer: randomInt(1, 3),
      lastStudent: "",
      thought: "",
      motion: "idle",
    };
  }

  function startGame() {
    state.running = true;
    state.score = 0;
    state.left = "game";
    state.right = "youtube";
    state.suspicion = 0;
    state.lastTypingAt = -Infinity;
    state.recentTyping = [];
    state.typedChars = 0;
    state.codeBuffer = "";
    state.videoProgress = 0;
    state.videoElapsed = 0;
    state.videoIndex = 0;
    state.scoreFraction = 0;
    state.isLooking = false;

    const now = performance.now();
    state.lastFrame = now;
    state.ai = createAI(now);
    patrolTeacher.style.setProperty("--x", `${state.ai.x}%`);
    patrolTeacher.style.setProperty("--y", `${state.ai.y}%`);
    patrolTeacher.style.setProperty("--scale", String(state.ai.scale));
    patrolBubble.hidden = true;
    rearView.dataset.inspecting = "";
    rearView.dataset.target = "";
    room.dataset.playerNear = "false";
    room.dataset.looking = "false";

    ui.typedOutput.textContent = "";
    ui.typingCount.textContent = "READY";
    ui.ytProgress.style.width = "0%";
    ui.startScreen.hidden = true;
    ui.resultScreen.hidden = true;
    ui.lookPanel.hidden = true;
    ui.leftToggle.disabled = false;
    ui.rightToggle.disabled = false;
    ui.lookButton.disabled = false;
    setModes();
    setTeacherPhase("door-pause");
    setTeacherLookAccessibility();
    setStatus("The classroom is settling down.", "El Teach is starting his rounds at the door.", "normal", "●");
    beginAudio();
    updateHud();
    requestAnimationFrame(gameLoop);
  }

  function finishGame(message) {
    if (!state.running) return;
    state.running = false;
    setLooking(false);
    patrolBubble.hidden = true;
    setTeacherPhase("caught");
    ui.finalScore.textContent = String(Math.floor(state.score));
    ui.resultBadge.textContent = "CAUGHT BY EL TEACH";
    ui.resultBadge.classList.remove("good");
    ui.resultTitle.textContent = "El Teach caught you slacking!";
    ui.resultCopy.textContent = message;
    ui.bestNote.textContent = Math.floor(state.score) >= highScore
      ? "New high score. Nice work."
      : `Best score: ${highScore}`;
    ui.resultScreen.hidden = false;
    ui.leftToggle.disabled = true;
    ui.rightToggle.disabled = true;
    ui.lookButton.disabled = true;
    setStatus("El Teach caught you slacking!", message, "danger", "!");
  }

  function catchPlayer(message) {
    finishGame(message || "Your screens did not look like work.");
  }

  function approvePlayer(now) {
    if (!state.running) return;
    const ai = state.ai;
    ai.currentWaypoint = "Player_Desk";
    ai.targetWaypoint = null;
    ai.approvalUntil = now + 1700;
    ai.motion = "idle";
    patrolBubble.textContent = "Nice work.";
    patrolBubble.hidden = false;
    rearView.dataset.inspecting = "";
    setTeacherPhase("approval");
    state.suspicion = 0;
    room.dataset.playerNear = "false";
    addScore(150);
    setStatus("Nice work.", "El Teach nods: +150 Stealth Bonus. He is walking off to check another desk.", "good", "✓");
  }

  function enterPlayerDesk(now) {
    const ai = state.ai;
    ai.currentWaypoint = "Player_Desk";
    ai.targetWaypoint = "Player_Desk";
    ai.x = WAYPOINTS.Player_Desk.x;
    ai.y = WAYPOINTS.Player_Desk.y;
    ai.scale = WAYPOINTS.Player_Desk.scale;
    ai.playerCueUntil = now + PLAYER_WALK_CUE_MS;
    ai.motion = "idle";
    patrolBubble.hidden = true;
    rearView.dataset.inspecting = "";
    setTeacherPhase("player-lean");
    room.dataset.playerNear = "true";
    state.suspicion = Math.min(100, state.suspicion + 12);
    setStatus("El Teach is leaning in behind you.", "Make sure both monitors show work and keep typing.", "danger", "!");
  }

  function beginPlayerInspection(now) {
    const ai = state.ai;
    ai.targetWaypoint = "Player_Desk";
    ai.motion = "idle";
    if (!isWorking()) {
      catchPlayer("He found Byte Blaster or YouTube still open.");
      return;
    }
    if (isActivelyTyping(now)) {
      approvePlayer(now);
      return;
    }
    ai.inspectUntil = now + 3000 + Math.min(2400, state.suspicion * 20);
    setTeacherPhase("player-suspicious");
    setStatus("He is checking if you're really working.", "Type in VS Code while Teams is open, or he will linger until something looks off.", "danger", "!");
  }

  function chooseStudentWaypoint() {
    const options = STUDENT_WAYPOINTS.filter((waypoint) => waypoint !== state.ai.currentWaypoint);
    if (options.length === 0) return STUDENT_WAYPOINTS[randomInt(0, STUDENT_WAYPOINTS.length - 1)];
    return options[randomInt(0, options.length - 1)];
  }

  function chooseNextTarget(now) {
    const ai = state.ai;
    if (ai.currentWaypoint === "Player_Desk") {
      ai.visitsSincePlayer = 0;
      ai.visitsBeforePlayer = randomInt(1, 3);
      startWalk(Math.random() < 0.3 ? "Door" : chooseStudentWaypoint(), now);
      return;
    }
    if (ai.currentWaypoint === "Door") {
      startWalk(chooseStudentWaypoint(), now);
      return;
    }

    if (ai.visitsSincePlayer < ai.visitsBeforePlayer) {
      startWalk(chooseStudentWaypoint(), now);
      return;
    }

    if (Math.random() < 0.64) {
      startWalk("Player_Desk", now);
      return;
    }

    ai.visitsSincePlayer = 0;
    ai.visitsBeforePlayer = randomInt(1, 2);
    startWalk(chooseStudentWaypoint(), now);
  }

  function startWalk(targetWaypoint, now) {
    const ai = state.ai;
    const from = { x: ai.x, y: ai.y, scale: ai.scale };
    const destination = WAYPOINTS[targetWaypoint];
    const distance = Math.hypot((destination.x - from.x) * 0.85, destination.y - from.y);
    const pace = PACE_OPTIONS[randomInt(0, PACE_OPTIONS.length - 1)];
    const duration = Math.max(1800, distance / pace.speed * 1000);
    const eventRoll = Math.random();

    ai.targetWaypoint = targetWaypoint;
    rearView.dataset.target = targetWaypoint;
    ai.from = from;
    ai.destination = destination;
    ai.moveStartedAt = now;
    ai.moveDuration = duration;
    ai.distanceAtStart = Math.max(1, distance);
    ai.paceName = pace.name;
    ai.routeEvent = eventRoll < 0.27 ? "pause" : eventRoll < 0.43 ? "fakeout" : "none";
    ai.routeEventAt = randomBetween(0.32, 0.72);
    ai.routeEventDuration = ai.routeEvent === "pause" ? 1000 : 850;
    ai.routeEventOffset = randomBetween(4, 8) * (Math.random() < 0.5 ? -1 : 1);
    ai.nextFootstepAt = now + 180;
    ai.motion = "walk";
    patrolBubble.hidden = true;
    rearView.dataset.inspecting = "";
    setTeacherPhase("walking");
  }

  function interpolate(from, to, progress) {
    const eased = progress * progress * (3 - 2 * progress);
    return {
      x: from.x + (to.x - from.x) * eased,
      y: from.y + (to.y - from.y) * eased,
      scale: from.scale + (to.scale - from.scale) * eased,
    };
  }

  function updateWalk(now) {
    const ai = state.ai;
    const elapsed = now - ai.moveStartedAt;
    const eventStart = ai.moveDuration * ai.routeEventAt;
    const eventEnd = eventStart + ai.routeEventDuration;
    let movementElapsed = elapsed;
    let eventProgress = 0;
    const inEvent = ai.routeEvent !== "none" && elapsed >= eventStart && elapsed < eventEnd;

    if (elapsed >= eventStart) movementElapsed = Math.max(eventStart, elapsed - ai.routeEventDuration);
    if (inEvent) {
      movementElapsed = eventStart;
      eventProgress = (elapsed - eventStart) / ai.routeEventDuration;
      ai.motion = ai.routeEvent === "pause" ? "paused" : "fakeout";
    } else {
      ai.motion = "walk";
    }

    const progress = Math.min(1, movementElapsed / ai.moveDuration);
    const pose = interpolate(ai.from, ai.destination, progress);
    if (inEvent && ai.routeEvent === "fakeout") {
      const offset = Math.sin(eventProgress * Math.PI) * ai.routeEventOffset;
      pose.x += offset;
      pose.y += Math.abs(offset) * 0.22;
    }

    ai.x = pose.x;
    ai.y = pose.y;
    ai.scale = pose.scale;

    if (now >= ai.nextFootstepAt && !inEvent) {
      const isPlayerRoute = ai.targetWaypoint === "Player_Desk";
      const proximity = isPlayerRoute
        ? Math.min(1, Math.max(0, 1 - distanceToPlayer() / ai.distanceAtStart))
        : progress * 0.2;
      playFootstep(proximity, isPlayerRoute);
      const paceDelay = ai.paceName === "fast power-walk" ? 430 : ai.paceName === "normal walk" ? 610 : 820;
      ai.nextFootstepAt = now + paceDelay + (isPlayerRoute ? 0 : 220);
    }

    if (ai.targetWaypoint === "Player_Desk" && distanceToPlayer() <= 25) {
      room.dataset.playerNear = "true";
      ui.teacherNearShadow.setAttribute("aria-hidden", "false");
      setStatus("Footsteps are getting closer.", "El Teach is almost at your desk. Check both work screens.", "danger", "!");
    } else {
      room.dataset.playerNear = "false";
      ui.teacherNearShadow.setAttribute("aria-hidden", "true");
    }

    if (elapsed >= ai.moveDuration + (ai.routeEvent === "none" ? 0 : ai.routeEventDuration)) {
      arriveAtWaypoint(now);
    }
  }

  function distanceToPlayer() {
    const player = WAYPOINTS.Player_Desk;
    return Math.hypot((player.x - state.ai.x) * 0.85, player.y - state.ai.y);
  }

  function arriveAtWaypoint(now) {
    const ai = state.ai;
    ai.currentWaypoint = ai.targetWaypoint;
    ai.targetWaypoint = null;
    ai.x = ai.destination.x;
    ai.y = ai.destination.y;
    ai.scale = ai.destination.scale;
    ai.motion = "idle";
    room.dataset.playerNear = "false";

    if (ai.currentWaypoint === "Player_Desk") {
      enterPlayerDesk(now);
      return;
    }
    if (ai.currentWaypoint === "Door") {
      setTeacherPhase("door-pause");
      ai.nextActionAt = now + randomBetween(850, 1450);
      return;
    }

    ai.visitsSincePlayer += 1;
    ai.lastStudent = ai.currentWaypoint;
    ai.thought = STUDENT_THOUGHTS[randomInt(0, STUDENT_THOUGHTS.length - 1)];
    patrolBubble.textContent = ai.thought;
    patrolBubble.hidden = false;
    rearView.dataset.inspecting = ai.currentWaypoint;
    setTeacherPhase("student-inspect");
    ai.inspectUntil = now + randomBetween(2000, 3000);
    setStatus("El Teach is checking another desk.", "Keep watching the aisles. Your desk is not the only stop.", "normal", "●");
  }

  function finishStudentInspection(now) {
    patrolBubble.hidden = true;
    rearView.dataset.inspecting = "";
    chooseNextTarget(now);
  }

  function updatePatrol(now, dt) {
    const ai = state.ai;
    if (ai.phase === "door-pause" && now >= ai.nextActionAt) {
      chooseNextTarget(now);
    } else if (ai.phase === "walking") {
      updateWalk(now);
    } else if (ai.phase === "student-inspect" && now >= ai.inspectUntil) {
      finishStudentInspection(now);
    } else if (ai.phase === "player-lean" && now >= ai.playerCueUntil) {
      setTeacherPhase("player-inspect");
      beginPlayerInspection(now);
    } else if (ai.phase === "player-inspect") {
      if (!isWorking()) {
        catchPlayer("He found a fun screen when he reached your desk.");
      } else if (isActivelyTyping(now)) {
        approvePlayer(now);
      } else {
        ai.inspectUntil = now + 3100 + Math.min(2600, state.suspicion * 18);
        setTeacherPhase("player-suspicious");
        setStatus("He is checking if you're really working.", "Start typing in VS Code while Teams is open.", "danger", "!");
      }
    } else if (ai.phase === "player-suspicious") {
      if (!isWorking()) {
        catchPlayer("He noticed a fun screen while lingering at your desk.");
      } else if (isActivelyTyping(now)) {
        approvePlayer(now);
      } else if (now >= ai.inspectUntil) {
        catchPlayer("He waited, but you never started vibe coding.");
      }
    } else if (ai.phase === "approval" && now >= ai.approvalUntil) {
      patrolBubble.hidden = true;
      chooseNextTarget(now);
    }

    if (isWorking() && ai.phase === "walking" && now - state.lastTypingAt > 1800) {
      state.suspicion = Math.min(100, state.suspicion + dt * 5);
    } else if (isWorking() && now - state.lastTypingAt <= 1800) {
      state.suspicion = Math.max(0, state.suspicion - dt * 7);
    } else if (!isWorking() && ai.phase === "door-pause") {
      state.suspicion = Math.max(0, state.suspicion - dt * 2);
    }
  }

  function renderTeacher() {
    const ai = state.ai;
    patrolTeacher.style.setProperty("--x", `${ai.x}%`);
    patrolTeacher.style.setProperty("--y", `${ai.y}%`);
    patrolTeacher.style.setProperty("--scale", String(ai.scale));
    patrolTeacher.dataset.motion = ai.motion;
    patrolTeacher.dataset.phase = ai.phase;

    if (ai.phase === "walking" && ai.targetWaypoint === "Player_Desk") {
      const remaining = distanceToPlayer();
      const progress = Math.max(0, 1 - remaining / ai.distanceAtStart);
      renderDanger(progress * 100, "player");
      room.dataset.playerNear = String(remaining <= 25);
      ui.teacherNearShadow.setAttribute("aria-hidden", String(remaining > 25));
    } else if (ai.phase === "player-lean" || ai.phase === "player-inspect" || ai.phase === "player-suspicious") {
      renderDanger(100, "player");
      room.dataset.playerNear = "true";
      ui.teacherNearShadow.setAttribute("aria-hidden", "false");
    } else {
      const lowDanger = Math.min(20, state.suspicion * .22);
      renderDanger(lowDanger, "patrol");
      room.dataset.playerNear = "false";
      ui.teacherNearShadow.setAttribute("aria-hidden", "true");
    }

    if (state.isLooking) ui.lookMessage.textContent = describeLook();
  }

  function renderDanger(danger, route) {
    const value = Math.max(0, Math.min(100, Math.round(danger)));
    ui.dangerFill.style.width = `${value}%`;
    ui.dangerMeter.setAttribute("aria-valuenow", String(value));

    if (state.ai.phase === "player-suspicious") {
      ui.dangerText.textContent = "SUSPICIOUS";
    } else if (state.ai.phase === "player-lean" || state.ai.phase === "player-inspect" || value >= 93) {
      ui.dangerText.textContent = "AT YOUR DESK";
    } else if (route === "player" && value > 66) {
      ui.dangerText.textContent = "VERY CLOSE";
    } else if (route === "player" && value > 0) {
      ui.dangerText.textContent = "APPROACHING";
    } else if (state.ai.phase === "approval") {
      ui.dangerText.textContent = "WALKING OFF";
    } else if (state.ai.phase === "student-inspect") {
      ui.dangerText.textContent = "CHECKING CLASS";
    } else if (value > 8) {
      ui.dangerText.textContent = "IN THE ROOM";
    } else {
      ui.dangerText.textContent = "DISTANT";
    }
  }

  function gameLoop(now) {
    if (!state.running) return;
    const dt = Math.min(.25, Math.max(0, (now - state.lastFrame) / 1000));
    state.lastFrame = now;

    if (state.left === "game") state.scoreFraction += dt * 1.15;
    if (state.right === "youtube") {
      state.scoreFraction += dt * .7;
      state.videoElapsed += dt;
      state.videoProgress += dt * 3.2;
      if (state.videoElapsed >= 11) {
        state.videoElapsed = 0;
        addScore(8);
        nextVideo();
      }
      ui.ytProgress.style.width = `${Math.min(100, state.videoProgress)}%`;
      if (state.videoProgress >= 100) state.videoProgress = 0;
    }
    if (state.scoreFraction >= 1) {
      const passivePoints = Math.floor(state.scoreFraction);
      state.scoreFraction -= passivePoints;
      addScore(passivePoints);
    }

    updatePatrol(now, dt);
    renderTeacher();
    updateHud();
    requestAnimationFrame(gameLoop);
  }

  function lookBack() {
    if (!state.running) return;
    setLooking(true);
  }

  function lookForward() {
    setLooking(false);
  }

  function fakeType(key) {
    if (!state.running || state.left !== "code") return;
    const now = performance.now();
    state.lastTypingAt = now;
    state.recentTyping.push(now);
    state.recentTyping = state.recentTyping.filter((time) => now - time <= 1500);
    state.typedChars += 1;

    if (key === "Backspace") {
      state.codeBuffer = state.codeBuffer.slice(0, -1);
    } else if (key === "Enter") {
      state.codeBuffer += "\n";
    } else if (key.length === 1 && /^[a-z0-9_{}();.=+\- ]$/i.test(key)) {
      state.codeBuffer += key;
    }
    if (state.codeBuffer.length > 420) state.codeBuffer = state.codeBuffer.slice(-300);
    ui.typedOutput.textContent = state.codeBuffer;
    ui.typingCount.textContent = `${state.typedChars} KEYSTROKES`;
    if (state.ai.phase === "door-pause" || state.ai.phase === "student-inspect" || state.ai.phase === "walking") {
      state.suspicion = Math.max(0, state.suspicion - 5);
    }
  }

  function nextVideo() {
    state.videoIndex = (state.videoIndex + 1) % videos.length;
    state.videoElapsed = 0;
    state.videoProgress = 0;
    const video = videos[state.videoIndex];
    ui.ytArt.textContent = video.art;
    ui.ytCaption.textContent = video.caption;
    ui.ytViews.textContent = video.views;
    ui.ytVideo.dataset.scene = String(state.videoIndex);
    ui.ytProgress.style.width = "0%";
    if (state.running && state.right === "youtube") addScore(3);
  }

  function handleKeyDown(event) {
    if (!state.running) return;
    const key = event.key.toLowerCase();
    if (key === "tab" || key === "1") {
      event.preventDefault();
      toggleLeft();
    } else if (key === "2" || key === "q") {
      event.preventDefault();
      toggleRight();
    } else if (event.code === "Space" || key === "s" || key === "a" || key === "d") {
      event.preventDefault();
      lookBack();
    } else if (state.left === "code" && (/^[a-z]$/i.test(event.key) || key === "backspace" || key === "enter")) {
      if (key === "enter") event.preventDefault();
      fakeType(key === "backspace" ? "Backspace" : key === "enter" ? "Enter" : event.key);
    }
  }

  function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    if (event.code === "Space" || key === "s" || key === "a" || key === "d") {
      event.preventDefault();
      lookForward();
    }
  }

  document.addEventListener("keydown", handleKeyDown);
  document.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", lookForward);

  $("#start-button").addEventListener("click", startGame);
  $("#replay-button").addEventListener("click", startGame);
  ui.leftToggle.addEventListener("click", toggleLeft);
  ui.rightToggle.addEventListener("click", toggleRight);
  ui.lookButton.addEventListener("pointerdown", (event) => {
    if (!state.running) return;
    event.preventDefault();
    ui.lookButton.setPointerCapture(event.pointerId);
    lookBack();
  });
  ui.lookButton.addEventListener("pointerup", lookForward);
  ui.lookButton.addEventListener("pointercancel", lookForward);
  ui.lookButton.addEventListener("lostpointercapture", lookForward);
  ui.blastButton.addEventListener("click", () => {
    if (!state.running || state.left !== "game") return;
    addScore(5);
    $("#game-world").animate(
      [{ transform: "scale(1)" }, { transform: "scale(.97)" }, { transform: "scale(1)" }],
      { duration: 180 },
    );
  });
  ui.skipVideo.addEventListener("click", nextVideo);
  ui.soundButton.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    ui.soundButton.setAttribute("aria-pressed", String(state.soundOn));
    ui.soundIcon.textContent = state.soundOn ? "♫" : "♪";
    ui.soundLabel.textContent = state.soundOn ? "SOUND" : "MUTED";
    if (state.soundOn) beginAudio();
  });

  setModes();
  ui.highScore.textContent = String(highScore);
  if (!storageAvailable && !ui.storageNote.textContent) {
    ui.storageNote.textContent = "High score storage is blocked in this browser.";
  }
})();
