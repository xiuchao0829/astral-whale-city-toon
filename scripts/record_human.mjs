import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const IS_DRY_RUN = process.argv.includes('--dry-run');
const FPS = 60;
const DURATION_SEC = 21.6;
const TOTAL_FRAMES = Math.round(FPS * DURATION_SEC);

// 1280x720 CSS layout @ 1.5x Retina DPR => Crisp 1920x1080 Full HD output with legible HUD & cursor!
const CSS_WIDTH = 1280;
const CSS_HEIGHT = 720;
const DPR = IS_DRY_RUN ? 1 : 1.5;

const ROOT_WORKSPACE = path.resolve(process.cwd(), '..');
const OUT_MP4 = path.join(ROOT_WORKSPACE, '星海漂流城-绘本版-真人交互一镜到底.mp4');
const TMP_WAV = path.join(process.cwd(), 'scripts', '.tmp_human_soundtrack.wav');
const DRY_DIR = path.join(process.cwd(), 'scripts', '.tmp_dry_frames');
const FFMPEG_BIN = '/Users/gao/anaconda3/bin/ffmpeg';
const CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 5176;
const TARGET_URL = `http://127.0.0.1:${PORT}/?record=human`;

// ============================================================================
// Choreographed Brisk Human Timeline (21.6s Continuous One-Take)
// ============================================================================
// Action types:
//  - wiggleDrag: press -> drag A -> B -> C -> release (classic curious left-right 3D check!)
//  - drag:       press -> drag A -> B -> release (brisk curious camera angle spin)
//  - click:      move cursor naturally to target (DOM or 3D wonder), brief hover, click!
//  - wheelAt:    move cursor onto 3D wonder/point and flick scroll wheel to zoom toward/from it!
//  - drift:      subtle human move-aside so cursor doesn't block cute character animations
const ACTIONS = [
  // 0.14s - 0.90s: Immediately grab & wiggle-rotate camera left-then-right ("好奇转一转视角" #1)
  {
    type: 'wiggleDrag',
    tStart: 0.14,
    tMid: 0.52,
    tEnd: 0.90,
    p0: { x: 720, y: 390 },
    p1: { x: 520, y: 330 },
    p2: { x: 645, y: 365 }
  },

  // 1.30s: Click giant whale forehead -> Rainbow spout! (1/9)
  { type: 'click', tMove: 0.94, tClick: 1.30, target: { wonder: 'whale' }, arc: -18, sfx: 'whale' },

  // 1.76s: Zip down to HUD Dock -> Click「极光星夜」(Golden 3s Day->Aurora contrast!)
  { type: 'click', tMove: 1.38, tClick: 1.76, target: { dom: '[data-mood="aurora"]' }, arc: 22, sfx: 'ui' },

  // 2.16s: Slide right on HUD Dock -> Click「🏮 天灯」-> Sky lanterns rise! (2/9)
  { type: 'click', tMove: 1.84, tClick: 2.16, target: { dom: '#btn-lanterns' }, arc: -8, sfx: 'lanterns' },

  // 2.26s - 2.92s: Grab & drag UP-left so camera tilts up into the emerald aurora + rising lanterns! (#2)
  {
    type: 'drag',
    tMove: 2.22,
    tStart: 2.34,
    tEnd: 2.92,
    p0: { x: 690, y: 470 },
    p1: { x: 555, y: 365 }
  },

  // 3.34s: Zip to HUD Dock -> Click「晴朗白昼」to inspect storybook town details in crisp sunlight
  { type: 'click', tMove: 2.96, tClick: 3.34, target: { dom: '[data-mood="dawn"]' }, arc: 18, sfx: 'ui' },

  // 3.74s: Slide left on HUD Dock -> Click「鲸背小镇」preset camera (clean front +Z close-up)
  { type: 'click', tMove: 3.42, tClick: 3.74, target: { dom: '[data-camera="town"]' }, arc: -10, sfx: 'ui' },

  // 4.22s - 4.68s: Gentle curious front-side peek drag + 1-notch scroll zoom toward Observatory (#3)
  {
    type: 'drag',
    tMove: 3.88,
    tStart: 4.22,
    tEnd: 4.62,
    p0: { x: 600, y: 390 },
    p1: { x: 665, y: 375 }
  },
  {
    type: 'wheelAt',
    tMove: 4.64,
    tStart: 4.76,
    tEnd: 4.94,
    target: { wonder: 'observatory' },
    ticks: [-115]
  },

  // 5.18s: Click「🔭 星仪穹顶天文台」-> Dome opens & star map spins! (3/9)
  { type: 'click', tMove: 4.96, tClick: 5.18, target: { wonder: 'observatory' }, arc: -6, sfx: 'arpeggio' },

  // 5.68s: Quick hop down to click「💧 星汐双瀑」-> Waterfall surges with rainbow! (4/9)
  { type: 'click', tMove: 5.28, tClick: 5.68, target: { wonder: 'waterfall' }, arc: 14, sfx: 'water' },

  // 5.82s - 6.36s: Swing slightly back toward front & zoom in a touch onto Rooftop Cat「煤球」(#4)
  {
    type: 'drag',
    tMove: 5.76,
    tStart: 5.86,
    tEnd: 6.18,
    p0: { x: 650, y: 380 },
    p1: { x: 590, y: 392 }
  },
  {
    type: 'wheelAt',
    tMove: 6.20,
    tStart: 6.30,
    tEnd: 6.46,
    target: { wonder: 'cat' },
    ticks: [-125]
  },

  // 6.74s: Click「🐱 屋檐星猫『煤球』」-> Backflip & star notes! (5/9)
  { type: 'click', tMove: 6.48, tClick: 6.74, target: { wonder: 'cat' }, arc: -8, sfx: 'cat' },
  // Natural human move-aside so cursor doesn't cover the jumping cat!
  { type: 'drift', tStart: 6.82, tEnd: 7.22, dx: 76, dy: 20 },

  // 7.28s - 8.15s: Scroll wheel out 2 notches + curious orbit to frame Fisherman「老诺亚」on front dock (#5)
  {
    type: 'wheelAt',
    tMove: 7.24,
    tStart: 7.32,
    tEnd: 7.58,
    target: { wonder: 'fisherman' },
    ticks: [145, 130]
  },
  {
    type: 'drag',
    tMove: 7.62,
    tStart: 7.72,
    tEnd: 8.16,
    p0: { x: 640, y: 400 },
    p1: { x: 585, y: 365 }
  },

  // 8.62s: Click「🎣 捞星渔夫『老诺亚』」-> Casts rod & glowing Star-Koi leaps! (6/9)
  { type: 'click', tMove: 8.20, tClick: 8.62, target: { wonder: 'fisherman' }, arc: -16, sfx: 'koi' },
  { type: 'drift', tStart: 8.70, tEnd: 9.10, dx: 68, dy: -22 },

  // 9.54s: Zip down to HUD Dock -> Click「暮光金海」sunset mood!
  { type: 'click', tMove: 9.16, tClick: 9.54, target: { dom: '[data-mood="twilight"]' }, arc: 20, sfx: 'ui' },

  // 9.88s: Click「鲸背小镇」& briskly drag left to swing across bridge to East Terrace Windmill (#6)
  { type: 'click', tMove: 9.62, tClick: 9.90, target: { dom: '[data-camera="town"]' }, arc: -8, sfx: 'ui' },
  {
    type: 'drag',
    tMove: 9.96,
    tStart: 10.14,
    tEnd: 10.62,
    p0: { x: 740, y: 392 },
    p1: { x: 555, y: 355 }
  },

  // 11.06s: Click「🌬️ 采风星尘磨坊」-> Sails spin fast showering gold stardust! (7/9)
  { type: 'click', tMove: 10.66, tClick: 11.06, target: { wonder: 'windmill' }, arc: -14, sfx: 'chime' },

  // 11.62s: Quick flick to click「🪁 追星少年 / 星纱蝠鲼风筝」-> Manta kite loops! (8/9)
  { type: 'click', tMove: 11.18, tClick: 11.62, target: { wonder: 'kiteYouth' }, arc: 14, sfx: 'chime' },

  // 11.78s - 12.36s: Curious quick orbit wiggle watching the glowing kite loop (#7)
  {
    type: 'drag',
    tMove: 11.72,
    tStart: 11.84,
    tEnd: 12.36,
    p0: { x: 580, y: 350 },
    p1: { x: 665, y: 332 }
  },

  // 12.82s: Zip to HUD Dock -> Click「沧海仰望」low-angle hero view of Lighthouse & Whale Snout!
  { type: 'click', tMove: 12.42, tClick: 12.82, target: { dom: '[data-camera="hero"]' }, arc: 22, sfx: 'ui' },

  // 13.42s - 14.22s: Curious sea-level orbit wiggle admiring lighthouse beam & whale snout (#8)
  {
    type: 'wiggleDrag',
    tMove: 12.95,
    tStart: 13.42,
    tMid: 13.84,
    tEnd: 14.22,
    p0: { x: 690, y: 425 },
    p1: { x: 560, y: 395 },
    p2: { x: 645, y: 410 }
  },

  // 14.68s: Zip to HUD Dock -> Click「极光星夜」for dark bioluminescent sea & aurora!
  { type: 'click', tMove: 14.28, tClick: 14.68, target: { dom: '[data-mood="aurora"]' }, arc: 18, sfx: 'ui' },

  // 15.32s: Click foreground「🌊 星汐镜海」-> Summons Jellyfish + HITS 9/9 GRAND FESTIVAL FINALE!!
  {
    type: 'click',
    tMove: 14.80,
    tClick: 15.32,
    target: { wonder: 'ocean', screenX: 255, screenY: 525 },
    arc: -20,
    sfx: 'finale'
  },

  // 15.96s: Click「全景巡航」on HUD Dock to pull out and frame the full-city festival eruption!
  { type: 'click', tMove: 15.52, tClick: 15.96, target: { dom: '[data-camera="orbit"]' }, arc: 18, sfx: 'ui' },

  // 16.65s - 17.85s: Excited panoramic orbit sweep UP-left so emerald aurora + lanterns + whale fill frame! (#9)
  {
    type: 'drag',
    tMove: 16.12,
    tStart: 16.66,
    tEnd: 17.68,
    p0: { x: 740, y: 445 },
    p1: { x: 485, y: 325 }
  },

  // 18.15s - 19.15s: Gentle counter-sweep right into low-horizon heroic 3/4 aurora view (#10)
  {
    type: 'drag',
    tMove: 17.88,
    tStart: 18.18,
    tEnd: 19.08,
    p0: { x: 505, y: 360 },
    p1: { x: 665, y: 335 }
  },

  // 19.18s - 19.95s: Cursor rests naturally down-right so final 2s showcase clean unobstructed spectacle
  { type: 'drift', tStart: 19.18, tEnd: 19.95, dx: 235, dy: 145 }
];

// ============================================================================
// Upbeat Dreamy Soundtrack + Crisp Mouse Switch / Scroll / 3D Foley WAV
// ============================================================================
function generateHumanSoundtrackWav(filepath, durationSec) {
  const sr = 44100;
  const numSamples = Math.floor(sr * durationSec);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  // Brisk, bright Ghibli-inspired storybook chord progression
  const chords = [
    { start: 0.0,  end: 3.5,  freqs: [130.81, 196.0, 261.63, 329.63, 392.0] },
    { start: 3.3,  end: 7.2,  freqs: [174.61, 220.0, 261.63, 349.23, 440.0] },
    { start: 7.0,  end: 11.0, freqs: [146.83, 220.0, 293.66, 369.99, 440.0] },
    { start: 10.8, end: 15.2, freqs: [196.0, 246.94, 293.66, 392.0, 493.88] },
    { start: 15.0, end: 21.6, freqs: [130.81, 196.0, 261.63, 329.63, 392.0, 523.25] }
  ];

  // Gentle ocean ambience
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sr;
    const white = Math.random() * 2 - 1;
    b0 = 0.996 * b0 + white * 0.022;
    b1 = 0.985 * b1 + white * 0.024;
    b2 = 0.95 * b2 + white * 0.028;
    const swell = 0.55 + 0.45 * Math.sin(t * 0.95);
    const sea = (b0 + b1 + b2) * 0.042 * swell;
    left[i] += sea;
    right[i] += sea * 0.95;
  }

  // Warm stereo pad + light rhythmic plucked celesta pulse (gives brisk forward momentum!)
  for (const ch of chords) {
    const iStart = Math.max(0, Math.floor(ch.start * sr));
    const iEnd = Math.min(numSamples, Math.floor(ch.end * sr));
    const len = iEnd - iStart;
    for (let i = iStart; i < iEnd; i++) {
      const lt = (i - iStart) / sr;
      const norm = (i - iStart) / len;
      const env = Math.sin(Math.min(1, norm * 5.0) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - norm) * 5.0) * Math.PI * 0.5);
      let sL = 0, sR = 0;
      for (const f of ch.freqs) {
        sL += Math.sin(2 * Math.PI * (f * 0.9985) * lt) * 0.034;
        sR += Math.sin(2 * Math.PI * (f * 1.0015) * lt) * 0.034;
      }
      left[i] += sL * env;
      right[i] += sR * env;
    }
  }

  function addChime(startTime, freq, dur, amp = 0.1, pan = 0) {
    const i0 = Math.max(0, Math.floor(startTime * sr));
    const i1 = Math.min(numSamples, Math.floor((startTime + dur) * sr));
    for (let i = i0; i < i1; i++) {
      const dt = (i - i0) / sr;
      const env = Math.min(1, dt / 0.015) * Math.exp(-dt * (3.6 / dur));
      const v = (Math.sin(2 * Math.PI * freq * dt) + 0.28 * Math.sin(2 * Math.PI * freq * 2 * dt)) * env * amp;
      left[i] += v * (0.5 - pan * 0.35);
      right[i] += v * (0.5 + pan * 0.35);
    }
  }

  // Light brisk 8th-note harp pulse (118 BPM -> 0.254s per 8th note)
  const scaleNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  for (let beatT = 0.2; beatT < durationSec - 0.8; beatT += 0.32) {
    const idx = Math.floor(beatT * 3.1) % scaleNotes.length;
    addChime(beatT, scaleNotes[idx], 0.55, 0.032, Math.sin(beatT * 2.0) * 0.45);
  }

  // Crisp realistic two-stage mouse micro-switch sound (down snap + release tick)
  function addMouseClick(startTime, strength = 1.0) {
    const parts = [
      { offset: -0.025, f0: 1850, f1: 420, amp: 0.22 * strength },
      { offset: 0.028,  f0: 2300, f1: 680, amp: 0.14 * strength }
    ];
    for (const p of parts) {
      const t0 = startTime + p.offset;
      const i0 = Math.max(0, Math.floor(t0 * sr));
      const i1 = Math.min(numSamples, Math.floor((t0 + 0.028) * sr));
      for (let i = i0; i < i1; i++) {
        const dt = (i - i0) / sr;
        const env = Math.exp(-dt * 190);
        const freq = p.f0 - (p.f0 - p.f1) * Math.min(1, dt * 80);
        const v = Math.sin(2 * Math.PI * freq * dt) * env * p.amp;
        left[i] += v;
        right[i] += v;
      }
    }
  }

  function addWheelTick(startTime) {
    const i0 = Math.max(0, Math.floor(startTime * sr));
    const i1 = Math.min(numSamples, Math.floor((startTime + 0.018) * sr));
    for (let i = i0; i < i1; i++) {
      const dt = (i - i0) / sr;
      const v = Math.sin(2 * Math.PI * 920 * dt) * Math.exp(-dt * 240) * 0.11;
      left[i] += v;
      right[i] += v;
    }
  }

  function addWhaleSong(startTime) {
    const dur = 2.2;
    const i0 = Math.max(0, Math.floor(startTime * sr));
    const i1 = Math.min(numSamples, Math.floor((startTime + dur) * sr));
    let phase = 0;
    for (let i = i0; i < i1; i++) {
      const dt = (i - i0) / sr;
      const p = dt / dur;
      const freq = 152 + Math.sin(p * Math.PI) * 58 - p * 20;
      phase += (2 * Math.PI * freq) / sr;
      const env = Math.pow(Math.sin(p * Math.PI), 1.6);
      const v = (Math.sin(phase) * 0.13 + Math.sin(phase * 1.5) * 0.04) * env;
      left[i] += v;
      right[i] += v;
    }
  }

  // Synced Foley & Wonder SFX directly from ACTIONS!
  for (const act of ACTIONS) {
    if (act.type === 'drag' || act.type === 'wiggleDrag') {
      addMouseClick(act.tStart, 0.55);
    } else if (act.type === 'wheelAt') {
      act.ticks.forEach((_, idx) => {
        const wt = act.tStart + (idx / Math.max(1, act.ticks.length)) * (act.tEnd - act.tStart);
        addWheelTick(wt);
      });
    } else if (act.type === 'click') {
      addMouseClick(act.tClick, 1.0);
      const t = act.tClick;
      switch (act.sfx) {
        case 'whale':
          addWhaleSong(t);
          break;
        case 'lanterns':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => addChime(t + i * 0.09, f, 1.4, 0.095, (i - 1.5) * 0.25));
          break;
        case 'arpeggio':
          [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => addChime(t + i * 0.08, f, 1.3, 0.095, (i - 1.5) * 0.25));
          break;
        case 'water':
          [659.25, 880.0, 1046.5].forEach((f, i) => addChime(t + i * 0.07, f, 1.1, 0.09, 0));
          break;
        case 'cat':
          [987.77, 1174.66, 1479.98, 1760.0].forEach((f, i) => addChime(t + i * 0.08, f, 1.1, 0.105, (i - 1.5) * 0.2));
          break;
        case 'koi':
          [523.25, 659.25, 880.0, 1318.5].forEach((f, i) => addChime(t + i * 0.09, f, 1.5, 0.1, (i - 1.5) * 0.28));
          break;
        case 'chime':
          [659.25, 880.0, 1174.66].forEach((f, i) => addChime(t + i * 0.08, f, 1.2, 0.09, 0.2));
          break;
        case 'finale':
          addWhaleSong(t + 0.15);
          [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) =>
            addChime(t + 0.1 + i * 0.12, f, 2.8, 0.125, (i - 2.5) * 0.25)
          );
          break;
        default:
          addChime(t, 783.99, 0.35, 0.055, 0);
      }
    }
  }

  const dataBytes = numSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sr;
    const masterFade = Math.min(1, t / 0.35) * Math.min(1, (durationSec - t) / 1.2);
    const l = Math.max(-0.98, Math.min(0.98, left[i] * masterFade * 1.28));
    const r = Math.max(-0.98, Math.min(0.98, right[i] * masterFade * 1.28));
    buf.writeInt16LE(Math.round(l * 32767), offset);
    buf.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(filepath, buf);
}

// ============================================================================
// Human Ballistic Fitts's-Law Easing & Natural Wrist Arc Interpolation
// ============================================================================
function humanEase(u) {
  const x = Math.max(0, Math.min(1, u));
  // Fast initial flick (covers ~72% distance in first 42% time), crisp human settle at target
  const fastOut = 1 - Math.pow(1 - x, 3.1);
  const smooth = x * x * (3 - 2 * x);
  return fastOut * 0.68 + smooth * 0.32;
}

function dragEase(u) {
  const x = Math.max(0, Math.min(1, u));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function evalArc(p0, p1, u, arcOffset = 14) {
  const e = humanEase(u);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const bend = Math.sin(e * Math.PI) * arcOffset * Math.min(1.4, len / 180);
  return {
    x: p0.x + dx * e + nx * bend,
    y: p0.y + dy * e + ny * bend
  };
}

function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      http
        .get(url, (res) => {
          res.resume();
          resolve();
        })
        .on('error', () => {
          if (Date.now() - start > timeoutMs) reject(new Error(`Server timeout: ${url}`));
          else setTimeout(check, 200);
        });
    };
    check();
  });
}

async function main() {
  const viteProc = spawn('npx', ['vite', '--port', String(PORT), '--host', '127.0.0.1'], {
    cwd: process.cwd(),
    stdio: 'ignore'
  });

  const cleanup = () => {
    try { viteProc.kill('SIGTERM'); } catch {}
  };
  process.on('exit', cleanup);
  process.on('SIGINT', () => { cleanup(); process.exit(1); });

  await waitForServer(`http://127.0.0.1:${PORT}/`);

  if (!IS_DRY_RUN) {
    generateHumanSoundtrackWav(TMP_WAV, DURATION_SEC);
  } else {
    fs.mkdirSync(DRY_DIR, { recursive: true });
  }

  const browser = await chromium.launch({
    executablePath: CHROME_BIN,
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=metal',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      `--window-size=${CSS_WIDTH},${CSS_HEIGHT}`
    ]
  });

  const context = await browser.newContext({
    viewport: { width: CSS_WIDTH, height: CSS_HEIGHT },
    deviceScaleFactor: DPR
  });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[PAGE ERROR]', msg.text());
  });

  console.log(`🌐 Loading ${TARGET_URL} ...`);
  await page.goto(TARGET_URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.__stepFrame === 'function', { timeout: 15000 });

  let ffmpeg = null;
  let ffmpegDone = null;
  if (!IS_DRY_RUN) {
    ffmpeg = spawn(FFMPEG_BIN, [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', String(FPS),
      '-i', '-',
      '-i', TMP_WAV,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      '-movflags', '+faststart',
      OUT_MP4
    ]);
    ffmpeg.stderr.on('data', (d) => {
      const str = d.toString();
      if (str.includes('Error') || str.includes('error')) process.stderr.write(str);
    });
    ffmpegDone = new Promise((resolve, reject) => {
      ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
    });
  }

  // Stateful Human Hand Simulation
  let curX = 745;
  let curY = 392;
  let isMouseDown = false;
  let isDragging = false;
  let pressFlash = 0;

  // Per-action runtime state caches
  const actState = new Map();
  const firedEvents = new Set();

  await page.mouse.move(curX, curY);

  console.log(`🎬 ${IS_DRY_RUN ? 'Dry-running' : 'Recording'} ${TOTAL_FRAMES} frames (${DURATION_SEC}s @ ${FPS}fps)...`);

  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    const t = frame / FPS;
    isDragging = false;

    for (let idx = 0; idx < ACTIONS.length; idx++) {
      const act = ACTIONS[idx];

      if (act.type === 'wiggleDrag') {
        const tMove = act.tMove ?? act.tStart;
        if (t >= tMove && t < act.tStart) {
          if (!actState.has(idx)) actState.set(idx, { start: { x: curX, y: curY } });
          const st = actState.get(idx);
          const u = (t - tMove) / Math.max(0.01, act.tStart - tMove);
          const pos = evalArc(st.start, act.p0, u, 10);
          curX = pos.x;
          curY = pos.y;
        } else if (t >= act.tStart && t <= act.tEnd) {
          if (!isMouseDown) {
            curX = act.p0.x;
            curY = act.p0.y;
            await page.mouse.move(curX, curY);
            await page.mouse.down();
            isMouseDown = true;
          }
          isDragging = true;
          if (t <= act.tMid) {
            const u = dragEase((t - act.tStart) / (act.tMid - act.tStart));
            curX = act.p0.x + (act.p1.x - act.p0.x) * u;
            curY = act.p0.y + (act.p1.y - act.p0.y) * u - Math.sin(u * Math.PI) * 10;
          } else {
            const u = dragEase((t - act.tMid) / (act.tEnd - act.tMid));
            curX = act.p1.x + (act.p2.x - act.p1.x) * u;
            curY = act.p1.y + (act.p2.y - act.p1.y) * u + Math.sin(u * Math.PI) * 7;
          }
        } else if (t > act.tEnd && !firedEvents.has(`up_${idx}`)) {
          if (actState.has(idx) || t - act.tEnd < 0.05) {
            firedEvents.add(`up_${idx}`);
            if (isMouseDown) {
              await page.mouse.up();
              isMouseDown = false;
            }
          }
        }
      } else if (act.type === 'drag') {
        const tMove = act.tMove ?? act.tStart;
        if (t >= tMove && t < act.tStart) {
          if (!actState.has(idx)) actState.set(idx, { start: { x: curX, y: curY } });
          const st = actState.get(idx);
          const u = (t - tMove) / Math.max(0.01, act.tStart - tMove);
          const pos = evalArc(st.start, act.p0, u, 12);
          curX = pos.x;
          curY = pos.y;
        } else if (t >= act.tStart && t <= act.tEnd) {
          if (!isMouseDown) {
            curX = act.p0.x;
            curY = act.p0.y;
            await page.mouse.move(curX, curY);
            await page.mouse.down();
            isMouseDown = true;
            actState.set(idx, { active: true });
          }
          isDragging = true;
          const u = dragEase((t - act.tStart) / (act.tEnd - act.tStart));
          curX = act.p0.x + (act.p1.x - act.p0.x) * u;
          curY = act.p0.y + (act.p1.y - act.p0.y) * u - Math.sin(u * Math.PI) * 11;
        } else if (t > act.tEnd && actState.get(idx)?.active && !firedEvents.has(`up_${idx}`)) {
          firedEvents.add(`up_${idx}`);
          if (isMouseDown) {
            await page.mouse.up();
            isMouseDown = false;
          }
        }
      } else if (act.type === 'click') {
        const hoverHold = 0.09; // Arrive slightly before tClick like a real human aiming & hovering!
        const tArrive = Math.max(act.tMove + 0.05, act.tClick - hoverHold);
        if (t >= act.tMove && t <= act.tClick + 0.04) {
          if (!actState.has(idx)) {
            const dest = await page.evaluate((s) => window.__getTargetScreenPos(s), act.target);
            actState.set(idx, { start: { x: curX, y: curY }, dest });
          }
          const st = actState.get(idx);
          // Re-query live 3D wonder position during approach so damping camera motion never causes a miss!
          if (act.target.wonder && frame % 2 === 0) {
            st.dest = await page.evaluate((s) => window.__getTargetScreenPos(s), act.target);
          }
          if (st.dest) {
            if (t < tArrive) {
              const u = (t - act.tMove) / Math.max(0.01, tArrive - act.tMove);
              const pos = evalArc(st.start, st.dest, u, act.arc ?? 14);
              curX = pos.x;
              curY = pos.y;
            } else {
              curX = st.dest.x;
              curY = st.dest.y;
            }
          }

          if (t >= act.tClick && !firedEvents.has(`click_${idx}`)) {
            firedEvents.add(`click_${idx}`);
            const freshDest = await page.evaluate((s) => window.__getTargetScreenPos(s), act.target);
            if (freshDest) {
              curX = freshDest.x;
              curY = freshDest.y;
            }
            await page.mouse.move(curX, curY);
            await page.mouse.down();
            await page.mouse.up();
            pressFlash = 0.12;
            await page.evaluate(
              ({ x, y }) => window.__spawnCursorRipple(x, y),
              { x: curX, y: curY }
            );
            if (IS_DRY_RUN) {
              const disc = await page.evaluate(() => window.__getDiscoveryCount());
              console.log(
                `   [CLICK @ ${t.toFixed(2)}s]`,
                JSON.stringify(act.target),
                `-> (${Math.round(curX)}, ${Math.round(curY)}) hit=${freshDest?.hitId || freshDest?.kind} wonders=${disc}/9`
              );
            }
          }
        }
      } else if (act.type === 'wheelAt') {
        if (t >= act.tMove && t <= act.tEnd) {
          if (!actState.has(idx)) {
            const dest = await page.evaluate((s) => window.__getTargetScreenPos(s), act.target);
            actState.set(idx, { start: { x: curX, y: curY }, dest });
          }
          const st = actState.get(idx);
          if (t < act.tStart && st.dest) {
            const u = (t - act.tMove) / Math.max(0.01, act.tStart - act.tMove);
            const pos = evalArc(st.start, st.dest, u, 12);
            curX = pos.x;
            curY = pos.y;
          } else if (st.dest) {
            // Re-track wonder as zoom pulls closer!
            if (frame % 3 === 0) {
              st.dest = await page.evaluate((s) => window.__getTargetScreenPos(s), act.target);
            }
            if (st.dest) {
              curX += (st.dest.x - curX) * 0.28;
              curY += (st.dest.y - curY) * 0.28;
            }
          }

          act.ticks.forEach((deltaY, tIdx) => {
            const tickT = act.tStart + (tIdx / Math.max(1, act.ticks.length)) * (act.tEnd - act.tStart);
            const key = `wheel_${idx}_${tIdx}`;
            if (t >= tickT && !firedEvents.has(key)) {
              firedEvents.add(key);
              actState.get(idx).pendingWheel = deltaY;
            }
          });
          if (actState.get(idx)?.pendingWheel !== undefined) {
            const dy = actState.get(idx).pendingWheel;
            delete actState.get(idx).pendingWheel;
            await page.mouse.move(curX, curY);
            await page.mouse.wheel(0, dy);
          }
        }
      } else if (act.type === 'drift') {
        if (t >= act.tStart && t <= act.tEnd) {
          if (!actState.has(idx)) {
            actState.set(idx, {
              start: { x: curX, y: curY },
              end: {
                x: Math.min(CSS_WIDTH - 36, Math.max(36, curX + act.dx)),
                y: Math.min(CSS_HEIGHT - 96, Math.max(36, curY + act.dy))
              }
            });
          }
          const st = actState.get(idx);
          const u = (t - act.tStart) / Math.max(0.01, act.tEnd - act.tStart);
          const pos = evalArc(st.start, st.end, u, 8);
          curX = pos.x;
          curY = pos.y;
        }
      }
    }

    // Subtle organic hand micro-tremor (tiny ~0.9px living breathing feel)
    const microX = Math.sin(t * 11.3) * 0.75 + Math.cos(t * 19.7) * 0.45;
    const microY = Math.cos(t * 9.8) * 0.7 + Math.sin(t * 17.1) * 0.4;
    const finalX = Math.min(CSS_WIDTH - 16, Math.max(16, curX + microX));
    const finalY = Math.min(CSS_HEIGHT - 16, Math.max(16, curY + microY));

    pressFlash = Math.max(0, pressFlash - 1 / FPS);

    await page.mouse.move(finalX, finalY);
    await page.evaluate(
      ({ x, y, dragging, pressing }) => {
        window.__setHumanCursor(x, y, { dragging, pressing });
        window.__stepFrame(1 / 60);
      },
      { x: finalX, y: finalY, dragging: isDragging, pressing: pressFlash > 0 }
    );

    if (IS_DRY_RUN) {
      if ([30, 140, 405, 815, 965, 1140].includes(frame)) {
        const snapPath = path.join(DRY_DIR, `frame_${String(frame).padStart(4, '0')}.png`);
        await page.screenshot({ path: snapPath, type: 'png' });
      }
    } else {
      const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
      if (!ffmpeg.stdin.write(jpg)) {
        await new Promise((r) => ffmpeg.stdin.once('drain', r));
      }
      if ((frame + 1) % 180 === 0) {
        console.log(
          `   Progress: ${frame + 1}/${TOTAL_FRAMES} (${Math.round(((frame + 1) / TOTAL_FRAMES) * 100)}%)`
        );
      }
    }
  }

  const finalWonders = await page.evaluate(() => window.__getDiscoveryCount());
  console.log(`🌟 Final Discovered Wonders: ${finalWonders} / 9`);

  if (!IS_DRY_RUN) {
    ffmpeg.stdin.end();
    await ffmpegDone;
    try { fs.unlinkSync(TMP_WAV); } catch {}
    const stat = fs.statSync(OUT_MP4);
    console.log(`✅ Video ready: ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
  }

  await browser.close();
  cleanup();
}

main().catch((err) => {
  console.error('❌ Recording failed:', err);
  process.exit(1);
});
