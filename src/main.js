import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { OutlineEffect } from 'three/examples/jsm/effects/OutlineEffect.js';

import { createSkySystem, MOODS } from './scene/sky.js';
import { createOcean } from './scene/ocean.js';
import { createWhale } from './scene/whale.js';
import { createCity } from './scene/city.js';
import { createCharacters } from './scene/characters.js';
import { createDioramaProps } from './scene/dioramaProps.js';
import { createAudioEngine } from './scene/audio.js';
import { createModelLoader } from './scene/modelLoader.js';
import { createToonGradientMap, applyToonStyle, disableOutlines } from './scene/toonStyle.js';

const RECORD_MODE = new URLSearchParams(window.location.search).get('record');
const IS_RECORD = RECORD_MODE === '1' || RECORD_MODE === 'showcase';
const IS_SHOWCASE = RECORD_MODE === 'showcase';
const IS_HUMAN = RECORD_MODE === 'human';
if (IS_RECORD) {
  document.body.classList.add('record-mode');
  const eyebrowEl = document.querySelector('.eyebrow');
  if (eyebrowEl) eyebrowEl.textContent = IS_SHOWCASE ? 'CEL-SHADED STORYBOOK SHOWCASE' : 'THE ASTRAL WHALE';
}

// ============================================================================
// Renderer, Scene, Camera & Post-Processing
// ============================================================================
const container = document.getElementById('canvas-container');

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: IS_RECORD || IS_HUMAN
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(IS_RECORD ? 1 : Math.min(window.devicePixelRatio, 2));
// Linear/NoToneMapping preserves crisp, vibrant 2D cel-shaded storybook colors!
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Inverted-hull hand-drawn ink outlines for every cel-shaded building, tree, prop & character
const outlineEffect = new OutlineEffect(renderer, {
  defaultThickness: 0.0028,
  defaultColor: [0.13, 0.11, 0.16],
  defaultAlpha: 0.92,
  defaultKeepAlive: true
});

document.body.classList.add('mood-dawn');

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(MOODS.dawn.fogColor.getHex(), MOODS.dawn.fogDensity);

const camera = new THREE.PerspectiveCamera(
  IS_RECORD && !IS_SHOWCASE ? 46 : 38,
  window.innerWidth / window.innerHeight,
  0.2,
  450
);
// Heroic cinematic 3/4 view matching V1 concept composition cleanly
camera.position.set(2.4, 9.6, IS_RECORD && !IS_SHOWCASE ? 44.0 : 28.5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = IS_HUMAN ? 0.085 : 0.055;
controls.rotateSpeed = IS_HUMAN ? 0.92 : 1.0;
controls.zoomSpeed = IS_HUMAN ? 1.15 : 1.0;
controls.zoomToCursor = true;
controls.maxPolarAngle = Math.PI * 0.488;
controls.minDistance = 5.2;
controls.maxDistance = 68;
controls.target.set(-0.2, 3.3, 0.2);
controls.autoRotate = !IS_HUMAN;
controls.autoRotateSpeed = 0.18;

// ============================================================================
// Storybook Anime Cel-Shading Lighting (Crisp Directional Sun + Soft Sky Fill)
// ============================================================================
const ambientLight = new THREE.HemisphereLight(
  MOODS.dawn.ambientColor.getHex(),
  MOODS.dawn.groundColor.getHex(),
  MOODS.dawn.ambientIntensity
);
scene.add(ambientLight);

// Secondary skylight rim
const moonLight = new THREE.DirectionalLight(MOODS.dawn.sunColor.getHex(), MOODS.dawn.sunIntensity);
moonLight.position.set(-18, 26, -20);
scene.add(moonLight);

// Primary shadow-casting 3/4 front key light creating crisp 2D cel-shaded shadow steps
const townFrontKey = new THREE.DirectionalLight(
  MOODS.dawn.frontKeyColor.getHex(),
  MOODS.dawn.frontKeyIntensity
);
townFrontKey.position.set(16, 22, 22);
townFrontKey.castShadow = true;
townFrontKey.shadow.mapSize.set(2048, 2048);
townFrontKey.shadow.camera.near = 4;
townFrontKey.shadow.camera.far = 68;
townFrontKey.shadow.camera.left = -16;
townFrontKey.shadow.camera.right = 16;
townFrontKey.shadow.camera.top = 15;
townFrontKey.shadow.camera.bottom = -12;
townFrontKey.shadow.bias = -0.0005;
townFrontKey.shadow.normalBias = 0.03;
scene.add(townFrontKey);

// Soft fill from front-left so shadow faces stay pastel & readable
const rimFillLight = new THREE.DirectionalLight('#b0e2ff', MOODS.dawn.rimFillIntensity);
rimFillLight.position.set(-18, 10, 20);
scene.add(rimFillLight);

// ============================================================================
// Build World Modules & Apply 2D Cel-Shaded Toon Style
// ============================================================================
const toonGradient = createToonGradientMap([118, 202, 255]);

const sky = createSkySystem(scene);
const ocean = createOcean(scene);
const whale = createWhale(scene);
const city = createCity(whale.cityAnchor);
const dioramaProps = createDioramaProps(whale.cityAnchor);
const characters = createCharacters(scene, whale.cityAnchor, city.catHouseRidgeY);
const audio = createAudioEngine();

// Disable outlines on sky, ocean & custom-shader whale body (whale uses its own shader ink rim)
disableOutlines(sky.group);
disableOutlines(ocean.mesh);
disableOutlines(whale.root);
disableOutlines(scene);

// Convert all architecture, cliffs, trees, bridges, props & characters to crisp cel-shaded MeshToonMaterial!
applyToonStyle(whale.cityAnchor, toonGradient, {
  initialMode: 'soft'
});
whale.setInkMode(false);

// Enable real cast & receive shadows on all solid architectural, tree, prop, and character meshes!
whale.cityAnchor.traverse((obj) => {
  if (obj.isMesh && obj.material && !obj.material.transparent && obj.material.visible !== false) {
    obj.castShadow = true;
    obj.receiveShadow = true;
  }
});

// Localized warm village streetlamp bounce lights anchored to the whale's back
// (illuminates stone walls, roofs, observatory stairs, bridge & sakura blossoms with warm amber glow)
const villageLights = [
  { light: new THREE.PointLight('#ffbe6b', 2.4, 16, 1.5), base: 2.4, pos: [-3.4, 6.2, 2.8] }, // Observatory & West cottages
  { light: new THREE.PointLight('#ffc97a', 2.1, 14, 1.5), base: 2.1, pos: [0.5, 5.2, 2.5] },  // Arch bridge & boardwalk
  { light: new THREE.PointLight('#ffb75e', 2.3, 15, 1.5), base: 2.3, pos: [5.4, 5.6, 2.6] }   // Windmill & Lighthouse headland
];
villageLights.forEach(({ light, pos }) => {
  light.position.set(pos[0], pos[1], pos[2]);
  whale.cityAnchor.add(light);
});

// 3D Tactile Click Pulse Rings (expanding golden-cyan halo at clicked 3D point)
const clickRings = [];
const clickRingGeo = new THREE.RingGeometry(0.28, 0.42, 32);
function spawnClickRing(point, colorHex = '#8ff7ff') {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  mat.userData.outlineParameters = { visible: false };
  const mesh = new THREE.Mesh(clickRingGeo, mat);
  mesh.position.copy(point);
  mesh.lookAt(camera.position);
  scene.add(mesh);
  clickRings.push({ mesh, age: 0, maxAge: 0.85 });
}

// ============================================================================
// Camera Presets & Smooth Transitions
// ============================================================================
const CAMERA_PRESETS = {
  orbit: { pos: new THREE.Vector3(2.4, 9.6, 28.5), target: new THREE.Vector3(-0.2, 3.3, 0.2), autoRotate: true },
  town: { pos: new THREE.Vector3(0.4, 9.2, 18.8), target: new THREE.Vector3(0.4, 3.8, 0.2), autoRotate: false },
  hero: { pos: new THREE.Vector3(16.8, 5.2, 16.8), target: new THREE.Vector3(0.5, 3.0, 0), autoRotate: false },
  top: { pos: new THREE.Vector3(0.5, 28.5, 20.5), target: new THREE.Vector3(-0.5, 2.5, 0), autoRotate: true }
};

let camTransition = null;

function moveToPreset(key) {
  const preset = CAMERA_PRESETS[key];
  if (!preset) return;
  camTransition = {
    startPos: camera.position.clone(),
    endPos: preset.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: preset.target.clone(),
    t: 0
  };
  controls.autoRotate = IS_HUMAN ? false : preset.autoRotate;
}

// Cancel camera transition if user manually grabs OrbitControls
controls.addEventListener('start', () => {
  camTransition = null;
});

// ============================================================================
// Poetic 《巡星手记》 Lore Toast & Discovery Progress (9 Wonders)
// ============================================================================
const LORE_MESSAGES = {
  whale: '「巨鲸阿斯特拉发出深海长鸣，星尘彩虹水柱直冲银河」',
  observatory: '「星仪穹顶缓缓展开，古老星座在夜空中苏醒旋转」',
  lighthouse: '「鲸首领航灯塔照亮前路，祈愿孔明灯随极光升空」',
  waterfall: '「星汐泉水奔涌入海，在蓝眼泪薄雾中折射出虹桥」',
  windmill: '「采风磨坊乘着极光海风加速运转，洒下金色星尘」',
  cottage: '「匠人小屋点亮温暖灯火，烟囱飘出带着星光的炊烟」',
  fisherman: '「老诺亚甩出星光鱼竿，一条发光星锦鲤跃出镜海划出星弧！」',
  kiteYouth: '「小璃牵动星纱风筝，发光蝠鲼拖着流光长尾在夜空翻滚盘旋」',
  keeper: '「提灯守夜人优雅行礼，将一颗金色螺旋许愿光球送入星河」',
  cat: '「屋檐上的星猫煤球伸了个懒腰，抖落一串轻快的星尘音符」',
  rowboat: '「系泊在垂星码头的小木船轻摇起来，船头暖灯在水面荡开星光」',
  ocean: '「指尖轻触星汐镜海，蓝眼泪涟漪唤醒了伴游的深海水母」'
};

const discoveredWonders = new Set();
const TOTAL_WONDERS = 9;
const discoveryCountEl = document.getElementById('discovery-count');
const discoveryTotalEl = document.getElementById('discovery-total');
discoveryTotalEl.textContent = String(TOTAL_WONDERS);

const toastEl = document.getElementById('event-toast');
const toastTextEl = document.getElementById('event-toast-text');
let toastTimeout = null;
let toastHideAtSim = -1;
let festivalToastAtSim = -1;
let festivalTimer = 0;
let festivalTriggered = false;

function showToast(msg, duration = 2600) {
  toastTextEl.textContent = msg;
  toastEl.classList.remove('hidden');
  if (IS_RECORD || IS_HUMAN) {
    toastHideAtSim = simElapsed + duration / 1000;
    return;
  }
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, duration);
}

function recordDiscovery(id) {
  const trackable = ['whale', 'observatory', 'lighthouse', 'waterfall', 'windmill', 'cottage', 'fisherman', 'kiteYouth', 'cat', 'keeper', 'ocean'];
  if (!trackable.includes(id)) return;
  discoveredWonders.add(id);
  const count = Math.min(TOTAL_WONDERS, discoveredWonders.size);
  discoveryCountEl.textContent = String(count);

  if (count >= TOTAL_WONDERS && !festivalTriggered) {
    festivalTriggered = true;
    festivalTimer = 10.0;
    whale.triggerSpout();
    city.triggerLanternWave();
    city.triggerWaterfall();
    audio.playFestivalFanfare();
    if (IS_RECORD || IS_HUMAN) {
      festivalToastAtSim = simElapsed + 0.45;
    } else {
      setTimeout(() => {
        showToast('✨ 全城奇观唤醒！「星海共鸣」极光盛典开启 ✨', 5200);
      }, 600);
    }
  }
}

// ============================================================================
// Raycasting: Click & Hover Tooltip Interactions
// ============================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tooltipEl = document.getElementById('hover-tooltip');
const tooltipIconEl = document.getElementById('tooltip-icon');
const tooltipTitleEl = document.getElementById('tooltip-title');
const tooltipHintEl = document.getElementById('tooltip-hint');

let pointerDownPos = { x: 0, y: 0 };
let isPointerHeld = false;

function findInteractiveHit(clientX, clientY) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  // Check whale & city & characters first, then ocean
  const hits = raycaster.intersectObjects([whale.root, ocean.mesh], true);
  for (const hit of hits) {
    if (hit.object.userData && hit.object.userData.interactiveId) {
      return hit;
    }
  }
  return null;
}

function updateHoverTooltip(clientX, clientY, forceHide = false) {
  if (!tooltipEl) return;
  if (forceHide || isPointerHeld) {
    tooltipEl.classList.add('hidden');
    return;
  }
  const topEl = document.elementFromPoint(clientX, clientY);
  if (topEl && topEl.closest('.hud-dock, .glb-modal')) {
    tooltipEl.classList.add('hidden');
    return;
  }
  const hit = findInteractiveHit(clientX, clientY);
  const ud = hit?.object?.userData;
  if (ud && ud.interactiveId && ud.title) {
    // Only show ocean tooltip when cursor is on lower sea area, not random distant horizon sweeps
    if (ud.interactiveId === 'ocean' && clientY < window.innerHeight * 0.62) {
      tooltipEl.classList.add('hidden');
      return;
    }
    tooltipIconEl.textContent = ud.icon || '✨';
    tooltipTitleEl.textContent = ud.title;
    tooltipHintEl.textContent = ud.hint || '';
    const tx = Math.min(window.innerWidth - 260, Math.max(16, clientX + 14));
    const ty = Math.min(window.innerHeight - 96, Math.max(44, clientY));
    tooltipEl.style.left = `${tx}px`;
    tooltipEl.style.top = `${ty}px`;
    tooltipEl.classList.remove('hidden');
  } else {
    tooltipEl.classList.add('hidden');
  }
}

renderer.domElement.addEventListener('pointermove', (e) => {
  const hit = findInteractiveHit(e.clientX, e.clientY);
  renderer.domElement.style.cursor = hit && hit.object.userData.interactiveId ? 'pointer' : 'grab';
  updateHoverTooltip(e.clientX, e.clientY, e.buttons !== 0);
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  isPointerHeld = true;
  pointerDownPos.x = e.clientX;
  pointerDownPos.y = e.clientY;
  updateHoverTooltip(e.clientX, e.clientY, true);
});

window.addEventListener('pointerup', () => {
  isPointerHeld = false;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  isPointerHeld = false;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return; // Was dragging camera, not clicking

  const hit = findInteractiveHit(e.clientX, e.clientY);
  if (!hit) return;

  const id = hit.object.userData.interactiveId;
  const elapsed = IS_RECORD || IS_HUMAN ? simElapsed : clock.getElapsedTime();

  switch (id) {
    case 'whale':
      whale.triggerSpout();
      audio.playWhaleSong();
      break;
    case 'observatory':
      city.triggerObservatory();
      audio.playCrystalArpeggio();
      break;
    case 'lighthouse':
      city.triggerLighthouse();
      audio.playBell();
      break;
    case 'waterfall':
      city.triggerWaterfall();
      audio.playWaterDrop();
      break;
    case 'windmill':
      city.triggerWindmill();
      audio.playChime();
      break;
    case 'cottage':
      city.triggerCottage(hit.object);
      audio.playChime();
      break;
    case 'fisherman':
      characters.triggerFisherman();
      audio.playCrystalArpeggio();
      break;
    case 'kiteYouth':
      characters.triggerKiteYouth();
      audio.playChime();
      break;
    case 'keeper':
      characters.triggerKeeper();
      audio.playBell();
      break;
    case 'cat':
      characters.triggerCat();
      audio.playCatPurrChime();
      break;
    case 'rowboat':
      dioramaProps.triggerRowboat();
      ocean.addRipple(hit.point.x, hit.point.z, elapsed);
      audio.playWaterDrop();
      break;
    case 'ocean':
      ocean.addRipple(hit.point.x, hit.point.z, elapsed);
      characters.summonJellyfishAt(hit.point.x, hit.point.z);
      audio.playWaterDrop();
      break;
    default:
      return;
  }

  if (id !== 'ocean') {
    const ringColor = ['lighthouse', 'cottage', 'keeper', 'windmill'].includes(id) ? '#ffd978' : '#7ef7ff';
    spawnClickRing(hit.point, ringColor);
  }

  if (LORE_MESSAGES[id]) {
    showToast(LORE_MESSAGES[id]);
  }
  recordDiscovery(id);
});

// ============================================================================
// HUD Button Bindings
// ============================================================================
document.querySelectorAll('[data-camera]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-camera]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    moveToPreset(btn.dataset.camera);
  });
});

document.querySelectorAll('[data-mood]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-mood]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    sky.setMood(btn.dataset.mood);
    document.body.classList.toggle('mood-dawn', btn.dataset.mood === 'dawn');
  });
});

document.getElementById('btn-spout').addEventListener('click', () => {
  whale.triggerSpout();
  audio.playWhaleSong();
  showToast(LORE_MESSAGES.whale);
  recordDiscovery('whale');
});

document.getElementById('btn-lanterns').addEventListener('click', () => {
  if (sky.getMood().lanternsVisible === false) {
    showToast('「晴朗白昼暂不放飞天灯，切换至极光星夜或暮光金海即可放飞」', 2600);
    return;
  }
  city.triggerLanternWave();
  audio.playBell();
  showToast('「一盏盏温暖的金色孔明灯从小镇升起，汇入璀璨星河」');
  recordDiscovery('lighthouse');
});

const audioBtn = document.getElementById('btn-audio');
audioBtn.addEventListener('click', () => {
  const on = audio.toggle();
  audioBtn.textContent = on ? '🔊' : '🔇';
  audioBtn.classList.toggle('active', on);
  if (on) {
    audio.playCrystalArpeggio();
    showToast('「星海空灵音景已开启」', 2200);
  }
});

// ============================================================================
// Blender GLB/GLTF Model Integration (Auto-detect + Live Drag-and-Drop!)
// ============================================================================
const modelLoader = createModelLoader({
  whale,
  city,
  onStatus: (msg) => showToast(msg, 4200)
});

const glbModal = document.getElementById('glb-modal');
const glbModalDesc = document.getElementById('glb-modal-desc');
const glbFileInput = document.getElementById('glb-file-input');
const dropOverlay = document.getElementById('drop-overlay');

let pendingDropFile = null;
let selectedSlot = 'whale';

document.getElementById('btn-import-glb').addEventListener('click', () => {
  pendingDropFile = null;
  glbModalDesc.textContent = '选择要替换的场景槽位，挑选本地 .glb / .gltf 文件即可实时预览：';
  glbModal.classList.remove('hidden');
});

document.getElementById('glb-modal-close').addEventListener('click', () => {
  pendingDropFile = null;
  glbModal.classList.add('hidden');
});

document.querySelectorAll('.slot-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    selectedSlot = btn.dataset.slot;
    if (pendingDropFile) {
      const file = pendingDropFile;
      pendingDropFile = null;
      glbModal.classList.add('hidden');
      try {
        await modelLoader.loadFromFile(file, selectedSlot);
      } catch (err) {
        showToast(`导入失败：${err.message || '请确认文件为有效 .glb/.gltf'}`, 4000);
      }
    } else {
      glbFileInput.value = '';
      glbFileInput.click();
    }
  });
});

glbFileInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  glbModal.classList.add('hidden');
  try {
    await modelLoader.loadFromFile(file, selectedSlot);
  } catch (err) {
    showToast(`导入失败：${err.message || '请确认文件为有效 .glb/.gltf'}`, 4000);
  }
});

// Full-window drag-and-drop support for .glb / .gltf files
window.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropOverlay.classList.remove('hidden');
});

window.addEventListener('dragleave', (e) => {
  if (e.relatedTarget === null) {
    dropOverlay.classList.add('hidden');
  }
});

window.addEventListener('drop', (e) => {
  e.preventDefault();
  dropOverlay.classList.add('hidden');
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  if (!/\.(glb|gltf)$/i.test(file.name)) {
    showToast('请拖入 Blender 导出的 .glb 或 .gltf 模型文件', 3200);
    return;
  }
  pendingDropFile = file;
  glbModalDesc.textContent = `已捕获「${file.name}」，请选择要挂载的场景槽位：`;
  glbModal.classList.remove('hidden');
});

// ============================================================================
// Resize & Main Animation Loop
// ============================================================================
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  outlineEffect.setSize(w, h);
});

const clock = new THREE.Clock();
let simElapsed = 0;

// Deterministic Director's Cut timeline for 20-second vertical Douyin capture (?record=1)
const firedCues = new Set();
const CAM_KEYFRAMES = [
  { t: 0.0, pos: new THREE.Vector3(20.0, 12.2, 54.0), tar: new THREE.Vector3(-0.5, 3.2, 0.0) },
  { t: 4.0, pos: new THREE.Vector3(1.0, 12.8, 57.5), tar: new THREE.Vector3(-0.6, 3.4, 0.0) },
  { t: 7.8, pos: new THREE.Vector3(12.5, 9.4, 30.5), tar: new THREE.Vector3(3.2, 3.6, 0.2) },
  { t: 10.6, pos: new THREE.Vector3(-1.2, 10.2, 26.5), tar: new THREE.Vector3(-1.4, 3.6, 0.4) },
  { t: 13.2, pos: new THREE.Vector3(-9.5, 10.0, 31.0), tar: new THREE.Vector3(-1.0, 3.4, 0.3) },
  { t: 16.5, pos: new THREE.Vector3(14.5, 16.5, 44.0), tar: new THREE.Vector3(-0.3, 3.0, 0.0) },
  { t: 20.0, pos: new THREE.Vector3(0.5, 12.5, 58.5), tar: new THREE.Vector3(-0.6, 3.4, 0.0) }
];

// Virtual Mouse Cursor for Showcase Recording (?record=showcase) — 100% deterministic from simElapsed
let virtualCursorEl = null;
let virtualRingEl = null;
let virtualCursorX = window.innerWidth * 0.68;
let virtualCursorY = window.innerHeight * 0.62;

if (IS_SHOWCASE) {
  virtualRingEl = document.createElement('div');
  virtualRingEl.style.cssText = [
    'position:fixed',
    'left:0',
    'top:0',
    'width:56px',
    'height:56px',
    'border-radius:50%',
    'border:3px solid rgba(255,255,255,0.95)',
    'box-shadow:0 0 14px rgba(120,235,255,0.85), inset 0 0 10px rgba(255,235,160,0.65)',
    'pointer-events:none',
    'z-index:9998',
    'opacity:0',
    'transform:translate(-50%,-50%) scale(0.2)'
  ].join(';');
  document.body.appendChild(virtualRingEl);

  virtualCursorEl = document.createElement('div');
  virtualCursorEl.style.cssText = [
    'position:fixed',
    'left:0',
    'top:0',
    'width:34px',
    'height:34px',
    'pointer-events:none',
    'z-index:9999',
    'filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45))',
    'transform-origin:4px 3px'
  ].join(';');
  virtualCursorEl.innerHTML = `
    <svg width="34" height="34" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 3L5 22.5L10.2 17.6L14.2 25L17.4 23.3L13.4 16L20.8 15.8L5 3Z"
        fill="#161822" stroke="#FFFFFF" stroke-width="2.1" stroke-linejoin="round"/>
    </svg>
  `;
  document.body.appendChild(virtualCursorEl);
}

// Each click event has a 3D world target projected live to 2D screen coordinates!
const SHOWCASE_CLICKS = [
  { t: 1.6,  world: new THREE.Vector3(1.8, 2.6, 2.2) },      // Whale back (spout + lighthouse)
  { t: 4.3,  world: new THREE.Vector3(-4.3, 6.2, -0.4) },    // Observatory dome
  { t: 5.5,  world: new THREE.Vector3(-3.3, 3.2, 1.7) },     // Waterfall
  { t: 8.1,  world: new THREE.Vector3(-1.55, 5.85, -0.48) }, // Rooftop Cat「煤球」
  { t: 11.7, world: new THREE.Vector3(-0.68, 2.2, 3.85) },   // Fisherman「老诺亚」
  { t: 15.2, world: new THREE.Vector3(4.1, 4.5, 1.1) },      // Windmill & Kite Youth
  { t: 18.0, world: new THREE.Vector3(1.35, 3.9, 0.15) },    // Lantern Keeper (Twilight)
  { t: 19.4, world: new THREE.Vector3(4.4, 0.0, 6.8) },      // Ocean (Ripple & Jellyfish)
  { t: 21.4, world: new THREE.Vector3(0.4, 2.8, 1.4) }       // Whale / Festival Finale (Aurora)
];

function projectWorldToScreen(worldVec) {
  const v = worldVec.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * window.innerWidth,
    y: (-v.y * 0.5 + 0.5) * window.innerHeight
  };
}

function updateVirtualCursor(t) {
  if (!virtualCursorEl || !virtualRingEl) return;

  // Compute camera matrices fresh before projecting
  camera.updateMatrixWorld();

  // Determine where cursor should be: glide smoothly to upcoming click target 0.85s before click,
  // hold briefly on target for 0.35s after click, then drift naturally toward next target.
  const restStart = { x: window.innerWidth * 0.72, y: window.innerHeight * 0.68 };
  const restEnd = { x: window.innerWidth * 0.82, y: window.innerHeight * 0.76 };

  let targetX = restEnd.x;
  let targetY = restEnd.y;
  let clickPress = 0; // 0..1 press scale
  let activeRing = null;

  // Check if we are in a click press or ripple window
  for (const c of SHOWCASE_CLICKS) {
    const dtClick = t - c.t;
    if (dtClick >= -0.06 && dtClick <= 0.16) {
      clickPress = Math.sin(((dtClick + 0.06) / 0.22) * Math.PI);
    }
    if (dtClick >= 0.0 && dtClick <= 0.55) {
      const sp = projectWorldToScreen(c.world);
      activeRing = { x: sp.x, y: sp.y, p: dtClick / 0.55 };
    }
  }

  // Smooth piecewise cursor path between projected click positions
  const moveLead = 0.85;
  const holdAfter = 0.32;

  let prevPos = restStart;
  let prevEndT = 0.3;
  let resolved = false;

  for (let i = 0; i < SHOWCASE_CLICKS.length; i++) {
    const c = SHOWCASE_CLICKS[i];
    const cScreen = projectWorldToScreen(c.world);
    const moveStart = Math.max(prevEndT, c.t - moveLead);

    if (t < moveStart) {
      targetX = prevPos.x;
      targetY = prevPos.y;
      resolved = true;
      break;
    }
    if (t <= c.t) {
      const raw = Math.min(1, Math.max(0, (t - moveStart) / Math.max(0.01, c.t - moveStart)));
      const ease = raw * raw * raw * (raw * (raw * 6 - 15) + 10);
      // Slight natural arc curve while moving mouse
      const arcY = -Math.sin(raw * Math.PI) * 18;
      targetX = THREE.MathUtils.lerp(prevPos.x, cScreen.x, ease);
      targetY = THREE.MathUtils.lerp(prevPos.y, cScreen.y, ease) + arcY;
      resolved = true;
      break;
    }
    if (t <= c.t + holdAfter) {
      targetX = cScreen.x;
      targetY = cScreen.y;
      resolved = true;
      break;
    }

    prevPos = cScreen;
    prevEndT = c.t + holdAfter;
  }

  if (!resolved) {
    const raw = Math.min(1, Math.max(0, (t - prevEndT) / 1.4));
    const ease = raw * raw * (3 - 2 * raw);
    targetX = THREE.MathUtils.lerp(prevPos.x, restEnd.x, ease);
    targetY = THREE.MathUtils.lerp(prevPos.y, restEnd.y, ease);
  }

  virtualCursorX = THREE.MathUtils.clamp(targetX, 18, window.innerWidth - 24);
  virtualCursorY = THREE.MathUtils.clamp(targetY, 18, window.innerHeight - 24);

  const scale = 1.0 - clickPress * 0.22;
  virtualCursorEl.style.transform = `translate(${virtualCursorX - 5}px, ${virtualCursorY - 3}px) scale(${scale.toFixed(3)})`;

  if (activeRing) {
    const easeOut = 1 - Math.pow(1 - activeRing.p, 3);
    const rScale = 0.25 + easeOut * 1.35;
    const rOpacity = (1 - activeRing.p) * 0.95;
    virtualRingEl.style.opacity = rOpacity.toFixed(3);
    virtualRingEl.style.transform = `translate(${activeRing.x}px, ${activeRing.y}px) translate(-50%, -50%) scale(${rScale.toFixed(3)})`;
  } else {
    virtualRingEl.style.opacity = '0';
  }
}

// One-shot continuous camera fly-through (一镜到底 — zero jump cuts, silky zoom-ins & pullbacks!)
const SHOWCASE_KEYFRAMES = [
  { t: 0.0,  pos: new THREE.Vector3(6.5, 10.4, 29.0),  tar: new THREE.Vector3(0.0, 3.3, 0.2) },
  { t: 3.0,  pos: new THREE.Vector3(2.8, 9.4, 24.5),   tar: new THREE.Vector3(0.0, 3.5, 0.2) },
  // Smooth push-in glide to Observatory Dome & Waterfall
  { t: 4.4,  pos: new THREE.Vector3(-2.2, 6.8, 10.6),  tar: new THREE.Vector3(-3.9, 5.1, 0.1) },
  { t: 6.8,  pos: new THREE.Vector3(-1.4, 7.2, 9.6),   tar: new THREE.Vector3(-3.6, 4.9, 0.3) },
  // Smooth zoom-in glide right up to Rooftop Astral Cat「煤球」
  { t: 8.0,  pos: new THREE.Vector3(-0.1, 7.2, 4.8),   tar: new THREE.Vector3(-1.55, 5.68, -0.48) },
  { t: 10.4, pos: new THREE.Vector3(-0.8, 7.0, 4.3),   tar: new THREE.Vector3(-1.55, 5.72, -0.48) },
  // Smooth swoop down to Fisherman「老诺亚」& Rowboat on front dock
  { t: 11.8, pos: new THREE.Vector3(1.8, 3.7, 9.6),    tar: new THREE.Vector3(-0.65, 2.0, 4.2) },
  { t: 14.0, pos: new THREE.Vector3(0.5, 4.0, 9.0),    tar: new THREE.Vector3(-0.5, 2.2, 4.4) },
  // Smooth pan & climb across bridge to Windmill & Kite Youth
  { t: 15.4, pos: new THREE.Vector3(3.4, 6.5, 10.8),   tar: new THREE.Vector3(3.3, 4.4, 0.4) },
  { t: 17.6, pos: new THREE.Vector3(4.8, 6.8, 10.4),   tar: new THREE.Vector3(3.5, 4.5, 0.4) },
  // Smooth pullback orbit for Twilight Golden Sea + Lantern Keeper & Jellyfish
  { t: 19.2, pos: new THREE.Vector3(8.8, 6.8, 16.5),   tar: new THREE.Vector3(0.8, 3.5, 0.8) },
  // Smooth grand crane pullback into Aurora Starry Night Finale
  { t: 21.6, pos: new THREE.Vector3(5.0, 10.8, 26.5),  tar: new THREE.Vector3(0.0, 3.4, 0.0) },
  { t: 26.5, pos: new THREE.Vector3(-4.5, 10.0, 30.5), tar: new THREE.Vector3(0.0, 3.3, 0.0) }
];

function applyShowcaseFrame(t) {
  controls.autoRotate = false;
  for (let i = 0; i < SHOWCASE_KEYFRAMES.length - 1; i++) {
    const a = SHOWCASE_KEYFRAMES[i];
    const b = SHOWCASE_KEYFRAMES[i + 1];
    if (t >= a.t && t <= b.t) {
      const raw = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
      // Quintic smootherstep for ultra-silky continuous camera acceleration/deceleration
      const ease = raw * raw * raw * (raw * (raw * 6 - 15) + 10);
      camera.position.lerpVectors(a.pos, b.pos, ease);
      controls.target.lerpVectors(a.tar, b.tar, ease);
      break;
    }
  }

  const cue = (key, time, fn) => {
    if (t >= time && !firedCues.has(key)) {
      firedCues.add(key);
      fn();
    }
  };

  cue('sc_intro', 0.25, () => {
    showToast('星海漂流城 · 绘本卡通版 · 一镜到底全交互演示', 2400);
  });
  cue('sc_whale', 1.6, () => {
    whale.triggerSpout();
    city.triggerLighthouse();
    recordDiscovery('whale');
    recordDiscovery('lighthouse');
    showToast('🐳 巨鲸喷泉 & 🗼 领航灯塔', 1800);
  });
  cue('sc_observatory', 4.3, () => {
    city.triggerObservatory();
    spawnClickRing(new THREE.Vector3(-4.3, 6.2, -0.4), '#7ef7ff');
    recordDiscovery('observatory');
    showToast('🔭 星仪天文台 · 穹顶展开与全息星图', 1400);
  });
  cue('sc_waterfall', 5.5, () => {
    city.triggerWaterfall();
    spawnClickRing(new THREE.Vector3(-3.3, 3.2, 1.7), '#7ef7ff');
    recordDiscovery('waterfall');
    showToast('🌊 星汐瀑布奔涌现虹', 1400);
  });
  cue('sc_cat', 8.1, () => {
    characters.triggerCat();
    spawnClickRing(new THREE.Vector3(-1.55, 5.9, -0.48), '#ffd978');
    recordDiscovery('cat');
    showToast('🐱 屋檐星猫「煤球」伸懒腰抖落星尘音符', 2300);
  });
  cue('sc_fisherman', 11.7, () => {
    characters.triggerFisherman();
    dioramaProps.triggerRowboat();
    ocean.addRipple(-0.8, 5.2, t);
    spawnClickRing(new THREE.Vector3(-0.68, 2.3, 3.85), '#7ef7ff');
    recordDiscovery('fisherman');
    showToast('🎣 老诺亚挥竿 · 星锦鲤跃海 & 小木船轻摇', 2300);
  });
  cue('sc_windmill_kite', 15.2, () => {
    city.triggerWindmill();
    characters.triggerKiteYouth();
    spawnClickRing(new THREE.Vector3(4.1, 4.6, 1.1), '#ffd978');
    recordDiscovery('windmill');
    recordDiscovery('kiteYouth');
    showToast('🌬️ 采风磨坊加速 & 🪁 星纱蝠鲼风筝翻滚', 2300);
  });
  cue('sc_twilight', 18.0, () => {
    sky.setMood('twilight');
    document.body.classList.remove('mood-dawn');
    characters.triggerKeeper();
    spawnClickRing(new THREE.Vector3(1.35, 3.9, 0.15), '#ffd978');
    recordDiscovery('keeper');
    showToast('🌅 暮光金海 · 提灯守夜人许愿', 1800);
  });
  cue('sc_ocean_jelly', 19.4, () => {
    ocean.addRipple(-3.6, 7.0, t);
    ocean.addRipple(4.4, 6.8, t);
    characters.summonJellyfishAt(-3.6, 7.0);
    characters.summonJellyfishAt(4.4, 6.8);
    recordDiscovery('ocean');
    showToast('💧 镜海涟漪 · 唤醒深海伴游水母', 1800);
  });
  cue('sc_aurora_finale', 21.4, () => {
    sky.setMood('aurora');
    document.body.classList.remove('mood-dawn');
    festivalTimer = 6.0;
    whale.triggerSpout();
    city.triggerLanternWave();
    ocean.addRipple(-7.5, 6.8, t);
    ocean.addRipple(7.8, 6.5, t);
    showToast('✨ 极光星夜 · 孔明灯升空与星海盛典 ✨', 4400);
  });

  // Update deterministic virtual mouse cursor & click ripple after camera position is updated
  camera.lookAt(controls.target);
  updateVirtualCursor(t);
}

function applyDirectorFrame(t) {
  if (IS_SHOWCASE) {
    applyShowcaseFrame(t);
    return;
  }
  controls.autoRotate = false;
  // Find active camera keyframe segment with cubic smoothstep easing
  for (let i = 0; i < CAM_KEYFRAMES.length - 1; i++) {
    const a = CAM_KEYFRAMES[i];
    const b = CAM_KEYFRAMES[i + 1];
    if (t >= a.t && t <= b.t) {
      const raw = (t - a.t) / (b.t - a.t);
      const ease = raw * raw * (3 - 2 * raw);
      camera.position.lerpVectors(a.pos, b.pos, ease);
      controls.target.lerpVectors(a.tar, b.tar, ease);
      break;
    }
  }

  // Choreographed story cues
  const cue = (key, time, fn) => {
    if (t >= time && !firedCues.has(key)) {
      firedCues.add(key);
      fn();
    }
  };

  cue('intro', 0.3, () => {
    showToast('纯代码实时渲染的星海微缩世界', 3200);
  });
  cue('whaleSpout1', 4.1, () => {
    whale.triggerSpout();
    city.triggerLighthouse();
    showToast('巨鲸长鸣 · 星尘漫天', 3200);
  });
  cue('lanterns1', 5.4, () => {
    city.triggerLanternWave();
  });
  cue('villageWonders', 8.2, () => {
    city.triggerObservatory();
    city.triggerWaterfall();
    city.triggerWindmill();
    characters.triggerFisherman();
    characters.triggerKiteYouth();
    characters.triggerCat();
    showToast('星图苏醒 · 瀑布现虹 · 锦鲤跃海', 3800);
  });
  cue('ripples1', 10.2, () => {
    ocean.addRipple(-6.5, 8.2, t);
    ocean.addRipple(4.2, 9.5, t);
  });
  cue('twilightMood', 13.0, () => {
    sky.setMood('twilight');
    ocean.addRipple(8.5, 6.8, t);
    ocean.addRipple(-2.5, 11.0, t);
    characters.triggerKeeper();
    showToast('光影流转 · 暮光金海', 3000);
  });
  cue('festivalFinale', 16.4, () => {
    sky.setMood('aurora');
    festivalTimer = 6.0;
    whale.triggerSpout();
    city.triggerLanternWave();
    ocean.addRipple(-9.0, 6.5, t);
    ocean.addRipple(9.5, 7.2, t);
    showToast('星海共鸣 · 极光盛典', 4000);
  });
}

function stepAndRender(dt) {
  simElapsed += dt;
  const elapsed = simElapsed;

  if (IS_RECORD) {
    applyDirectorFrame(elapsed);
  }

  if (IS_RECORD || IS_HUMAN) {
    if (festivalToastAtSim > 0 && elapsed >= festivalToastAtSim) {
      festivalToastAtSim = -1;
      showToast('✨ 全城奇观唤醒！「星海共鸣」极光盛典开启 ✨', 4800);
    }
    if (toastHideAtSim > 0 && elapsed >= toastHideAtSim) {
      toastEl.classList.add('hidden');
      toastHideAtSim = -1;
    }
  }

  if (festivalTimer > 0) {
    festivalTimer = Math.max(0, festivalTimer - dt);
  }
  const festivalBoost = festivalTimer > 0 ? Math.min(1, festivalTimer / 2.0) : 0;

  if (camTransition && (!IS_RECORD || IS_HUMAN)) {
    camTransition.t = Math.min(1, camTransition.t + dt * (IS_HUMAN ? 1.7 : 0.85));
    const ease = 1 - Math.pow(1 - camTransition.t, 3);
    camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, ease);
    controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, ease);
    if (camTransition.t >= 1) camTransition = null;
  }

  controls.update();

  const mood = sky.getMood();
  const lerpRate = Math.min(1, dt * 2.8);
  scene.fog.color.lerp(mood.fogColor, lerpRate);
  scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, mood.fogDensity, lerpRate);
  scene.environmentIntensity = THREE.MathUtils.lerp(
    scene.environmentIntensity,
    mood.envIntensity ?? 0.52,
    lerpRate
  );
  ambientLight.color.lerp(mood.ambientColor, lerpRate);
  ambientLight.groundColor.lerp(mood.groundColor ?? new THREE.Color('#2d466e'), lerpRate);
  ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, mood.ambientIntensity, lerpRate);
  moonLight.color.lerp(mood.sunColor, lerpRate);
  moonLight.intensity = THREE.MathUtils.lerp(moonLight.intensity, mood.sunIntensity ?? 1.15, lerpRate);
  townFrontKey.color.lerp(mood.frontKeyColor ?? new THREE.Color('#ffe6c2'), lerpRate);
  townFrontKey.intensity = THREE.MathUtils.lerp(townFrontKey.intensity, mood.frontKeyIntensity ?? 1.55, lerpRate);
  rimFillLight.intensity = THREE.MathUtils.lerp(rimFillLight.intensity, mood.rimFillIntensity ?? 0.65, lerpRate);
  const villageScale = mood.villageLightScale ?? 1.0;
  for (const v of villageLights) {
    v.light.intensity = THREE.MathUtils.lerp(v.light.intensity, v.base * villageScale, lerpRate);
  }

  sky.update(elapsed, dt, festivalBoost);
  whale.update(elapsed, dt, festivalBoost, mood.oceanGlow ?? 1.0);
  ocean.update(elapsed, dt, mood, whale.getGlowBoost(), festivalBoost);
  city.update(elapsed, dt, festivalBoost, mood.lanternsVisible !== false);
  dioramaProps.update(elapsed, dt);
  characters.update(elapsed, dt, festivalBoost);
  modelLoader.update(dt);

  for (let i = clickRings.length - 1; i >= 0; i--) {
    const r = clickRings[i];
    r.age += dt;
    if (r.age >= r.maxAge) {
      scene.remove(r.mesh);
      r.mesh.material.dispose();
      clickRings.splice(i, 1);
      continue;
    }
    const p = r.age / r.maxAge;
    const ease = 1 - Math.pow(1 - p, 3);
    r.mesh.scale.setScalar(1 + ease * 4.5);
    r.mesh.lookAt(camera.position);
    r.mesh.material.opacity = (1 - p) * 0.85;
  }

  if (IS_HUMAN && typeof window.__tickHumanOverlay === 'function') {
    window.__tickHumanOverlay(dt);
  }

  outlineEffect.render(scene, camera);
}

// ============================================================================
// Realistic Multi-State Human Cursor Overlay & Live Target Locator (?record=human)
// ============================================================================
if (IS_HUMAN) {
  const CURSOR_SVGS = {
    arrow: {
      hotX: 4,
      hotY: 3,
      html: `<svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4.5 2.6L4.5 21.8L9.5 17.0L13.2 24.4L16.3 22.8L12.6 15.5L19.8 15.3L4.5 2.6Z"
          fill="#141720" stroke="#FFFFFF" stroke-width="2.0" stroke-linejoin="round"/>
      </svg>`
    },
    pointer: {
      hotX: 10,
      hotY: 3,
      html: `<svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10.2 3.2C10.2 2.1 11.8 2.1 11.8 3.2V11.2C12.5 10.6 13.9 10.7 14.3 11.7C15.1 11.1 16.5 11.3 16.9 12.3C17.7 11.9 19.1 12.3 19.3 13.5L19.6 17.5C19.8 20.6 17.6 23.4 14.4 23.8L12.1 24.0C9.7 24.1 7.6 22.8 6.6 20.6L4.6 16.2C4.0 15.0 5.3 13.8 6.5 14.5L8.6 16.0V3.2H10.2Z"
          fill="#FFFFFF" stroke="#141720" stroke-width="1.85" stroke-linejoin="round"/>
      </svg>`
    },
    grabbing: {
      hotX: 13,
      hotY: 13,
      html: `<svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M7.8 11.2C7.8 9.9 9.5 9.9 9.7 11.0V9.6C9.7 8.4 11.5 8.4 11.7 9.6V9.2C11.7 8.0 13.5 8.0 13.7 9.2V9.8C13.9 8.7 15.6 8.9 15.6 10.1V13.8L16.3 13.2C17.2 12.5 18.4 13.4 17.9 14.5L16.2 18.8C15.4 20.8 13.5 22.1 11.3 22.1H10.1C7.6 22.1 5.7 20.2 5.7 17.7V13.5C5.7 12.3 7.4 12.0 7.8 13.0V11.2Z"
          fill="#FFFFFF" stroke="#141720" stroke-width="1.85" stroke-linejoin="round"/>
      </svg>`
    }
  };

  const cursorRoot = document.createElement('div');
  cursorRoot.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;';
  document.body.appendChild(cursorRoot);

  const dragHaloEl = document.createElement('div');
  dragHaloEl.style.cssText = [
    'position:absolute',
    'left:0',
    'top:0',
    'width:40px',
    'height:40px',
    'border-radius:50%',
    'background:radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(126,238,255,0.12) 60%, rgba(126,238,255,0) 100%)',
    'border:1.5px solid rgba(255,255,255,0.45)',
    'opacity:0',
    'transform:translate(-50%,-50%) scale(0.7)',
    'transition:opacity 0.12s ease'
  ].join(';');
  cursorRoot.appendChild(dragHaloEl);

  const cursorIconEl = document.createElement('div');
  cursorIconEl.style.cssText = [
    'position:absolute',
    'left:0',
    'top:0',
    'width:28px',
    'height:28px',
    'filter:drop-shadow(0 2.5px 5px rgba(0,0,0,0.48))'
  ].join(';');
  cursorIconEl.innerHTML = CURSOR_SVGS.arrow.html;
  cursorRoot.appendChild(cursorIconEl);

  let curShape = 'arrow';
  const uiRipples = [];

  window.__setHumanCursor = (x, y, { dragging = false, pressing = false } = {}) => {
    updateHoverTooltip(x, y, dragging);
    let nextShape = 'arrow';
    if (dragging) {
      nextShape = 'grabbing';
    } else {
      const topEl = document.elementFromPoint(x, y);
      if (topEl && topEl.closest('.dock-btn, .slot-btn')) {
        nextShape = 'pointer';
      } else {
        const hit = findInteractiveHit(x, y);
        const id = hit?.object?.userData?.interactiveId;
        if (id && !(id === 'ocean' && y < window.innerHeight * 0.58)) {
          nextShape = 'pointer';
        }
      }
    }

    if (nextShape !== curShape) {
      curShape = nextShape;
      cursorIconEl.innerHTML = CURSOR_SVGS[curShape].html;
    }

    const spec = CURSOR_SVGS[curShape];
    const scale = pressing ? 0.88 : dragging ? 0.94 : 1.0;
    cursorIconEl.style.transformOrigin = `${spec.hotX}px ${spec.hotY}px`;
    cursorIconEl.style.transform = `translate(${(x - spec.hotX).toFixed(1)}px, ${(y - spec.hotY).toFixed(1)}px) scale(${scale})`;

    if (dragging) {
      dragHaloEl.style.opacity = '1';
      dragHaloEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(1)`;
    } else {
      dragHaloEl.style.opacity = '0';
    }
  };

  window.__spawnCursorRipple = (x, y, color = 'rgba(255, 244, 204, 0.92)') => {
    const el = document.createElement('div');
    el.style.cssText = [
      'position:absolute',
      `left:${x.toFixed(1)}px`,
      `top:${y.toFixed(1)}px`,
      'width:44px',
      'height:44px',
      'border-radius:50%',
      `border:2.2px solid ${color}`,
      'box-shadow:0 0 12px rgba(120,232,255,0.65)',
      'transform:translate(-50%,-50%) scale(0.22)',
      'opacity:0.95'
    ].join(';');
    cursorRoot.appendChild(el);
    uiRipples.push({ el, age: 0, maxAge: 0.36 });
  };

  window.__tickHumanOverlay = (dt) => {
    for (let i = uiRipples.length - 1; i >= 0; i--) {
      const r = uiRipples[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.el.remove();
        uiRipples.splice(i, 1);
        continue;
      }
      const p = r.age / r.maxAge;
      const ease = 1 - Math.pow(1 - p, 3);
      r.el.style.transform = `translate(-50%,-50%) scale(${(0.22 + ease * 1.08).toFixed(3)})`;
      r.el.style.opacity = ((1 - p) * 0.92).toFixed(3);
    }
  };

  window.__getTargetScreenPos = (spec) => {
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();

    if (spec.dom) {
      const el = document.querySelector(spec.dom);
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return {
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.5,
        kind: 'dom'
      };
    }

    const id = spec.wonder;
    const worldPt = new THREE.Vector3();
    if (id === 'whale') {
      worldPt.copy(whale.root.localToWorld(new THREE.Vector3(6.2, 1.85, 1.85)));
    } else if (id === 'observatory') {
      worldPt.copy(whale.cityAnchor.localToWorld(new THREE.Vector3(-4.3, 6.0, -0.2)));
    } else if (id === 'waterfall') {
      worldPt.copy(whale.cityAnchor.localToWorld(new THREE.Vector3(-3.4, 2.55, 2.35)));
    } else if (id === 'cat') {
      worldPt.copy(whale.cityAnchor.localToWorld(new THREE.Vector3(-1.55, city.catHouseRidgeY + 0.24, -0.48)));
    } else if (id === 'fisherman') {
      worldPt.copy(whale.cityAnchor.localToWorld(new THREE.Vector3(-0.68, 2.15, 3.85)));
    } else if (id === 'windmill') {
      worldPt.copy(whale.cityAnchor.localToWorld(new THREE.Vector3(4.7, 5.05, 0.05)));
    } else if (id === 'kiteYouth') {
      worldPt.copy(whale.cityAnchor.localToWorld(new THREE.Vector3(4.22, 4.45, 1.15)));
    } else if (id === 'keeper') {
      worldPt.copy(whale.cityAnchor.localToWorld(new THREE.Vector3(1.35, 4.1, 0.15)));
    } else if (id === 'lighthouse') {
      worldPt.copy(whale.cityAnchor.localToWorld(new THREE.Vector3(7.35, 4.3, 0.05)));
    } else if (id === 'ocean') {
      worldPt.set(spec.wx ?? 3.6, 0.0, spec.wz ?? 9.2);
    }

    const proj = worldPt.clone().project(camera);
    let sx =
      spec.screenX !== undefined
        ? spec.screenX
        : THREE.MathUtils.clamp((proj.x * 0.5 + 0.5) * window.innerWidth, 40, window.innerWidth - 40);
    let sy =
      spec.screenY !== undefined
        ? spec.screenY
        : THREE.MathUtils.clamp((-proj.y * 0.5 + 0.5) * window.innerHeight, 50, window.innerHeight - 95);

    // Spiral verify within 64px so raycast is 100% guaranteed to hit the intended wonder!
    const directHit = findInteractiveHit(sx, sy);
    if (directHit?.object?.userData?.interactiveId === id) {
      return { x: sx, y: sy, hitId: id };
    }
    for (let r = 5; r <= 68; r += 6) {
      const steps = 12;
      for (let k = 0; k < steps; k++) {
        const ang = (k / steps) * Math.PI * 2;
        const tx = sx + Math.cos(ang) * r;
        const ty = sy + Math.sin(ang) * r;
        if (tx < 30 || tx > window.innerWidth - 30 || ty < 40 || ty > window.innerHeight - 92) continue;
        const h = findInteractiveHit(tx, ty);
        if (h?.object?.userData?.interactiveId === id) {
          return { x: tx, y: ty, hitId: id };
        }
      }
    }
    return { x: sx, y: sy, hitId: directHit?.object?.userData?.interactiveId || null };
  };

  window.__getDiscoveryCount = () => discoveredWonders.size;
}

if (IS_RECORD || IS_HUMAN) {
  // Expose deterministic stepping hook for zero-drop Douyin video renderer
  window.__stepFrame = (dt) => stepAndRender(dt);
  stepAndRender(1 / 60);
} else {
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    stepAndRender(dt);
  }
  animate();
}
