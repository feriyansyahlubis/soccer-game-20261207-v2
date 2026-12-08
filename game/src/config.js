// config.js — every tuning number and name of Senja Cup: Dusk Derby 7v7.
// One clear job: constants only, no logic. All names are original.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// The pitch lives below the stands and above the commentary ticker.
export const PITCH = { x: 40, y: 118, w: 1200, h: 650 };
export const GOAL = { mouthTop: 368, mouthBottom: 518, depth: 26, barZ: 48 };
export const CENTER = { x: 640, y: 443 };

export const MATCH_SECONDS = 120; // a short tournament match: 2 minutes
export const OVERTIME_SECONDS = 30; // golden-goal extra time on a draw

export const TOURNAMENT = {
  name: 'SENJA CUP',
  subtitle: 'DUSK DERBY 7v7',
  semi: { home: 'SENJA FC', away: 'PANTAI BIRU' },
  final: { home: 'SENJA FC', away: 'GARUDA SENJA' },
};

export const TEAMS = {
  home: {
    name: 'SENJA FC',
    short: 'SEN',
    shirt: '#ff8c1a',
    shirtDark: '#d96a00',
    shorts: '#20242e',
    socks: '#ff8c1a',
    gkShirt: '#ffd21f',
    players: [
      { num: 1, name: 'Raka', role: 'gk' },
      { num: 2, name: 'Dimas', role: 'df' },
      { num: 3, name: 'Bima', role: 'df' },
      { num: 4, name: 'Fajar', role: 'df' },
      { num: 5, name: 'Gilang', role: 'mf' },
      { num: 6, name: 'Arka', role: 'mf' },
      { num: 9, name: 'Yoga', role: 'fw' },
    ],
  },
  semi: {
    name: 'PANTAI BIRU',
    short: 'PAN',
    shirt: '#0e7490',
    shirtDark: '#0a5568',
    shorts: '#0f2b36',
    socks: '#22d3ee',
    gkShirt: '#a855f7',
    players: [
      { num: 1, name: 'Bayu', role: 'gk' },
      { num: 2, name: 'Tito', role: 'df' },
      { num: 3, name: 'Reno', role: 'df' },
      { num: 4, name: 'Dika', role: 'df' },
      { num: 5, name: 'Seno', role: 'mf' },
      { num: 6, name: 'Agus', role: 'mf' },
      { num: 10, name: 'Budi', role: 'fw' },
    ],
  },
  final: {
    name: 'GARUDA SENJA',
    short: 'GAR',
    shirt: '#b91c1c',
    shirtDark: '#7f1d1d',
    shorts: '#1c0a0a',
    socks: '#fca5a5',
    gkShirt: '#16a34a',
    players: [
      { num: 1, name: 'Eko', role: 'gk' },
      { num: 2, name: 'Joko', role: 'df' },
      { num: 3, name: 'Rizky', role: 'df' },
      { num: 4, name: 'Andi', role: 'df' },
      { num: 5, name: 'Wira', role: 'mf' },
      { num: 6, name: 'Sakti', role: 'mf' },
      { num: 10, name: 'Putra', role: 'fw' },
    ],
  },
};

// Formation presets: outfield slots as fractions of the pitch, home attacks right.
// 7v7 means 1 keeper + 6 outfielders, so df + mf + fw always sums to 6.
export const FORMATIONS = {
  '3-2-1': {
    label: '3-2-1  Seimbang',
    hint: 'Tiga bek, dua gelandang, satu striker.',
    df: [[0.16, 0.22], [0.16, 0.5], [0.16, 0.78]],
    mf: [[0.42, 0.3], [0.42, 0.7]],
    fw: [[0.62, 0.5]],
  },
  '2-3-1': {
    label: '2-3-1  Menyerang',
    hint: 'Gelandang tiga orang, satu striker di depan.',
    df: [[0.15, 0.3], [0.15, 0.7]],
    mf: [[0.4, 0.18], [0.4, 0.5], [0.4, 0.82]],
    fw: [[0.62, 0.5]],
  },
  '2-2-2': {
    label: '2-2-2  Dua striker',
    hint: 'Dua striker di depan, serangan lewat sayap.',
    df: [[0.15, 0.3], [0.15, 0.7]],
    mf: [[0.4, 0.3], [0.4, 0.7]],
    fw: [[0.62, 0.3], [0.62, 0.7]],
  },
};

export const TUNING = {
  playerRadius: 13,
  ballRadius: 8,
  walkSpeed: 152,
  sprintSpeed: 218,
  keeperSpeed: 178,
  accel: 1400,
  ballFriction: 0.62, // per second, ground roll
  ballAirDrag: 0.25,
  gravityZ: 620,
  passSpeed: 540,
  shotBaseSpeed: 400,
  shotPowerSpeed: 560,
  shotRise: 300,
  tackleRange: 26,
  tackleCooldown: 1.2,
  tackleWin: 0.5,
  tackleWinBehind: 0.28,
  foulChanceBehind: 0.14,
  keeperReaction: 0.15,
  keeperReach: 30,
  staminaDrain: 20, // per second while sprinting
  staminaRegen: 9,
  staminaRegenIdle: 15,
  lowStaminaSpeed: 0.72,
};
