// shots.js — deterministic staged scenes for screenshots (?shot=...).
// Each scene builds a fresh match from a fixed seed, then poses the players
// and the ball by hand so every screenshot shows the game at its best.
// The scene never advances: the frame is frozen and reproducible.
import { GOAL, PITCH } from './config.js';
import { addEvent, createMatch } from './match.js';

function pose(state, poses) {
  // poses: { home: [[x,y],...], away: [[x,y],...] } in slot order.
  for (const team of ['home', 'away']) {
    const list = state.players.filter((p) => p.team === team).sort((a, b) => a.slot - b.slot);
    poses[team].forEach(([x, y], i) => {
      if (!list[i]) return;
      list[i].x = x;
      list[i].y = y;
      list[i].homeX = x;
      list[i].homeY = y;
      list[i].vx = 0;
      list[i].vy = 0;
      list[i].facing = team === 'home' ? 0 : Math.PI;
    });
  }
}

function midfieldPose() {
  return {
    home: [
      [88, 443], [300, 250], [290, 443], [300, 630],
      [520, 300], [540, 480], [700, 443],
    ],
    away: [
      [1192, 443], [980, 250], [990, 443], [980, 630],
      [790, 300], [760, 500], [620, 380],
    ],
  };
}

export function stageShot(shot, seed = 1) {
  if (shot === 'cover') {
    const s = createMatch({ seed, stage: 'semi', formation: '3-2-1' });
    s.phase = 'play';
    s.clock = 47.3;
    s.score = { home: 1, away: 0 };
    s.scorers = [{ team: 'home', name: 'Yoga', clock: 23 }];
    s.stats.shots = 6; s.stats.shotsHome = 4; s.stats.shotsAway = 2;
    s.stats.shotsOnTargetHome = 2; s.stats.shotsOnTargetAway = 1;
    s.stats.passes = 18; s.stats.passesHome = 11; s.stats.passesAway = 7;
    s.stats.tackles = 5; s.stats.tacklesHome = 3; s.stats.tacklesAway = 2;
    s.stats.saves = 1; s.stats.savesHome = 0; s.stats.savesAway = 1;
    s.stats.corners = 2; s.stats.cornersHome = 2; s.stats.cornersAway = 0;
    s.stats.possHome = 28; s.stats.possAway = 19;
    pose(s, midfieldPose());
    // A pass travelling across midfield: ball loose, receiver waiting.
    const passer = s.players.find((p) => p.team === 'home' && p.slot === 5);
    const receiver = s.players.find((p) => p.team === 'home' && p.slot === 6);
    s.ball.owner = null;
    s.ball.receiver = receiver;
    s.ball.x = 610;
    s.ball.y = 460;
    s.ball.z = 6;
    s.ball.vx = 320;
    s.ball.vy = -40;
    s.ball.lastTouch = 'home';
    passer.facing = 0.3;
    s.controlled = receiver;
    addEvent(s, 'Umpan terobosan Yoga ke Arka — Senja FC menekan!');
    return s;
  }
  if (shot === 'action') {
    const s = createMatch({ seed, stage: 'semi', formation: '2-3-1' });
    s.phase = 'play';
    s.clock = 71.8;
    s.score = { home: 1, away: 0 };
    s.scorers = [{ team: 'home', name: 'Yoga', clock: 23 }];
    s.stats.shots = 9; s.stats.shotsHome = 6; s.stats.shotsAway = 3;
    s.stats.shotsOnTargetHome = 3; s.stats.shotsOnTargetAway = 1;
    s.stats.passes = 24; s.stats.passesHome = 15; s.stats.passesAway = 9;
    s.stats.tackles = 8; s.stats.tacklesHome = 5; s.stats.tacklesAway = 3;
    s.stats.saves = 2; s.stats.savesHome = 1; s.stats.savesAway = 1;
    s.stats.corners = 3; s.stats.cornersHome = 2; s.stats.cornersAway = 1;
    s.stats.possHome = 44; s.stats.possAway = 28;
    pose(s, {
      home: [
        [88, 443], [330, 260], [320, 620], [560, 300], [580, 480], [900, 380], [1010, 430],
      ],
      away: [
        [1192, 470], [1000, 260], [1010, 620], [820, 320], [840, 520], [1080, 350], [950, 560],
      ],
    });
    // A rising shot at the far corner; the keeper is mid-dive.
    const striker = s.players.find((p) => p.team === 'home' && p.slot === 6);
    const gk = s.players.find((p) => p.team === 'away' && p.role === 'gk');
    s.ball.owner = null;
    s.ball.receiver = null;
    s.ball.x = 1130;
    s.ball.y = 400;
    s.ball.z = 34;
    s.ball.vx = 620;
    s.ball.vy = -30;
    s.ball.vz = 40;
    s.ball.lastTouch = 'home';
    striker.facing = 0;
    gk.x = 1178;
    gk.y = 420;
    gk.dive = { tx: 1214, ty: 392 };
    gk.diveTimer = 0.4;
    s.controlled = striker;
    addEvent(s, 'TEMBAKAN! Yoga melepas tendangan keras ke pojok jauh!');
    return s;
  }
  if (shot === 'goal') {
    const s = createMatch({ seed, stage: 'semi', formation: '3-2-1' });
    s.phase = 'goal';
    s.phaseTimer = 2.8;
    s.clock = 88.4;
    s.score = { home: 2, away: 0 };
    s.scorers = [
      { team: 'home', name: 'Yoga', clock: 23 },
      { team: 'home', name: 'Arka', clock: 88 },
    ];
    s.stats.shots = 11; s.stats.shotsHome = 8; s.stats.shotsAway = 3;
    s.stats.shotsOnTargetHome = 4; s.stats.shotsOnTargetAway = 1;
    s.stats.passes = 31; s.stats.passesHome = 19; s.stats.passesAway = 12;
    s.stats.tackles = 9; s.stats.tacklesHome = 6; s.stats.tacklesAway = 3;
    s.stats.saves = 2; s.stats.savesHome = 1; s.stats.savesAway = 1;
    s.stats.corners = 4; s.stats.cornersHome = 3; s.stats.cornersAway = 1;
    s.stats.possHome = 56; s.stats.possAway = 32;
    s.crowdExcite = 1;
    s.lastGoalTeam = 'home';
    pose(s, {
      home: [
        [88, 443], [420, 300], [430, 480], [420, 620],
        [980, 340], [1010, 430], [1040, 380],
      ],
      away: [
        [1192, 443], [1000, 260], [1010, 620], [860, 320], [880, 520], [1080, 350], [950, 560],
      ],
    });
    s.ball.owner = null;
    s.ball.x = 1200;
    s.ball.y = 390;
    s.ball.z = 0;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.ball.lastTouch = 'home';
    // Confetti already falling over the celebration.
    for (let i = 0; i < 120; i++) {
      s.confetti.push({
        x: 150 + s.rng() * 980,
        y: s.rng() * 420,
        vx: (s.rng() - 0.5) * 60,
        vy: 60 + s.rng() * 140,
        c: ['#ff8c1a', '#ffd21f', '#f472b6', '#38bdf8', '#a3e635', '#ffffff'][i % 6],
        s: 4 + s.rng() * 5,
        rot: s.rng() * Math.PI,
        vr: (s.rng() - 0.5) * 6,
      });
    }
    addEvent(s, 'GOOOL! Arka menggandakan keunggulan Senja FC — 2-0!');
    return s;
  }
  if (shot === 'fulltime') {
    const s = createMatch({ seed, stage: 'semi', formation: '3-2-1' });
    s.phase = 'fulltime';
    s.clock = 120;
    s.score = { home: 2, away: 1 };
    s.winner = 'home';
    s.scorers = [
      { team: 'home', name: 'Yoga', clock: 23 },
      { team: 'home', name: 'Arka', clock: 88 },
      { team: 'away', name: 'Budi', clock: 104 },
    ];
    s.stats.shots = 14; s.stats.shotsHome = 9; s.stats.shotsAway = 5;
    s.stats.shotsOnTargetHome = 5; s.stats.shotsOnTargetAway = 2;
    s.stats.passes = 41; s.stats.passesHome = 25; s.stats.passesAway = 16;
    s.stats.tackles = 12; s.stats.tacklesHome = 7; s.stats.tacklesAway = 5;
    s.stats.saves = 3; s.stats.savesHome = 1; s.stats.savesAway = 2;
    s.stats.corners = 5; s.stats.cornersHome = 3; s.stats.cornersAway = 2;
    s.stats.fouls = 2;
    s.stats.possHome = 71; s.stats.possAway = 49;
    pose(s, midfieldPose());
    s.ball.owner = null;
    s.ball.x = PITCH.x + PITCH.w / 2;
    s.ball.y = PITCH.y + PITCH.h / 2;
    s.ball.z = 0;
    addEvent(s, 'Full-time! Senja FC menang 2-1 dan melaju ke FINAL!');
    return s;
  }
  return null;
}
