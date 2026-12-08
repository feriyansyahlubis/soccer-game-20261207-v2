# Senja Cup — Dusk Derby 7v7

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/feriyansyahlubis/soccer-game-20261207-v2/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/feriyansyahlubis/soccer-game-20261207-v2/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

Sepak bola 7 lawan 7 di Stadion Senja — turnamen singkat (semifinal + final),
dibangun dari nol dengan canvas 2D vanilla JavaScript, tanpa engine, tanpa
network request. Entry untuk kompetisi make.fun
[best-soccer-game-20261207-1600](https://make.fun/c/best-soccer-game-20261207-1600).

## Cara main

Buka `game/index.html` di desktop Chrome (atau `node serve.ts`, lalu
http://127.0.0.1:8080).

- **WASD / panah** — gerakkan pemain (lingkaran kuning = pemain yang kamu kendalikan)
- **SHIFT** — sprint (menguras stamina)
- **Z** — umpan ke rekan setim
- **SPASI (tahan lalu lepas)** — tembak, makin lama ditahan makin keras
- **Klik kiri** — umpan ke titik yang diklik; **klik kanan** — tembak ke titik itu
- **P** — jeda, **R** — ulang pertandingan, **M** — bisu

## Yang ada di dalam game

- Turnamen Senja Cup: semifinal vs Pantai Biru, final vs Garuda Senja, dengan
  bracket di layar judul dan perebutan juara
- Pilih formasi sebelum kick-off: **3-2-1** seimbang, **2-3-1** menyerang,
  **2-2-2** dua striker
- Passing, pressing, tackling, shooting dengan charge, stamina pemain
- Kiper diving save dengan reaction delay; tendangan sudut, tendangan bebas,
  lemparan ke dalam, dan tendangan gawang
- Gol + selebrasi + confetti + penonton yang bereaksi, ticker komentar
- Scoreboard + match clock + penguasaan bola; full-time dengan statistik
  lengkap (tembakan, tepat sasaran, umpan, tackle, penyelamatan, sudut)
- Seri di akhir waktu → golden goal, lalu penentuan lewat tembakan tepat
  sasaran / penguasaan bola — pertandingan selalu berakhir
- SFX synthesised dengan WebAudio (tendangan, peluit, sorakan penonton)

## Struktur source

- `game/src/config.js` — semua konstanta, tim, dan formasi
- `game/src/match.js` — simulasi pertandingan murni (tanpa DOM; bisa diuji
  headless di Node)
- `game/src/render.js` — semua gambar: stadion senja, pitch, pemain, HUD
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — efek suara synth WebAudio
- `game/src/shots.js` — adegan staged deterministik untuk screenshot
- `game/src/main.js` — alur layar (judul → formasi → laga → full-time → juara)

## Lisensi

MIT — lihat `LICENSE`.
