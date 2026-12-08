// render.js — every pixel of Senja Cup: the dusk sky, floodlit stands, the
// marked pitch, the kits, the ball, the scoreboard and every menu screen.
// One clear job: draw a match state onto a canvas, nothing else.
import { CENTER, GOAL, PITCH, TOURNAMENT, VIEW_H, VIEW_W } from './config.js';
import { clockText, minuteText } from './match.js';

const SKY_TOP = '#2b1055';
const SKY_MID = '#7597de';
const SKY_LOW = '#ff9a3d';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawGame(ctx, state, ui) {
  const t = ui.timeMs / 1000;
  // Screen shake on goals: a small jolt that sells the celebration.
  const shake = ui.shake || 0;
  if (shake > 0.5) {
    ctx.save();
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawSky(ctx, t);
  drawStands(ctx, state, t);
  drawPitch(ctx, state, t);
  drawPlayers(ctx, state, t, ui);
  drawBall(ctx, state);
  drawConfetti(ctx, state);
  if (ui.screen === 'match') {
    drawScoreboard(ctx, state, ui);
    drawTicker(ctx, state);
    drawPhaseBanner(ctx, state, ui);
  } else if (ui.screen === 'title') {
    drawTitle(ctx, state, ui);
  } else if (ui.screen === 'formation') {
    drawFormation(ctx, state, ui);
  } else if (ui.screen === 'fulltime') {
    drawFulltime(ctx, state, ui);
  } else if (ui.screen === 'champion') {
    drawChampion(ctx, state, ui);
  }
  if (shake > 0.5) ctx.restore();
}

// ---- stadium ---------------------------------------------------------------

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 130);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.55, SKY_MID);
  g.addColorStop(1, SKY_LOW);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 118);
  // A low sun sinking behind the far stand.
  const sun = ctx.createRadialGradient(1010, 96, 4, 1010, 96, 60);
  sun.addColorStop(0, 'rgba(255,214,120,0.95)');
  sun.addColorStop(0.5, 'rgba(255,140,60,0.55)');
  sun.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(930, 20, 160, 100);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(1010, 96, 22, 0, Math.PI * 2);
  ctx.fill();
  // Floodlight pylons.
  for (const x of [120, 1160]) {
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 52);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + i * 16, 52, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    const glow = ctx.createRadialGradient(x, 56, 2, x, 56, 90);
    glow.addColorStop(0, 'rgba(255,255,220,0.35)');
    glow.addColorStop(1, 'rgba(255,255,220,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 90, 0, 180, 118);
  }
}

function drawStands(ctx, state, t) {
  // Stand base.
  ctx.fillStyle = '#312e81';
  ctx.fillRect(0, 30, VIEW_W, 88);
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(0, 30, VIEW_W, 6);
  // Roof shadow line.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 108, VIEW_W, 10);
  // Crowd dots; excitement makes them jump.
  const exc = state ? state.crowdExcite : 0.25;
  for (const c of state.crowd) {
    const jump = exc > 0.5 ? Math.abs(Math.sin(t * 9 + c.ph)) * 7 * exc : Math.sin(t * 1.4 + c.ph) * 0.8;
    ctx.fillStyle = c.c;
    ctx.beginPath();
    ctx.arc(c.x, c.y - jump, c.s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards between stands and pitch.
  const ads = [
    ['#ff8c1a', 'SENJA CUP'],
    ['#0ea5e9', 'DUSK DERBY'],
    ['#22c55e', 'SEPAK BOLA SENJA'],
    ['#f472b6', '7v7'],
  ];
  let ax = 40;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [bg, label] of ads) {
    ctx.fillStyle = bg;
    ctx.fillRect(ax, 106, 180, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillText(label, ax + 90, 112);
    ax += 190;
  }
}

// ---- pitch -----------------------------------------------------------------

function drawPitch(ctx, state, t) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9e4d' : '#358a44';
    ctx.fillRect(x + (i * w) / 12, y, w / 12 + 1, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty + goal boxes, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? x : x + w - 190, y + h / 2 - 190, 190, 380);
    ctx.strokeRect(side === 0 ? x : x + w - 84, y + h / 2 - 110, 84, 220);
    ctx.beginPath();
    ctx.arc(gx + dir * 132, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(gx + dir * 132, y + h / 2, 78, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawGoals(ctx);
}

function drawGoals(ctx) {
  const { x, y, w, h } = PITCH;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const out = side === 0 ? -GOAL.depth : GOAL.depth;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + out), GOAL.mouthTop, GOAL.depth, GOAL.mouthBottom - GOAL.mouthTop);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const ny = GOAL.mouthTop + ((GOAL.mouthBottom - GOAL.mouthTop) * i) / 6;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(gx + out, ny);
      ctx.stroke();
    }
    for (let i = 0; i <= 2; i++) {
      const nx = gx + (out * i) / 2;
      ctx.beginPath();
      ctx.moveTo(nx, GOAL.mouthTop);
      ctx.lineTo(nx, GOAL.mouthBottom);
      ctx.stroke();
    }
    // Posts + crossbar.
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, GOAL.mouthTop);
    ctx.lineTo(gx, GOAL.mouthBottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, GOAL.mouthTop);
    ctx.lineTo(gx + out, GOAL.mouthTop);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, GOAL.mouthBottom);
    ctx.lineTo(gx + out, GOAL.mouthBottom);
    ctx.stroke();
  }
}

// ---- players + ball ----------------------------------------------------------

function drawPlayers(ctx, state, t, ui) {
  // Goalkeepers first (behind), then outfield sorted by y for depth.
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, state, p, t, ui);
}

function drawPlayer(ctx, state, p, t, ui) {
  const team = p.team === 'home' ? state.homeTeam : state.awayTeam;
  const shirt = p.role === 'gk' ? team.gkShirt : team.shirt;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (ui.screen === 'match' && state.controlled === p && state.phase === 'play') {
    ctx.strokeStyle = '#ffd21f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Legs + body.
  const bob = state.ball.owner === p ? Math.sin(t * 14) * 1.5 : 0;
  ctx.fillStyle = team.shorts;
  ctx.fillRect(p.x - 7, p.y + 4 + bob, 6, 9);
  ctx.fillRect(p.x + 1, p.y + 4 - bob, 6, 9);
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 15, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Diving keeper stretches toward his dive target.
  if (p.dive) {
    ctx.strokeStyle = team.gkShirt;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + (p.dive.tx - p.x) * 0.35, p.y + (p.dive.ty - p.y) * 0.35);
    ctx.stroke();
  }
  // Stamina bar above the controlled player.
  if (ui.screen === 'match' && state.controlled === p) {
    const w = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, p.x - w / 2, p.y - 30, w, 5, 2);
    ctx.fill();
    ctx.fillStyle = p.stamina < 25 ? '#ef4444' : '#4ade80';
    rr(ctx, p.x - w / 2, p.y - 30, (w * p.stamina) / 100, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText(p.name.toUpperCase(), p.x, p.y - 36);
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  const scale = 1 + b.z / 260;
  // Shadow shrinks as the ball rises.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 8, 9 * (1 - Math.min(b.z, 120) / 300), 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Speed trail so the ball reads at pace.
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - (b.vx / sp) * 26, b.y - b.z - (b.vy / sp) * 26);
    ctx.lineTo(b.x, b.y - b.z);
    ctx.stroke();
  }
  const by = b.y - b.z;
  // Soft halo so the ball reads against any stripe, even at speed.
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(b.x, by, 11 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, by, 8 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Pentagon spots.
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(b.x, by, 2.7 * scale, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 5.2 * scale, by + Math.sin(a) * 5.2 * scale, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
}

// ---- HUD ---------------------------------------------------------------------

function drawScoreboard(ctx, state, ui) {
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(10,12,24,0.88)';
  rr(ctx, cx - 330, 6, 660, 46, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  rr(ctx, cx - 330, 6, 660, 46, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home (left).
  ctx.textAlign = 'right';
  ctx.fillStyle = state.homeTeam.shirt;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(state.homeTeam.name, cx - 78, 24);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(String(state.score.home), cx - 34, 25);
  ctx.fillText('–', cx, 25);
  ctx.fillText(String(state.score.away), cx + 34, 25);
  // Away (right).
  ctx.textAlign = 'left';
  ctx.fillStyle = state.awayTeam.shirt;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(state.awayTeam.name, cx + 78, 24);
  // Clock + stage under the score.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 15px monospace';
  ctx.fillText((state.overtime ? 'ET ' : '') + clockText(state), cx, 43);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.stageLabel + ' • SENJA CUP', cx - 322, 43);
  ctx.textAlign = 'right';
  const poss = state.stats.possHome + state.stats.possAway;
  const possPct = poss > 0 ? Math.round((state.stats.possHome / poss) * 100) : 50;
  ctx.fillText(`PENGUASAAN ${possPct}% – ${100 - possPct}%`, cx + 322, 43);
  // Shot-charge meter while the player holds a shot.
  if (ui.charge > 0) {
    const w = 200;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(ctx, cx - w / 2, 58, w, 10, 5);
    ctx.fill();
    ctx.fillStyle = ui.charge > 0.75 ? '#ef4444' : '#ffd21f';
    rr(ctx, cx - w / 2, 58, w * ui.charge, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TENAGA TEMBAKAN — lepas untuk menembak', cx, 76);
  }
}

function drawTicker(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,24,0.85)';
  ctx.fillRect(0, VIEW_H - 26, VIEW_W, 26);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOMENTAR', 12, VIEW_H - 13);
  const last = state.events[state.events.length - 1];
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '13px sans-serif';
  const text = last ? last.text : 'Selamat datang di Senja Cup!';
  ctx.fillText(text, 110, VIEW_H - 13);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px sans-serif';
  ctx.fillText('WASD gerak • SHIFT sprint • Z umpan • SPASI tembak • Klik umpan • P jeda • M suara', VIEW_W - 12, VIEW_H - 13);
}

function drawPhaseBanner(ctx, state, ui) {
  if (state.phase === 'goal') {
    const scorer = state.scorers[state.scorers.length - 1];
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 300, VIEW_W, 120);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GOOOL!', VIEW_W / 2, 352);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(
      scorer ? `${scorer.name}  •  ${state.score.home} – ${state.score.away}` : `${state.score.home} – ${state.score.away}`,
      VIEW_W / 2,
      392,
    );
  } else if (state.phase === 'kickoff' || state.phase === 'restart') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 20px sans-serif';
    const label = state.phase === 'kickoff' ? 'KICK-OFF' : state.lastRestartLabel || 'LANJUTKAN';
    ctx.fillText(label, VIEW_W / 2, 180);
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA', VIEW_W / 2, 380);
    ctx.font = '16px sans-serif';
    ctx.fillText('Tekan P untuk lanjut  •  R untuk ulang pertandingan', VIEW_W / 2, 420);
  }
}

// ---- screens -----------------------------------------------------------------

function dimPitch(ctx) {
  ctx.fillStyle = 'rgba(8,10,28,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, state, ui) {
  dimPitch(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('SENJA CUP', VIEW_W / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('DUSK DERBY  •  7 lawan 7  •  Stadion Senja', VIEW_W / 2, 300);
  // Bracket.
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  rr(ctx, VIEW_W / 2 - 300, 330, 600, 130, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, VIEW_W / 2 - 300, 330, 600, 130, 12);
  ctx.stroke();
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('SEMIFINAL', VIEW_W / 2 - 190, 360);
  ctx.fillText('FINAL', VIEW_W / 2 + 190, 360);
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = '#ff8c1a';
  ctx.fillText('SENJA FC', VIEW_W / 2 - 190, 392);
  ctx.fillStyle = '#fff';
  ctx.font = '16px sans-serif';
  ctx.fillText('vs', VIEW_W / 2 - 190, 418);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('PANTAI BIRU', VIEW_W / 2 - 190, 444);
  ctx.fillStyle = '#f87171';
  ctx.fillText('GARUDA SENJA', VIEW_W / 2 + 190, 392);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '15px sans-serif';
  ctx.fillText('menanti pemenang', VIEW_W / 2 + 190, 420);
  const blink = Math.sin(ui.timeMs / 350) > 0;
  if (blink) {
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Tekan ENTER — pilih formasi & mulai', VIEW_W / 2, 520);
  }
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD / panah gerak  •  SHIFT sprint  •  Z umpan  •  SPASI tembak  •  Klik mouse umpan ke titik', VIEW_W / 2, 580);
  ctx.fillText('Tendangan sudut, tendangan bebas, stamina, kiper diving save, dan selebrasi gol menantimu.', VIEW_W / 2, 606);
}

function drawFormation(ctx, state, ui) {
  dimPitch(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('PILIH FORMASI', VIEW_W / 2, 210);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '17px sans-serif';
  ctx.fillText(`${state.homeTeam.name} vs ${state.awayTeam.name} — ${state.stageLabel}`, VIEW_W / 2, 244);
  const keys = ['1', '2', '3'];
  const names = Object.keys(ui.formations);
  names.forEach((name, i) => {
    const x = 290 + i * 350;
    const y = 290;
    const sel = ui.formationHover === i;
    ctx.fillStyle = sel ? 'rgba(255,140,26,0.25)' : 'rgba(255,255,255,0.07)';
    rr(ctx, x - 140, y - 40, 280, 260, 14);
    ctx.fill();
    ctx.strokeStyle = sel ? '#ff8c1a' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    rr(ctx, x - 140, y - 40, 280, 260, 14);
    ctx.stroke();
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`[${keys[i]}]  ${name}`, x, y - 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.fillText(ui.formations[name].hint, x, y + 22);
    // Mini pitch dots.
    drawMiniFormation(ctx, x, y + 60, ui.formations[name]);
  });
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px sans-serif';
  ctx.fillText('Klik kartu atau tekan 1 / 2 / 3 — formasi bisa diganti tiap babak', VIEW_W / 2, 600);
}

function drawMiniFormation(ctx, cx, top, f) {
  if (!f) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 70, top, 140, 110);
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.lineTo(cx, top + 110);
  ctx.stroke();
  const spots = [...f.df, ...f.mf, ...f.fw];
  for (const [fx, fy] of spots) {
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.arc(cx - 70 + fx * 140, top + fy * 110, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd21f';
  ctx.beginPath();
  ctx.arc(cx - 70 + 0.05 * 140, top + 0.5 * 110, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawFulltime(ctx, state, ui) {
  dimPitch(ctx);
  const w = 760;
  const x0 = (VIEW_W - w) / 2;
  ctx.fillStyle = 'rgba(10,12,24,0.94)';
  rr(ctx, x0, 120, w, 560, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, x0, 120, w, 560, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('FULL-TIME', VIEW_W / 2, 168);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(
    `${state.homeTeam.name}  ${state.score.home} – ${state.score.away}  ${state.awayTeam.name}`,
    VIEW_W / 2,
    224,
  );
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '15px sans-serif';
  if (state.tiebreakNote) ctx.fillText(state.tiebreakNote, VIEW_W / 2, 252);
  // Scorers.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px sans-serif';
  let sy = 292;
  ctx.fillText('Pencetak gol:', x0 + 60, sy);
  sy += 26;
  if (state.scorers.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('— tanpa gol —', x0 + 60, sy);
  }
  for (const s of state.scorers) {
    ctx.fillStyle = s.team === 'home' ? '#ff8c1a' : '#38bdf8';
    ctx.fillText(`⚽ ${s.name}  (${minuteText(state, s.clock)})`, x0 + 60, sy);
    sy += 24;
  }
  // Stats table.
  const rows = [
    ['Tembakan', state.stats.shotsHome ?? 0, state.stats.shotsAway ?? 0],
    ['Tepat sasaran', state.stats.shotsOnTargetHome ?? 0, state.stats.shotsOnTargetAway ?? 0],
    ['Umpan berhasil', state.stats.passesHome ?? 0, state.stats.passesAway ?? 0],
    ['Tackle', state.stats.tacklesHome ?? 0, state.stats.tacklesAway ?? 0],
    ['Penyelamatan', state.stats.savesHome ?? 0, state.stats.savesAway ?? 0],
    ['Tendangan sudut', state.stats.cornersHome ?? 0, state.stats.cornersAway ?? 0],
    ['Penguasaan bola', possText(state, 'home'), possText(state, 'away')],
  ];
  let ry = 430;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffd21f';
  ctx.fillText('STATISTIK', x0 + 60, ry);
  ry += 8;
  ctx.font = '15px sans-serif';
  for (const [label, a, b] of rows) {
    ry += 26;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'left';
    ctx.fillText(label, x0 + 60, ry);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(String(a), VIEW_W / 2 - 60, ry);
    ctx.fillText(String(b), VIEW_W / 2 + 140, ry);
  }
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.homeTeam.short, VIEW_W / 2 - 60, 424);
  ctx.fillText(state.awayTeam.short, VIEW_W / 2 + 140, 424);
  const blink = Math.sin(ui.timeMs / 350) > 0;
  if (blink) {
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(ui.fulltimeNext, VIEW_W / 2, 648);
  }
}

function possText(state, team) {
  const total = state.stats.possHome + state.stats.possAway;
  if (total <= 0) return '50%';
  const pct = team === 'home' ? state.stats.possHome / total : state.stats.possAway / total;
  return `${Math.round(pct * 100)}%`;
}

function drawChampion(ctx, state, ui) {
  dimPitch(ctx);
  drawConfetti(ctx, state);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('JUARA!', VIEW_W / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${state.homeTeam.name} menjuarai SENJA CUP`, VIEW_W / 2, 350);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '18px sans-serif';
  ctx.fillText('Semifinal dan final dimenangkan di Stadion Senja — terima kasih, penonton!', VIEW_W / 2, 390);
  // Trophy cup.
  ctx.strokeStyle = '#ffd21f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 45, 440);
  ctx.lineTo(VIEW_W / 2 - 45, 500);
  ctx.quadraticCurveTo(VIEW_W / 2 - 45, 540, VIEW_W / 2, 540);
  ctx.quadraticCurveTo(VIEW_W / 2 + 45, 540, VIEW_W / 2 + 45, 500);
  ctx.lineTo(VIEW_W / 2 + 45, 440);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(VIEW_W / 2 - 55, 470, 18, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(VIEW_W / 2 + 55, 470, 18, Math.PI * 1.5, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 12, 540);
  ctx.lineTo(VIEW_W / 2 + 12, 540);
  ctx.lineTo(VIEW_W / 2 + 22, 570);
  ctx.lineTo(VIEW_W / 2 - 22, 570);
  ctx.closePath();
  ctx.stroke();
  const blink = Math.sin(ui.timeMs / 350) > 0;
  if (blink) {
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Tekan ENTER — main lagi dari semifinal', VIEW_W / 2, 640);
  }
}

export { CENTER, TOURNAMENT };
