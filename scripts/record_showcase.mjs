import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const FPS = 30;
const DURATION_SEC = 26;
const TOTAL_FRAMES = FPS * DURATION_SEC;
const WIDTH = 1280;
const HEIGHT = 720;

const ROOT_WORKSPACE = path.resolve(process.cwd(), '..');
const OUT_MP4 = path.join(ROOT_WORKSPACE, '星海漂流城-绘本版-全交互演示.mp4');
const TMP_WAV = path.join(process.cwd(), 'scripts', '.tmp_showcase_soundtrack.wav');
const FFMPEG_BIN = '/Users/gao/anaconda3/bin/ffmpeg';
const CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TARGET_URL = 'http://127.0.0.1:5174/?record=showcase';

function generateSoundtrackWav(filepath, durationSec) {
  const sr = 44100;
  const numSamples = Math.floor(sr * durationSec);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  const chords = [
    { start: 0.0,  end: 4.0,  freqs: [130.81, 196.0, 246.94, 293.66, 329.63] },
    { start: 3.8,  end: 7.6,  freqs: [174.61, 220.0, 261.63, 329.63, 392.0] },
    { start: 7.4,  end: 14.2, freqs: [110.0, 164.81, 220.0, 246.94, 329.63] },
    { start: 14.0, end: 21.2, freqs: [146.83, 196.0, 246.94, 293.66, 392.0] },
    { start: 21.0, end: 26.0, freqs: [130.81, 196.0, 261.63, 329.63, 392.0, 523.25] }
  ];

  // Gentle sea breeze
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sr;
    const white = Math.random() * 2 - 1;
    b0 = 0.996 * b0 + white * 0.024;
    b1 = 0.985 * b1 + white * 0.026;
    b2 = 0.95 * b2 + white * 0.032;
    const swell = 0.55 + 0.45 * Math.sin(t * 0.8);
    const sea = (b0 + b1 + b2) * 0.048 * swell;
    left[i] += sea;
    right[i] += sea * 0.95;
  }

  for (const ch of chords) {
    const iStart = Math.max(0, Math.floor(ch.start * sr));
    const iEnd = Math.min(numSamples, Math.floor(ch.end * sr));
    const len = iEnd - iStart;
    for (let i = iStart; i < iEnd; i++) {
      const lt = (i - iStart) / sr;
      const norm = (i - iStart) / len;
      const env = Math.sin(Math.min(1, norm * 4.5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - norm) * 4.5) * Math.PI * 0.5);
      let sL = 0, sR = 0;
      for (const f of ch.freqs) {
        sL += Math.sin(2 * Math.PI * (f * 0.998) * lt) * 0.04;
        sR += Math.sin(2 * Math.PI * (f * 1.002) * lt) * 0.04;
        sL += Math.sin(2 * Math.PI * (f * 2.0) * lt) * 0.01;
        sR += Math.sin(2 * Math.PI * (f * 2.0) * lt) * 0.01;
      }
      left[i] += sL * env;
      right[i] += sR * env;
    }
  }

  function addChime(startTime, freq, dur, amp = 0.11, pan = 0) {
    const i0 = Math.floor(startTime * sr);
    const i1 = Math.min(numSamples, Math.floor((startTime + dur) * sr));
    for (let i = i0; i < i1; i++) {
      const dt = (i - i0) / sr;
      const env = Math.min(1, dt / 0.025) * Math.exp(-dt * (3.2 / dur));
      const v = (Math.sin(2 * Math.PI * freq * dt) + 0.25 * Math.sin(2 * Math.PI * freq * 2 * dt)) * env * amp;
      left[i] += v * (0.5 - pan * 0.35);
      right[i] += v * (0.5 + pan * 0.35);
    }
  }

  function addWhaleSong(startTime) {
    const dur = 2.6;
    const i0 = Math.floor(startTime * sr);
    const i1 = Math.min(numSamples, Math.floor((startTime + dur) * sr));
    let phase = 0;
    for (let i = i0; i < i1; i++) {
      const dt = (i - i0) / sr;
      const p = dt / dur;
      const freq = 148 + Math.sin(p * Math.PI) * 56 - p * 22;
      phase += (2 * Math.PI * freq) / sr;
      const env = Math.sin(p * Math.PI) * Math.sin(p * Math.PI);
      const v = (Math.sin(phase) * 0.14 + Math.sin(phase * 1.5) * 0.04) * env;
      left[i] += v;
      right[i] += v;
    }
  }

  // Soft crisp mouse-click pop sound synced to every virtual cursor click!
  function addClickTap(startTime) {
    const dur = 0.045;
    const i0 = Math.floor(startTime * sr);
    const i1 = Math.min(numSamples, Math.floor((startTime + dur) * sr));
    for (let i = i0; i < i1; i++) {
      const dt = (i - i0) / sr;
      const env = Math.exp(-dt * 120);
      const freq = 1400 - dt * 16000;
      const v = Math.sin(2 * Math.PI * Math.max(260, freq) * dt) * env * 0.24;
      left[i] += v;
      right[i] += v;
    }
  }

  [1.6, 4.3, 5.5, 8.1, 11.7, 15.2, 18.0, 19.4, 21.4].forEach(addClickTap);

  // Synced chimes for every one-shot continuous camera cue
  addChime(0.3, 523.25, 2.0, 0.1, -0.3);
  addChime(0.9, 659.25, 2.0, 0.1, 0.3);
  addWhaleSong(1.6);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => addChime(4.3 + i * 0.14, f, 1.8, 0.1, (i - 1.5) * 0.3));
  [587.33, 783.99, 987.77].forEach((f, i) => addChime(5.5 + i * 0.14, f, 1.6, 0.1, (i - 1) * 0.3));
  // Cute playful high notes for the rooftop cat zoom-in (8.1s)
  [880.0, 1046.5, 1318.5, 1567.98].forEach((f, i) => addChime(8.1 + i * 0.12, f, 1.5, 0.11, (i - 1.5) * 0.25));
  // Fisherman & leaping star-koi (11.7s)
  [523.25, 659.25, 880.0, 1174.66].forEach((f, i) => addChime(11.7 + i * 0.14, f, 1.8, 0.1, (i - 1.5) * 0.3));
  // Windmill & kite youth (15.2s)
  [587.33, 783.99, 987.77, 1318.5].forEach((f, i) => addChime(15.2 + i * 0.14, f, 1.8, 0.1, (i - 1.5) * 0.3));
  // Twilight & lantern keeper (18.0s)
  [440.0, 587.33, 739.99, 880.0, 1174.66].forEach((f, i) => addChime(18.0 + i * 0.18, f, 2.2, 0.1, (i % 2 === 0 ? -0.35 : 0.35)));
  // Aurora festival finale (21.4s)
  addWhaleSong(21.4);
  [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => addChime(21.7 + i * 0.16, f, 3.0, 0.12, (i - 2.5) * 0.25));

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
    const masterFade = Math.min(1, t / 0.8) * Math.min(1, (durationSec - t) / 1.4);
    const l = Math.max(-0.98, Math.min(0.98, left[i] * masterFade * 1.3));
    const r = Math.max(-0.98, Math.min(0.98, right[i] * masterFade * 1.3));
    buf.writeInt16LE(Math.round(l * 32767), offset);
    buf.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(filepath, buf);
}

async function main() {
  generateSoundtrackWav(TMP_WAV, DURATION_SEC);

  const browser = await chromium.launch({
    executablePath: CHROME_BIN,
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=metal',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      `--window-size=${WIDTH},${HEIGHT}`
    ]
  });

  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1
  });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[PAGE ERROR]', msg.text());
  });

  console.log(`🌐 Loading ${TARGET_URL} ...`);
  await page.goto(TARGET_URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.__stepFrame === 'function', { timeout: 15000 });

  const ffmpeg = spawn(FFMPEG_BIN, [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-r', String(FPS),
    '-i', '-',
    '-i', TMP_WAV,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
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

  const ffmpegDone = new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });

  console.log(`🎬 Rendering ${TOTAL_FRAMES} HD ${WIDTH}x${HEIGHT} frames @ ${FPS}fps...`);
  for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
    await page.evaluate((dt) => window.__stepFrame(dt), 1 / FPS);

    const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ffmpeg.stdin.write(jpg)) {
      await new Promise((r) => ffmpeg.stdin.once('drain', r));
    }

    if ((frame + 1) % 120 === 0) {
      console.log(`   Progress: ${frame + 1}/${TOTAL_FRAMES} (${Math.round(((frame + 1) / TOTAL_FRAMES) * 100)}%)`);
    }
  }

  ffmpeg.stdin.end();
  await ffmpegDone;
  await browser.close();
  try { fs.unlinkSync(TMP_WAV); } catch {}

  const stat = fs.statSync(OUT_MP4);
  console.log(`✅ Showcase video ready: ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error('❌ Recording failed:', err);
  process.exit(1);
});
