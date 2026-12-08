// match.js — the pure match simulation: players, ball, AI, keeper, goals,
// corners, free kicks, stamina and stats. No DOM, no canvas: headless Node
// can import this and play full matches, and the browser renders its state.
import { FORMATIONS, GOAL, MATCH_SECONDS, OVERTIME_SECONDS, PITCH, TEAMS, TUNING } from './config.js';
import { clamp, dist, mulberry32, range } from './random.js';

const T = TUNING;

export function createMatch(opts = {}) {
  const rng = mulberry32(opts.seed ?? 20261207);
  const duration = opts.duration ?? MATCH_SECONDS;
  const stage = opts.stage ?? 'semi'; // 'semi' | 'final'
  const awayKey = stage === 'final' ? 'final' : 'semi';
  const formationKey = opts.formation ?? '3-2-1';
  const state = {
    rng,
    stage,
    stageLabel: stage === 'final' ? 'FINAL' : 'SEMIFINAL',
    duration,
    overtime: false,
    clock: 0,
    phase: 'kickoff', // kickoff | play | goal | restart | fulltime
    phaseTimer: 0.8,
    paused: false,
    score: { home: 0, away: 0 },
    scorers: [],
    players: [],
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 'home', receiver: null },
    stats: { goals: 0, shots: 0, shotsOnTarget: 0, passes: 0, tackles: 0, saves: 0, corners: 0, fouls: 0, possHome: 0, possAway: 0 },
    events: [],
    crowdExcite: 0.25,
    confetti: [],
    controlled: null, // the home outfielder the human drives
    formation: formationKey,
    winner: null, // 'home' | 'away' | null (set at fulltime)
    tiebreakNote: '',
    homeTeam: TEAMS.home,
    awayTeam: TEAMS[awayKey],
    crowd: [],
    shotCharge: 0,
  };
  // A fixed crowd for the stands, seeded so screenshots are reproducible.
  // Sparse enough that the sunset sky still shows between the spectators.
  for (let i = 0; i < 520; i++) {
    state.crowd.push({
      x: range(rng, 30, 1250),
      y: range(rng, 36, 104),
      c: pickColor(rng),
      ph: rng() * Math.PI * 2,
      s: range(rng, 2.2, 3.4),
    });
  }
  buildPlayers(state);
  resetKickoff(state, 'home');
  addEvent(state, `Kick-off! ${state.homeTeam.name} vs ${state.awayTeam.name} — ${state.stageLabel} Senja Cup.`);
  return state;
}

function pickColor(rng) {
  const palette = ['#f8fafc', '#fbbf24', '#38bdf8', '#f472b6', '#a3e635', '#f87171', '#c084fc', '#fde68a', '#67e8f9', '#fdba74'];
  return palette[Math.floor(rng() * palette.length)];
}

function formationSpots(state, team) {
  const f = FORMATIONS[state.formation];
  const spots = [];
  const attackingRight = team === 'home';
  const map = (fx, fy) => {
    const x = PITCH.x + (attackingRight ? fx : 1 - fx) * PITCH.w;
    const y = PITCH.y + fy * PITCH.h;
    return { x, y };
  };
  // Keeper hugs his own goal line.
  spots.push({ role: 'gk', ...map(attackingRight ? 0.035 : 0.965, 0.5) });
  for (const [fx, fy] of f.df) spots.push({ role: 'df', ...map(fx, fy) });
  for (const [fx, fy] of f.mf) spots.push({ role: 'mf', ...map(fx, fy) });
  for (const [fx, fy] of f.fw) spots.push({ role: 'fw', ...map(fx, fy) });
  return spots;
}

function buildPlayers(state) {
  state.players = [];
  for (const team of ['home', 'away']) {
    const def = team === 'home' ? state.homeTeam : state.awayTeam;
    const spots = formationSpots(state, team);
    def.players.forEach((p, i) => {
      const s = spots[i];
      state.players.push({
        team,
        role: p.role,
        slot: i,
        num: p.num,
        name: p.name,
        x: s.x,
        y: s.y,
        homeX: s.x,
        homeY: s.y,
        vx: 0,
        vy: 0,
        facing: team === 'home' ? 0 : Math.PI,
        stamina: 100,
        speed: p.role === 'gk' ? T.keeperSpeed : T.walkSpeed,
        kickCooldown: 0,
        pressTimer: 0,
        dive: null,
        diveTimer: 0,
        reaction: 0,
      });
    });
  }
  state.controlled = state.players.find((p) => p.team === 'home' && p.role === 'fw');
}

function resetKickoff(state, kickingTeam) {
  for (const p of state.players) {
    const spots = formationSpots(state, p.team);
    const s = spots[p.slot];
    p.x = s.x;
    p.y = s.y;
    p.homeX = s.x;
    p.homeY = s.y;
    p.vx = 0;
    p.vy = 0;
    p.dive = null;
    p.kickCooldown = 0;
    p.facing = p.team === 'home' ? 0 : Math.PI;
  }
  const kicker = state.players.find((p) => p.team === kickingTeam && p.role === 'fw')
    || state.players.find((p) => p.team === kickingTeam && p.role === 'mf');
  kicker.x = PITCH.x + PITCH.w / 2 - (kickingTeam === 'home' ? 14 : -14);
  kicker.y = PITCH.y + PITCH.h / 2;
  state.ball.x = PITCH.x + PITCH.w / 2;
  state.ball.y = PITCH.y + PITCH.h / 2;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = kicker;
  state.ball.receiver = null;
  state.ball.lastTouch = kickingTeam;
  state.controlled = state.players.find((p) => p.team === 'home' && p.role === 'fw');
}

export function addEvent(state, text) {
  state.events.push({ t: state.clock, text });
  if (state.events.length > 8) state.events.shift();
}

export function clockText(state) {
  // A short tournament match reads as a full 90-minute clock: the minute
  // is the elapsed share of the match scaled to 90.
  const min = Math.floor((state.clock / state.duration) * 90) + 1;
  return `${min}'`;
}

export function minuteText(state, clockSeconds) {
  return `${Math.floor((clockSeconds / state.duration) * 90) + 1}'`;
}

function goalMouthY(y) {
  return y >= GOAL.mouthTop && y <= GOAL.mouthBottom;
}

function ballInPlayArea(b) {
  return b.x >= PITCH.x && b.x <= PITCH.x + PITCH.w && b.y >= PITCH.y && b.y <= PITCH.y + PITCH.h;
}

// ---- actions ---------------------------------------------------------------

export function passBall(state, carrier, dirX, dirY) {
  const mates = state.players.filter((p) => p.team === carrier.team && p !== carrier && p.role !== 'gk');
  if (mates.length === 0) return false;
  const len = Math.hypot(dirX, dirY) || 1;
  const dx = dirX / len;
  const dy = dirY / len;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const mx = m.x - carrier.x;
    const my = m.y - carrier.y;
    const d = Math.hypot(mx, my) || 1;
    const align = (mx * dx + my * dy) / d; // 1 = straight ahead
    const forward = carrier.team === 'home' ? mx : -mx;
    const open = nearestOpponentDist(state, m.x, m.y, carrier.team);
    const score = align * 2.2 + forward / 500 + Math.min(open, 220) / 220 + (m.role === 'fw' ? 0.25 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return false;
  launchBall(state, carrier, best.x + best.vx * 0.18, best.y + best.vy * 0.18, T.passSpeed, 0);
  state.ball.receiver = best;
  state.ball.lastTouch = carrier.team;
  state.ball.owner = null;
  state.ball.shot = false;
  carrier.kickCooldown = 0.35;
  state.stats.passes += 0; // completed on trap
  return true;
}

export function shootBall(state, carrier, tx, ty, power) {
  const p = clamp(power, 0.15, 1);
  state.stats.shots++;
  if (carrier.team === 'home') state.stats.shotsHome = (state.stats.shotsHome ?? 0) + 1;
  else state.stats.shotsAway = (state.stats.shotsAway ?? 0) + 1;
  const targetY = clamp(ty, GOAL.mouthTop - 30, GOAL.mouthBottom + 30);
  const onFrame = targetY >= GOAL.mouthTop && targetY <= GOAL.mouthBottom;
  launchBall(state, carrier, tx, targetY, T.shotBaseSpeed + p * T.shotPowerSpeed, p * T.shotRise);
  state.ball.lastTouch = carrier.team;
  state.ball.owner = null;
  state.ball.receiver = null;
  state.ball.shot = true; // marks this loose ball as a shot, for keeper saves
  carrier.kickCooldown = 0.5;
  if (onFrame) {
    state.stats.shotsOnTarget++;
    if (carrier.team === 'home') state.stats.shotsOnTargetHome = (state.stats.shotsOnTargetHome ?? 0) + 1;
    else state.stats.shotsOnTargetAway = (state.stats.shotsOnTargetAway ?? 0) + 1;
  }
  return onFrame;
}

function launchBall(state, from, tx, ty, speed, vz) {
  const dx = tx - from.x;
  const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  state.ball.x = from.x + (dx / d) * 18;
  state.ball.y = from.y + (dy / d) * 18;
  state.ball.z = 2;
  state.ball.vx = (dx / d) * speed;
  state.ball.vy = (dy / d) * speed;
  state.ball.vz = vz;
}

function nearestOpponentDist(state, x, y, team) {
  let best = Infinity;
  for (const p of state.players) {
    if (p.team === team) continue;
    best = Math.min(best, dist(x, y, p.x, p.y));
  }
  return best;
}

function nearestPlayer(state, team, x, y, excludeRole) {
  let best = null;
  let bd = Infinity;
  for (const p of state.players) {
    if (p.team !== team) continue;
    if (excludeRole && p.role === excludeRole) continue;
    const d = dist(x, y, p.x, p.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

// ---- the tick --------------------------------------------------------------

export function updateMatch(state, dt, input = {}) {
  if (state.paused) return;
  state.crowdExcite = Math.max(0.18, state.crowdExcite - dt * 0.12);
  updateConfetti(state, dt);

  if (state.phase === 'kickoff' || state.phase === 'restart') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) state.phase = 'play';
    return;
  }
  if (state.phase === 'goal') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      const conceding = state.lastGoalTeam === 'home' ? 'away' : 'home';
      state.phase = 'kickoff';
      state.phaseTimer = 0.8;
      resetKickoff(state, conceding);
    }
    return;
  }
  if (state.phase !== 'play') return;

  state.clock += dt;
  const endAt = state.overtime ? state.duration + OVERTIME_SECONDS : state.duration;
  if (state.clock >= endAt) {
    if (!state.overtime && state.score.home === state.score.away) {
      state.overtime = true;
      addEvent(state, 'Imbang! Golden goal — gol berikutnya memenangkan laga.');
    } else {
      finishMatch(state);
      return;
    }
  }

  // Possession clock.
  if (state.ball.owner) {
    if (state.ball.owner.team === 'home') state.stats.possHome += dt;
    else state.stats.possAway += dt;
  }

  movePlayers(state, dt, input);
  updateBall(state, dt);
  checkOutOfBounds(state);
  autoSwitchControl(state);
}

function finishMatch(state) {
  state.phase = 'fulltime';
  state.phaseTimer = 0;
  if (state.score.home !== state.score.away) {
    state.winner = state.score.home > state.score.away ? 'home' : 'away';
  } else {
    // Draw after golden goal: more shots on target advances, then possession.
    const homeShots = state.stats.shotsOnTargetHome ?? 0;
    const awayShots = state.stats.shotsOnTargetAway ?? 0;
    if (homeShots !== awayShots) {
      state.winner = homeShots > awayShots ? 'home' : 'away';
      state.tiebreakNote = 'Imbang — lolos lewat tembakan tepat sasaran.';
    } else if (state.stats.possHome !== state.stats.possAway) {
      state.winner = state.stats.possHome > state.stats.possAway ? 'home' : 'away';
      state.tiebreakNote = 'Imbang — lolos lewat penguasaan bola.';
    } else {
      state.winner = state.rng() < 0.5 ? 'home' : 'away';
      state.tiebreakNote = 'Imbang — lolos lewat undian.';
    }
  }
  addEvent(state, state.winner === 'home'
    ? `Full-time! ${state.homeTeam.name} menang ${state.score.home}-${state.score.away}.`
    : `Full-time! ${state.awayTeam.name} menang ${state.score.away}-${state.score.home}.`);
}

// ---- players ---------------------------------------------------------------

function movePlayers(state, dt, input) {
  const ball = state.ball;
  const carrier = ball.owner;
  for (const p of state.players) {
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.pressTimer = Math.max(0, p.pressTimer - dt);
    if (p.dive) {
      p.diveTimer -= dt;
      // Steer toward the dive target and stop on arrival: a keeper who
      // flies past the intercept point can never smother the shot.
      const dx = p.dive.tx - p.x;
      const dy = p.dive.ty - p.y;
      const d = Math.hypot(dx, dy);
      const step = 640 * dt;
      if (d <= step || p.diveTimer <= 0) {
        p.x = p.dive.tx;
        p.y = p.dive.ty;
        p.dive = null;
      } else {
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
      continue;
    }
    let tx = p.homeX;
    let ty = p.homeY;
    let wantSprint = false;
    let speedMul = 1;

    if (p.role === 'gk') {
      keeperThink(state, p, dt);
      continue;
    }

    const isControlled = p === state.controlled;
    if (isControlled && inputActive(input)) {
      humanDrive(state, p, dt, input);
      continue;
    }

    if (carrier && carrier.team === p.team) {
      if (p === carrier) {
        carrierThink(state, p, dt);
        continue;
      }
      // Support run: push up-field, stay open.
      const dir = p.team === 'home' ? 1 : -1;
      tx = clamp(p.homeX + dir * 130, PITCH.x + 30, PITCH.x + PITCH.w - 30);
      ty = clamp(p.homeY + (ball.y - p.homeY) * 0.25, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    } else if (carrier) {
      // Defending: nearest presses, the rest drop to goal side.
      const presser = nearestPlayer(state, p.team, ball.x, ball.y, 'gk');
      if (p === presser) {
        tx = ball.x;
        ty = ball.y;
        wantSprint = dist(p.x, p.y, ball.x, ball.y) > 120;
        speedMul = 1.08; // a presser without the ball is quicker than a dribbler
      } else {
        const dir = p.team === 'home' ? -1 : 1;
        tx = clamp(p.homeX + dir * 60, PITCH.x + 30, PITCH.x + PITCH.w - 30);
        ty = clamp(ball.y * 0.5 + p.homeY * 0.5, PITCH.y + 30, PITCH.y + PITCH.h - 30);
      }
    } else {
      // Loose ball: nearest chases it.
      const chaser = nearestPlayer(state, p.team, ball.x, ball.y, 'gk');
      if (p === chaser) {
        tx = ball.x;
        ty = ball.y;
        wantSprint = true;
      }
    }
    stepPlayer(state, p, tx, ty, dt, wantSprint, speedMul);
    tryTackle(state, p, dt);
  }
}

function inputActive(input) {
  if (!input) return false;
  return ((input.mx || 0) !== 0 || (input.my || 0) !== 0 || !!input.sprint || !!input.pass || !!input.shootHeld);
}

function humanDrive(state, p, dt, input) {
  const sprinting = !!input.sprint && p.stamina > 1;
  const speed = (sprinting ? T.sprintSpeed : T.walkSpeed) * staminaFactor(p);
  const len = Math.hypot(input.mx || 0, input.my || 0);
  if (len > 0.01) {
    p.vx += ((input.mx / len) * speed - p.vx) * Math.min(1, dt * 10);
    p.vy += ((input.my / len) * speed - p.vy) * Math.min(1, dt * 10);
    p.facing = Math.atan2(input.my, input.mx);
  } else {
    p.vx *= Math.max(0, 1 - dt * 8);
    p.vy *= Math.max(0, 1 - dt * 8);
  }
  p.x = clamp(p.x + p.vx * dt, PITCH.x + 10, PITCH.x + PITCH.w - 10);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + 10, PITCH.y + PITCH.h - 10);
  drainStamina(p, sprinting, len > 0.01, dt);

  const ball = state.ball;
  if (ball.owner === p) {
    if (input.pass) {
      const dirX = len > 0.01 ? input.mx : Math.cos(p.facing);
      const dirY = len > 0.01 ? input.my : Math.sin(p.facing);
      if (passBall(state, p, dirX, dirY)) state.audio?.pass?.();
    }
    if (input.shootRelease) {
      const tgt = input.shootTarget || { x: p.x + Math.cos(p.facing) * 500, y: p.y + Math.sin(p.facing) * 200 };
      const goalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
      shootBall(state, p, tgt.x ?? goalX, tgt.y ?? PITCH.y + PITCH.h / 2, input.shootPower ?? 0.5);
      state.audio?.kick?.(input.shootPower ?? 0.5);
    }
  }
}

function carrierThink(state, p, dt) {
  // AI with the ball: dribble up-field, pass if pressed, shoot in range.
  const goalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  const dGoal = dist(p.x, p.y, goalX, goalY);
  const nearestOpp = nearestOpponentDist(state, p.x, p.y, p.team);
  const dirToGoal = Math.atan2(goalY - p.y, goalX - p.x);
  if (dGoal < 280 && p.kickCooldown <= 0) {
    // Shoot at the far corner, with a little aim error: some shots miss.
    const farY = goalY + (p.y < goalY ? 52 : -52) + (state.rng() - 0.5) * 60;
    shootBall(state, p, goalX, farY, 0.55 + state.rng() * 0.3);
    return;
  }
  if (nearestOpp < 46 && p.kickCooldown <= 0 && state.rng() < 0.45) {
    const dirX = Math.cos(dirToGoal);
    const dirY = Math.sin(dirToGoal);
    passBall(state, p, dirX, dirY);
    return;
  }
  const tx = p.x + Math.cos(dirToGoal) * 90;
  const ty = clamp(p.y + Math.sin(dirToGoal) * 60, PITCH.y + 30, PITCH.y + PITCH.h - 30);
  // Dribbling is slower than sprinting without the ball: a presser can
  // close down a carrier who just runs at the goal.
  stepPlayer(state, p, tx, ty, dt, dGoal > 420, 0.88);
}

function keeperThink(state, p, dt) {
  const ball = state.ball;
  // Distribution: a keeper holding the ball plays it out after a beat.
  if (ball.owner === p) {
    p.holdTimer = (p.holdTimer ?? 0) + dt;
    if (p.holdTimer > 1.2) {
      p.holdTimer = 0;
      const outDir = p.team === 'home' ? 1 : -1;
      passBall(state, p, outDir, (state.rng() - 0.5) * 0.8);
      return;
    }
    return;
  }
  p.holdTimer = 0;
  const myGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const goalY = PITCH.y + PITCH.h / 2;
  // Position on the line between ball and goal centre, a step off the line.
  const t = 0.12;
  const px = myGoalX + (p.team === 'home' ? 26 : -26);
  const py = clamp(goalY + (ball.y - goalY) * 0.45, GOAL.mouthTop - 10, GOAL.mouthBottom + 10);
  if (!ball.owner || ball.owner.team !== p.team) {
    // Dive at a fast incoming shot.
    const ballToGoal = p.team === 'home' ? ball.vx < -260 : ball.vx > 260;
    const nearGoal = p.team === 'home' ? ball.x < myGoalX + 300 : ball.x > myGoalX - 300;
    if (ballToGoal && nearGoal && ball.z < GOAL.barZ + 20 && p.reaction <= 0 && !p.dive) {
      p.reaction = T.keeperReaction;
    }
    if (p.reaction > 0) {
      p.reaction -= dt;
      if (p.reaction <= 0) {
        // Commit to the dive: aim at where the ball will cross the line.
        const timeToLine = Math.abs((myGoalX - ball.x) / (ball.vx || 1));
        const iy = clamp(ball.y + ball.vy * timeToLine, GOAL.mouthTop - 30, GOAL.mouthBottom + 30);
        p.dive = { tx: px, ty: iy };
        p.diveTimer = 0.55;
      }
    }
  }
  if (!p.dive) {
    const dx = px - p.x;
    const dy = py - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      const sp = Math.min(T.keeperSpeed, d * 6);
      p.x += (dx / d) * sp * dt;
      p.y += (dy / d) * sp * dt;
    }
  }
  // Keeper collects a slow ball nearby.
  if (!ball.owner && ball.z < 26 && dist(p.x, p.y, ball.x, ball.y) < 24 && Math.abs(ball.vx) + Math.abs(ball.vy) < 420) {
    ball.owner = p;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
  }
}

function stepPlayer(state, p, tx, ty, dt, sprint, speedMul = 1) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const sprinting = sprint && p.stamina > 1 && d > 12;
  const speed = (sprinting ? T.sprintSpeed : T.walkSpeed) * staminaFactor(p) * speedMul;
  if (d > 4) {
    const sp = Math.min(speed, d * 5);
    p.vx = (dx / d) * sp;
    p.vy = (dy / d) * sp;
    p.facing = Math.atan2(dy, dx);
  } else {
    p.vx *= Math.max(0, 1 - dt * 8);
    p.vy *= Math.max(0, 1 - dt * 8);
  }
  p.x = clamp(p.x + p.vx * dt, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  drainStamina(p, sprinting, d > 4, dt);
}

function staminaFactor(p) {
  return p.stamina < 25 ? T.lowStaminaSpeed : 0.8 + 0.2 * (p.stamina / 100);
}

function drainStamina(p, sprinting, moving, dt) {
  if (sprinting) p.stamina = Math.max(0, p.stamina - T.staminaDrain * dt);
  else if (moving) p.stamina = Math.min(100, p.stamina + T.staminaRegen * dt);
  else p.stamina = Math.min(100, p.stamina + T.staminaRegenIdle * dt);
}

function tryTackle(state, p, dt) {
  const ball = state.ball;
  const carrier = ball.owner;
  if (!carrier || carrier.team === p.team || p.pressTimer > 0) return;
  if (dist(p.x, p.y, carrier.x, carrier.y) > T.tackleRange) return;
  p.pressTimer = T.tackleCooldown;
  // Tackle from behind (carrier moving away from tackler) is weaker and can foul.
  const toCarrier = Math.atan2(carrier.y - p.y, carrier.x - p.x);
  const behind = Math.abs(((toCarrier - carrier.facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.9;
  const winP = behind ? T.tackleWinBehind : T.tackleWin;
  if (state.rng() < winP) {
    state.stats.tackles++;
    if (p.team === 'home') state.stats.tacklesHome = (state.stats.tacklesHome ?? 0) + 1;
    else state.stats.tacklesAway = (state.stats.tacklesAway ?? 0) + 1;
    ball.owner = null;
    ball.receiver = null;
    ball.lastTouch = p.team;
    // Loose ball pops out gently toward the tackler's own attacking side,
    // so it stays in play more often than a wild clearance.
    const a = Math.atan2(ball.y - carrier.y, ball.x - carrier.x) * 0.4
      + (p.team === 'home' ? 0 : Math.PI) * 0.6 + (state.rng() - 0.5) * 0.9;
    ball.vx = Math.cos(a) * 190;
    ball.vy = Math.sin(a) * 190;
    ball.vz = 40;
    if (state.rng() < 0.35) addEvent(state, `${p.name} merebut bola!`);
  } else if (behind && state.rng() < T.foulChanceBehind) {
    state.stats.fouls++;
    addEvent(state, `Pelanggaran! ${p.name} menjatuhkan ${carrier.name} — tendangan bebas.`);
    awardFreeKick(state, carrier.team, carrier.x, carrier.y);
  }
}

// ---- ball ------------------------------------------------------------------

function updateBall(state, dt) {
  const b = state.ball;
  if (b.owner) {
    const o = b.owner;
    b.x = o.x + Math.cos(o.facing) * 17;
    b.y = o.y + Math.sin(o.facing) * 17;
    b.z = 0;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  if (b.z > 0 || b.vz > 0) {
    b.vz -= T.gravityZ * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = Math.abs(b.vz) > 90 ? -b.vz * 0.45 : 0;
      state.audio?.bounce?.();
    }
  }
  const speed = Math.hypot(b.vx, b.vy);
  const fr = b.z > 0 ? T.ballAirDrag : T.ballFriction;
  if (speed > 1) {
    const ns = Math.max(0, speed - speed * fr * dt);
    b.vx = (b.vx / speed) * ns;
    b.vy = (b.vy / speed) * ns;
  } else {
    b.vx = 0;
    b.vy = 0;
  }

  // Trap: receiver or any nearby player collects a slow ball.
  const candidates = state.players.filter((p) => p.role !== 'gk');
  for (const p of candidates) {
    if (b.z > 30) continue;
    if (dist(p.x, p.y, b.x, b.y) < 20 && speed < 460) {
      const isReceiver = b.receiver === p;
      if (isReceiver || speed < 300 || state.rng() < 0.5) {
        if (b.receiver === p) {
          state.stats.passes++;
          if (p.team === 'home') state.stats.passesHome = (state.stats.passesHome ?? 0) + 1;
          else state.stats.passesAway = (state.stats.passesAway ?? 0) + 1;
        }
        b.shot = false;
        // A fresh receiver needs a beat before deciding pass or shoot,
        // or the ball ping-pongs instantly between teammates.
        p.kickCooldown = Math.max(p.kickCooldown, 0.45);
        b.owner = p;
        b.receiver = null;
        b.lastTouch = p.team;
        b.vx = 0;
        b.vy = 0;
        b.vz = 0;
        b.z = 0;
        return;
      }
    }
  }
  // Keeper save: a keeper in the ball's path smothers a shot on frame,
  // diving or standing — the dive just gets him into the path. Only shots
  // actually heading inside the goal mouth count as saves.
  for (const p of state.players) {
    if (p.role !== 'gk') continue;
    const headingToGoal = p.team === 'home' ? b.vx < -200 : b.vx > 200;
    const onFrame = b.y >= GOAL.mouthTop - 12 && b.y <= GOAL.mouthBottom + 12;
    if (headingToGoal && onFrame && (p.dive || b.shot) && b.z < GOAL.barZ + 10 && dist(p.x, p.y, b.x, b.y) < T.keeperReach) {
      state.stats.saves++;
      if (p.team === 'home') state.stats.savesHome = (state.stats.savesHome ?? 0) + 1;
      else state.stats.savesAway = (state.stats.savesAway ?? 0) + 1;
      addEvent(state, `Penyelamatan gemilang ${p.name}!`);
      state.audio?.kick?.(0.4);
      b.vx = (p.team === 'home' ? 1 : -1) * (240 + state.rng() * 120);
      b.vy = (state.rng() - 0.5) * 320;
      b.vz = 150 + state.rng() * 120;
      b.lastTouch = p.team;
      b.shot = false;
      p.dive = null;
      return;
    }
  }
  // Post bounce.
  for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const gy of [GOAL.mouthTop, GOAL.mouthBottom]) {
      if (dist(b.x, b.y, gx, gy) < 12 && b.z < GOAL.barZ) {
        b.vx = -b.vx * 0.55;
        b.vy = -b.vy * 0.55 + (state.rng() - 0.5) * 80;
        state.audio?.bounce?.();
      }
    }
  }
}

function checkOutOfBounds(state) {
  const b = state.ball;
  if (b.owner) return;
  if (ballInPlayArea(b)) return;
  const goalLineLeft = b.x < PITCH.x;
  const goalLineRight = b.x > PITCH.x + PITCH.w;
  const sideOut = b.y < PITCH.y || b.y > PITCH.y + PITCH.h;

  if ((goalLineLeft || goalLineRight) && goalMouthY(b.y) && b.z < GOAL.barZ) {
    // GOAL — unless a diving keeper already smothered it (handled in updateBall).
    awardGoal(state, goalLineLeft ? 'away' : 'home');
    return;
  }
  if (goalLineLeft || goalLineRight) {
    // Over the goal line but not a goal: corner or goal kick.
    const attackingRight = b.lastTouch === 'home';
    const wentRight = goalLineRight;
    const isCorner = (wentRight && attackingRight) || (!wentRight && !attackingRight);
    if (isCorner) {
      state.stats.corners++;
      if (b.lastTouch === 'home') state.stats.cornersHome = (state.stats.cornersHome ?? 0) + 1;
      else state.stats.cornersAway = (state.stats.cornersAway ?? 0) + 1;
      const cx = wentRight ? PITCH.x + PITCH.w - 6 : PITCH.x + 6;
      const cy = b.y < PITCH.y + PITCH.h / 2 ? PITCH.y + 8 : PITCH.y + PITCH.h - 8;
      addEvent(state, `Tendangan sudut untuk ${b.lastTouch === 'home' ? state.homeTeam.name : state.awayTeam.name}!`);
      setupRestart(state, b.lastTouch, cx, cy, 'corner');
    } else {
      const gkTeam = wentRight ? 'home' : 'away';
      const gx = wentRight ? PITCH.x + 70 : PITCH.x + PITCH.w - 70;
      addEvent(state, `Tendangan gawang untuk ${gkTeam === 'home' ? state.homeTeam.name : state.awayTeam.name}.`);
      setupRestart(state, gkTeam, gx, PITCH.y + PITCH.h / 2, 'goalkick');
    }
    return;
  }
  if (sideOut) {
    const throwTeam = b.lastTouch === 'home' ? 'away' : 'home';
    const tx = clamp(b.x, PITCH.x + 20, PITCH.x + PITCH.w - 20);
    const ty = b.y < PITCH.y ? PITCH.y + 6 : PITCH.y + PITCH.h - 6;
    setupRestart(state, throwTeam, tx, ty, 'throwin');
  }
}

function awardGoal(state, scoringTeam) {
  const b = state.ball;
  const scorer = b.lastTouch === scoringTeam
    ? nearestPlayer(state, scoringTeam, b.x, b.y)
    : null;
  state.score[scoringTeam === 'home' ? 'home' : 'away']++;
  state.stats.goals++;
  state.lastGoalTeam = scoringTeam;
  const teamName = scoringTeam === 'home' ? state.homeTeam.name : state.awayTeam.name;
  const scorerName = scorer ? scorer.name : '—';
  state.scorers.push({ team: scoringTeam, name: scorerName, clock: state.clock });
  addEvent(state, `GOL! ${scorerName} (${teamName}) — ${state.score.home}-${state.score.away}!`);
  state.crowdExcite = 1;
  state.audio?.goalHorn?.();
  spawnConfetti(state);
  if (state.overtime) {
    // Golden goal ends it now.
    state.phase = 'fulltime';
    state.phaseTimer = 0;
    finishMatch(state);
    return;
  }
  state.phase = 'goal';
  state.phaseTimer = 2.8;
  b.owner = null;
  b.vx = 0;
  b.vy = 0;
  b.vz = 0;
}

function setupRestart(state, team, x, y, kind) {
  state.lastRestartLabel = { corner: 'TENDANGAN SUDUT', goalkick: 'TENDANGAN GAWANG', throwin: 'LEMPARAN KE DALAM', freekick: 'TENDANGAN BEBAS' }[kind] || 'LANJUTKAN';
  const taker = nearestPlayer(state, team, x, y, kind === 'goalkick' ? null : 'gk')
    || nearestPlayer(state, team, x, y);
  // Opponents must stand off.
  for (const p of state.players) {
    if (p.team === team) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < 100) {
      const a = Math.atan2(p.y - y, p.x - x);
      p.x = clamp(x + Math.cos(a) * 100, PITCH.x + 10, PITCH.x + PITCH.w - 10);
      p.y = clamp(y + Math.sin(a) * 100, PITCH.y + 10, PITCH.y + PITCH.h - 10);
    }
  }
  state.ball.x = x;
  state.ball.y = y;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = taker;
  state.ball.receiver = null;
  state.ball.lastTouch = team;
  if (kind === 'goalkick') {
    const gk = state.players.find((p) => p.team === team && p.role === 'gk');
    if (gk) {
      state.ball.owner = gk;
      gk.x = x;
      gk.y = y;
    }
  }
  state.phase = 'restart';
  state.phaseTimer = 0.8;
}

function awardFreeKick(state, team, x, y) {
  addEvent(state, `Tendangan bebas untuk ${team === 'home' ? state.homeTeam.name : state.awayTeam.name}.`);
  setupRestart(state, team, clamp(x, PITCH.x + 60, PITCH.x + PITCH.w - 60), clamp(y, PITCH.y + 60, PITCH.y + PITCH.h - 60), 'freekick');
}

function spawnConfetti(state) {
  const colors = ['#ff8c1a', '#ffd21f', '#f472b6', '#38bdf8', '#a3e635', '#ffffff'];
  for (let i = 0; i < 160; i++) {
    state.confetti.push({
      x: 200 + state.rng() * 880,
      y: -20 - state.rng() * 120,
      vx: (state.rng() - 0.5) * 60,
      vy: 60 + state.rng() * 140,
      c: colors[Math.floor(state.rng() * colors.length)],
      s: 4 + state.rng() * 5,
      rot: state.rng() * Math.PI,
      vr: (state.rng() - 0.5) * 6,
    });
  }
}

function updateConfetti(state, dt) {
  for (const c of state.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
  }
  state.confetti = state.confetti.filter((c) => c.y < 820);
}

function autoSwitchControl(state) {
  const b = state.ball;
  if (!b.owner) return;
  if (b.owner.team === 'home' && b.owner.role !== 'gk') {
    if (state.controlled !== b.owner) state.controlled = b.owner;
  }
}
