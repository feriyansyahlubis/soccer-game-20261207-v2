// main.js — bootstrap and screen flow for Senja Cup: title, formation pick,
// the match itself, full-time, and the champion screen. Wires input, audio,
// the match simulation and the renderer together, and exposes window.__senja
// so headless play-tests can drive and inspect the game.
import { FORMATIONS, VIEW_H, VIEW_W } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createMatch, passBall, shootBall, updateMatch } from './match.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const input = createInput(canvas);

const SHOT = params.get('shot');
const SEED = Number(params.get('seed') ?? 1);
const SECONDS = Number(params.get('seconds') ?? 120);
const MUTED = params.get('mute') === '1';
if (MUTED) audio.setMuted(true);

let screen = 'title'; // title | formation | match | fulltime | champion
let match = null;
let round = 'semi';
let formation = '3-2-1';
let formationHover = -1;
let fulltimeNext = '';
let shake = 0;
let prevPhase = '';

function newMatch(stage, formationKey) {
  const m = createMatch({ seed: (Math.random() * 1e9) | 0, stage, formation: formationKey, duration: SECONDS });
  m.audio = audio;
  return m;
}

function startMatch() {
  match = newMatch(round, formation);
  screen = 'match';
  audio.startCrowd();
}

function toFulltime() {
  screen = 'fulltime';
  const won = match.winner === 'home';
  if (round === 'semi' && won) fulltimeNext = 'ENTER — lanjut ke FINAL vs GARUDA SENJA';
  else if (round === 'semi') fulltimeNext = 'ENTER — coba lagi dari semifinal';
  else if (won) fulltimeNext = 'ENTER — rayakan gelar juara';
  else fulltimeNext = 'ENTER — kembali ke menu utama';
  if (won) audio.cheer();
  else audio.whistle(2);
}

// ---- staged screenshot mode: one frozen frame, fully deterministic --------
if (SHOT) {
  const staged = stageShot(SHOT, SEED);
  if (staged) {
    staged.audio = audio;
    match = staged;
    screen = SHOT === 'fulltime' ? 'fulltime' : 'match';
    fulltimeNext = 'ENTER — lanjut ke FINAL vs GARUDA SENJA';
    exposeSenja();
    drawGame(ctx, match, uiFor(1200));
  }
} else {
  match = newMatch('semi', formation);
  exposeSenja();
  requestAnimationFrame(loop);
}

// The harness reads window.__senja.state: expose the CURRENT match object,
// not a stale one from boot — startMatch() replaces it after every pick.
function exposeSenja() {
  window.__senja = {
    get state() { return match; },
    set state(m) { match = m; },
    screen: () => screen,
  };
}

function uiFor(timeMs) {
  return {
    timeMs,
    screen,
    mouse: input.mouse,
    formations: FORMATIONS,
    formationHover,
    charge: screen === 'match' && match ? input.shotCharge() : 0,
    fulltimeNext,
    shake,
  };
}

// ---- keyboard shortcuts -----------------------------------------------------
window.addEventListener('keydown', (e) => {
  if (SHOT) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  audio.unlock();
  if (k === 'm') {
    audio.setMuted(!audio.isMuted());
    return;
  }
  if (screen === 'title' && k === 'Enter') {
    audio.click();
    screen = 'formation';
  } else if (screen === 'formation' && ['1', '2', '3'].includes(k)) {
    formation = Object.keys(FORMATIONS)[Number(k) - 1];
    audio.click();
    startMatch();
  } else if (screen === 'match' && k === 'p') {
    match.paused = !match.paused;
  } else if (screen === 'match' && k === 'r') {
    match = newMatch(round, formation);
    window.__senja.state = match;
  } else if (screen === 'fulltime' && k === 'Enter') {
    audio.click();
    if (round === 'semi' && match.winner === 'home') {
      round = 'final';
      screen = 'formation';
    } else if (round === 'final' && match.winner === 'home') {
      screen = 'champion';
    } else {
      round = 'semi';
      screen = 'title';
      match = newMatch('semi', formation);
      window.__senja.state = match;
    }
  } else if (screen === 'champion' && k === 'Enter') {
    round = 'semi';
    screen = 'title';
    match = newMatch('semi', formation);
    window.__senja.state = match;
  }
});

// ---- mouse: formation cards, click-to-pass / right-click-to-shoot ----------
canvas.addEventListener('mousedown', () => {
  if (SHOT) return;
  audio.unlock();
  if (screen === 'formation' && formationHover >= 0) {
    formation = Object.keys(FORMATIONS)[formationHover];
    audio.click();
    startMatch();
  }
});

function updateFormationHover() {
  formationHover = -1;
  if (screen !== 'formation') return;
  const { x, y } = input.mouse;
  for (let i = 0; i < 3; i++) {
    const cx = 290 + i * 350;
    if (x >= cx - 140 && x <= cx + 140 && y >= 250 && y <= 510) formationHover = i;
  }
}

// ---- main loop ---------------------------------------------------------------
let last = performance.now();
function loop(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  updateFormationHover();
  if (screen === 'match' && match) {
    const frame = input.frame();
    // Mouse: left click passes toward the point, right click shoots at it.
    const carrier = match.ball.owner;
    if (match.phase === 'play' && carrier === match.controlled) {
      // A left click while a shot is charging only aims the shot; it must
      // not pass the ball away first.
      if (frame.click && !frame.shootHeld) {
        if (passBall(match, carrier, frame.click.x - carrier.x, frame.click.y - carrier.y)) audio.pass();
      }
      if (frame.rightClick) {
        shootBall(match, carrier, frame.rightClick.x, frame.rightClick.y, 0.6);
        audio.kick(0.6);
      }
    }
    updateMatch(match, dt, frame);
    audio.setCrowdExcite(match.crowdExcite);
    // A goal lands with a jolt: shake the camera, then let it settle.
    if (match.phase === 'goal' && prevPhase !== 'goal') shake = 8;
    prevPhase = match.phase;
    shake = Math.max(0, shake - dt * 22);
    if (match.phase === 'fulltime') toFulltime();
  } else if (screen === 'champion' || screen === 'fulltime' || screen === 'title') {
    // Keep the backdrop alive: confetti drifts on the champion screen.
    if (match && screen === 'champion') {
      for (const c of match.confetti) {
        c.y += c.vy * dt;
        c.rot += c.vr * dt;
      }
      match.confetti = match.confetti.filter((c) => c.y < 820);
    }
  }
  drawGame(ctx, match, uiFor(now));
  requestAnimationFrame(loop);
}
