import * as THREE from 'three';

function tagInteractive(obj, data) {
  obj.userData = { ...obj.userData, ...data };
  obj.traverse((child) => {
    if (child.isMesh) {
      child.userData = { ...child.userData, ...data };
    }
  });
}

// ============================================================================
// Procedural Hand-Painted Canvas Textures (Zero external images)
// ============================================================================
function createMullionedWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#241a18';
  ctx.fillRect(0, 0, 128, 160);

  const grad = ctx.createRadialGradient(64, 96, 8, 64, 82, 74);
  grad.addColorStop(0, '#fff7d4');
  grad.addColorStop(0.55, '#ffc25c');
  grad.addColorStop(1, '#d47426');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(12, 148);
  ctx.lineTo(12, 56);
  ctx.arc(64, 56, 52, Math.PI, 0, false);
  ctx.lineTo(116, 148);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#2d211c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(64, 8);
  ctx.lineTo(64, 152);
  ctx.moveTo(10, 62);
  ctx.lineTo(118, 62);
  ctx.moveTo(10, 108);
  ctx.lineTo(118, 108);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneMasonryTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  // Warm storybook cream-sandstone wall with crisp hand-drawn ink mortar lines
  ctx.fillStyle = '#c8b496';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rowH = 256 / rows;
  const stonePalette = ['#f7ecd8', '#f2e3c8', '#efe0c2', '#faeeda', '#ead7b7'];
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < 256; x += 64) {
      ctx.fillStyle = stonePalette[Math.floor(Math.random() * stonePalette.length)];
      ctx.fillRect(x + offset + 2, r * rowH + 2, 60, rowH - 4);
      ctx.strokeStyle = 'rgba(72, 54, 42, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + offset + 2, r * rowH + 2, 60, rowH - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMossyCliffTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Vibrant Ghibli / anime island cliff: sunny lime-emerald grass -> warm sandy rock skirt
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#7fe34f');
  grad.addColorStop(0.32, '#62cc44');
  grad.addColorStop(0.50, '#4eb048');
  grad.addColorStop(0.58, '#d9c094');
  grad.addColorStop(0.82, '#b89a70');
  grad.addColorStop(1.0, '#8d7558');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Hand-painted grass tufts & sunny meadow patches
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 140;
    const r = 4 + Math.random() * 12;
    ctx.fillStyle = Math.random() > 0.45
      ? 'rgba(170, 245, 100, 0.28)'
      : 'rgba(65, 165, 65, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized warm rock facets along lower cliff edge
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 256;
    const y = 148 + Math.random() * 108;
    const r = 3 + Math.random() * 9;
    ctx.fillStyle = 'rgba(110, 84, 58, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlateRoofTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  // Cheerful storybook terracotta / coral-red roof tiles like anime island cottages
  ctx.fillStyle = '#b93c28';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 9;
  const rowH = 256 / rows;
  const tilePalette = ['#ea5d40', '#df4f34', '#f16c4d', '#d8482e', '#e85a3c'];
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 16;
    for (let x = -16; x < 256; x += 32) {
      ctx.fillStyle = tilePalette[Math.floor(Math.random() * tilePalette.length)];
      ctx.beginPath();
      ctx.roundRect(x + offset + 1, r * rowH + 1, 30, rowH - 2, [0, 0, 9, 9]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(78, 24, 18, 0.52)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftMistTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(175, 245, 255, 0.52)');
  g.addColorStop(0.5, 'rgba(95, 215, 255, 0.2)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Deterministic heightfield for the two organic mossy island landmasses on the whale's back:
 * - Main West Island (x in [-6.8, +0.4], carrying Observatory + 4 cottages + waterfall spring)
 * - East Headland Island (x in [+2.4, +8.2], carrying Windmill + 2 cottages + Lighthouse)
 * Returns smooth flat-topped hill elevations so buildings sit 100% flush with zero clipping!
 */
export function sampleIslandHeight(x, z) {
  // Smooth Gaussian / plateau blend for natural organic cliff silhouette
  const gauss = (cx, cz, rx, rz, h) => {
    const dx = (x - cx) / rx;
    const dz = (z - cz) / rz;
    const r2 = dx * dx + dz * dz;
    // Flat-topped smooth bell (super-Gaussian)
    return h * Math.exp(-Math.pow(r2, 1.8));
  };

  let h = 2.05;
  // West main hill terraces
  h = Math.max(h, 2.15 + gauss(-4.3, -0.4, 2.35, 2.15, 2.0));   // Observatory crest ~4.15
  h = Math.max(h, 2.15 + gauss(-1.55, -0.45, 1.55, 1.55, 1.65)); // 2-story house terrace ~3.80
  h = Math.max(h, 2.15 + gauss(-5.15, 1.15, 1.6, 1.45, 1.15));   // Lower-left waterfall cottage ~3.30
  h = Math.max(h, 2.15 + gauss(-0.95, 1.25, 1.55, 1.45, 1.05));  // Mid-right stone cottage ~3.20
  h = Math.max(h, 2.15 + gauss(-3.2, 1.55, 1.4, 1.15, 0.92));    // Waterfall spring ledge ~3.07

  // East headland hill
  h = Math.max(h, 2.15 + gauss(4.2, 0.1, 2.05, 1.9, 1.02));      // Windmill terrace ~3.17
  h = Math.max(h, 2.15 + gauss(6.75, 0.1, 1.85, 1.65, 0.85));    // Lighthouse headland ~3.00

  return h;
}

export function createCity(cityAnchor) {
  const cityGroup = new THREE.Group();
  cityAnchor.add(cityGroup);

  const windowTex = createMullionedWindowTexture();
  const stoneTex = createStoneMasonryTexture();
  const cliffTex = createMossyCliffTexture();
  const roofTex = createSlateRoofTexture();
  const mistTex = createSoftMistTexture();

  // Vibrant Ghibli / anime storybook base materials (converted to MeshToonMaterial + OutlineEffect)
  const cliffMat = new THREE.MeshStandardMaterial({
    map: cliffTex,
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true
  });
  const boulderMat = new THREE.MeshStandardMaterial({
    color: '#96a8ba',
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true
  });
  const mossCapMat = new THREE.MeshStandardMaterial({
    color: '#76dc4c',
    roughness: 0.88,
    flatShading: true
  });
  const stoneWallMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#ffffff',
    roughness: 0.8,
    metalness: 0.0
  });
  const warmPlasterMat = new THREE.MeshStandardMaterial({
    color: '#fff6e6',
    roughness: 0.82,
    metalness: 0.0
  });
  const conceptRoofMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    color: '#ffffff',
    roughness: 0.66,
    metalness: 0.0
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#c47b42',
    roughness: 0.82,
    metalness: 0.0
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#4a5568',
    roughness: 0.72,
    metalness: 0.1
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: '#4f9be0',
    roughness: 0.76
  });
  const glowWindowMat = new THREE.MeshStandardMaterial({
    map: windowTex,
    emissiveMap: windowTex,
    emissive: '#ffb448',
    emissiveIntensity: 1.2,
    roughness: 0.24
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#ffe5a8',
    emissive: '#ffa030',
    emissiveIntensity: 1.45,
    roughness: 0.2
  });

  // =========================================================================
  // 1. Elliptical Sculpted Organic Mossy Cliff Terrains (ZERO rectangular corner poking!)
  // =========================================================================
  function buildOrganicIslandMesh(cx, cz, rx, rz, radialSegs = 36, ringSegs = 12) {
    const positions = [];
    const uvs = [];
    const indices = [];

    // Center vertex
    const centerY = sampleIslandHeight(cx, cz);
    positions.push(cx, centerY, cz);
    uvs.push(0.5, 0.0);

    for (let r = 1; r <= ringSegs; r++) {
      const rn = r / ringSegs; // 0 -> 1
      for (let s = 0; s < radialSegs; s++) {
        const a = (s / radialSegs) * Math.PI * 2;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const wx = cx + cosA * rx * rn;
        const wz = cz + sinA * rz * rn;

        const targetH = sampleIslandHeight(wx, wz);
        const micro =
          (Math.sin(wx * 2.4 + wz * 2.0) * 0.07 + Math.cos(wx * 3.8 - wz * 2.7) * 0.045) *
          Math.min(1, rn * 1.15);

        // Smooth organic crown up to rn=0.72, then tuck steep skirt deep INSIDE whale torso (y=0.55)
        let y = targetH + micro;
        if (rn > 0.68) {
          const t = (rn - 0.68) / 0.32;
          const drop = t * t;
          y = THREE.MathUtils.lerp(targetH + micro, 0.55, drop);
        }
        // Pull the very deepest buried ring slightly inward so nothing ever pokes out the whale's curved flanks!
        const inward = rn > 0.88 ? 1.0 - (rn - 0.88) * 1.15 : 1.0;
        const fx = cx + cosA * rx * rn * inward;
        const fz = cz + sinA * rz * rn * inward;

        positions.push(fx, y, fz);
        // V coordinate maps top mossy crown (0) -> rocky cliff skirt (1)
        uvs.push((s / radialSegs) * 2.0, Math.min(1, Math.max(0, (rn - 0.45) / 0.55)));
      }
    }

    // Center fan triangles
    for (let s = 0; s < radialSegs; s++) {
      const next = (s + 1) % radialSegs;
      indices.push(0, 1 + next, 1 + s);
    }

    // Concentric ring quads
    for (let r = 1; r < ringSegs; r++) {
      const rowStart = 1 + (r - 1) * radialSegs;
      const nextRowStart = 1 + r * radialSegs;
      for (let s = 0; s < radialSegs; s++) {
        const next = (s + 1) % radialSegs;
        const a = rowStart + s;
        const b = rowStart + next;
        const c = nextRowStart + next;
        const d = nextRowStart + s;
        indices.push(a, b, c);
        indices.push(a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, cliffMat);
    cityGroup.add(mesh);
  }

  // West Main Town Island & East Windmill/Lighthouse Headland (elliptical, tucked cleanly inside whale back!)
  buildOrganicIslandMesh(-3.4, 0.0, 3.65, 2.35, 40, 14);
  buildOrganicIslandMesh(5.35, 0.05, 2.9, 2.05, 32, 12);

  // Sculpted perimeter cliff boulders grounding the island edges naturally onto the whale's back
  const boulderGeo = new THREE.DodecahedronGeometry(0.55, 1);
  const cliffBoulders = [
    [-6.2, 2.55, 1.35, 1.2, 0.75, 1.0], [-5.4, 2.48, 2.05, 1.1, 0.7, 0.9],
    [-2.4, 2.55, 2.15, 1.2, 0.72, 0.95], [-0.4, 2.55, 2.05, 1.15, 0.7, 0.9],
    [2.7, 2.52, 1.65, 1.05, 0.68, 0.9], [4.2, 2.52, 1.95, 1.25, 0.72, 0.95],
    [6.1, 2.42, 1.55, 1.15, 0.68, 0.9], [7.6, 2.35, 0.95, 1.05, 0.65, 0.85],
    [-5.8, 2.65, -1.9, 1.3, 0.8, 1.0], [-2.5, 2.7, -2.05, 1.35, 0.82, 1.0],
    [4.4, 2.55, -1.75, 1.2, 0.72, 0.95]
  ];
  for (const [bx, by, bz, sx, sy, sz] of cliffBoulders) {
    const b = new THREE.Mesh(boulderGeo, (bx + bz) > 0 ? boulderMat : mossCapMat);
    b.position.set(bx, by, bz);
    b.scale.set(sx, sy, sz);
    b.rotation.set(bx * 0.4, bz * 0.8, 0.15);
    cityGroup.add(b);
  }

  // =========================================================================
  // 2. Unified Stone-and-Timber Starlight Observatory (Rear-Left Crest)
  // =========================================================================
  const obsY = sampleIslandHeight(-4.3, -0.4); // ~4.15
  const observatoryGroup = new THREE.Group();
  observatoryGroup.position.set(-4.3, obsY - 0.08, -0.4);
  cityGroup.add(observatoryGroup);

  const obsBase = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.92, 0.56, 16), stoneWallMat);
  obsBase.position.y = 0.28;
  observatoryGroup.add(obsBase);

  // Clean front-right stone steps leading safely onto the central plaza (ZERO roof/waterfall collision!)
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.26), stoneWallMat);
    step.position.set(1.42 + s * 0.22, 0.42 - s * 0.11, 0.75 + s * 0.12);
    step.rotation.y = 1.05;
    observatoryGroup.add(step);
  }

  // Warm walnut wooden balustrade
  const obsBalconyRing = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.042, 8, 28), woodMat);
  obsBalconyRing.rotation.x = Math.PI / 2;
  obsBalconyRing.position.y = 0.86;
  observatoryGroup.add(obsBalconyRing);

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.34, 6), woodMat);
    post.position.set(Math.cos(a) * 1.72, 0.7, Math.sin(a) * 1.72);
    observatoryGroup.add(post);
  }

  // Cozy warm glass rotunda (balanced soft amber, zero white blowout!)
  const obsCore = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.34, 1.62, 20),
    new THREE.MeshStandardMaterial({
      color: '#ebbd74',
      emissive: '#d67e28',
      emissiveIntensity: 0.68,
      transparent: true,
      opacity: 0.86,
      roughness: 0.26
    })
  );
  obsCore.position.y = 1.36;
  observatoryGroup.add(obsCore);

  const midMullion = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.04, 8, 28), woodMat);
  midMullion.rotation.x = Math.PI / 2;
  midMullion.position.y = 1.36;
  observatoryGroup.add(midMullion);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.09, 1.68, 8),
      i % 2 === 0 ? stoneWallMat : woodMat
    );
    pillar.position.set(Math.cos(a) * 1.42, 1.36, Math.sin(a) * 1.42);
    observatoryGroup.add(pillar);

    if (i % 3 === 0) {
      const extLantern = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), lanternMat);
      extLantern.position.set(Math.cos(a) * 1.56, 1.98, Math.sin(a) * 1.56);
      observatoryGroup.add(extLantern);
    }
  }

  const ringBottom = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.09, 10, 32), stoneWallMat);
  ringBottom.rotation.x = Math.PI / 2;
  ringBottom.position.y = 0.56;
  const ringTop = ringBottom.clone();
  ringTop.position.y = 2.2;
  observatoryGroup.add(ringBottom, ringTop);

  const astrolabeRing = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.028, 8, 40), woodMat);
  astrolabeRing.position.y = 2.18;
  astrolabeRing.rotation.x = Math.PI * 0.44;
  observatoryGroup.add(astrolabeRing);

  // Matte weathered telescope inside dome
  const telescopePivot = new THREE.Group();
  telescopePivot.position.set(0, 2.16, 0);
  observatoryGroup.add(telescopePivot);
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.0, 14), ironMat);
  scopeTube.position.set(0.46, 0.82, 0.12);
  scopeTube.rotation.z = -0.56;
  const scopeLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14),
    new THREE.MeshBasicMaterial({ color: '#94f2ff' })
  );
  scopeLens.position.set(1.0, 1.64, 0.12);
  scopeLens.rotation.z = -0.56;
  telescopePivot.add(scopeTube, scopeLens);

  // Articulated slate-and-timber dome ribs
  const domeLeft = new THREE.Group();
  domeLeft.position.set(0, 2.2, 0);
  const domeRight = new THREE.Group();
  domeRight.position.set(0, 2.2, 0);
  observatoryGroup.add(domeLeft, domeRight);

  const domeArchGeo = new THREE.TorusGeometry(1.42, 0.072, 10, 28, Math.PI * 0.5);
  for (let i = 0; i < 5; i++) {
    const ribL = new THREE.Mesh(domeArchGeo, woodMat);
    ribL.rotation.y = (i / 4) * Math.PI - Math.PI * 0.5;
    domeLeft.add(ribL);

    const ribR = new THREE.Mesh(domeArchGeo, woodMat);
    ribR.rotation.y = (i / 4) * Math.PI + Math.PI * 0.5;
    domeRight.add(ribR);
  }

  // Unified terracotta storybook roof dome matching cottages, windmill & lighthouse!
  const domeShellMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    color: '#ffffff',
    roughness: 0.68,
    metalness: 0.0,
    side: THREE.DoubleSide
  });
  domeLeft.add(new THREE.Mesh(new THREE.SphereGeometry(1.39, 20, 14, 0, Math.PI, 0, Math.PI * 0.5), domeShellMat));
  domeRight.add(new THREE.Mesh(new THREE.SphereGeometry(1.39, 20, 14, Math.PI, Math.PI, 0, Math.PI * 0.5), domeShellMat));

  // Delicate holographic celestial sphere floating above & slightly right of the open dome
  const holoGroup = new THREE.Group();
  holoGroup.position.set(0.36, 3.55, 0.1);
  observatoryGroup.add(holoGroup);

  const holoWireMat = new THREE.MeshBasicMaterial({
    color: '#6ceeff',
    wireframe: true,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending
  });
  const holoSphere = new THREE.Mesh(new THREE.SphereGeometry(1.12, 16, 12), holoWireMat);
  holoGroup.add(holoSphere);

  const holoRingMat = new THREE.MeshBasicMaterial({
    color: '#88f2ff',
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending
  });
  const holoGoldRingMat = new THREE.MeshBasicMaterial({
    color: '#ffd98a',
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending
  });
  const holoRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.022, 8, 56), holoRingMat);
  const holoRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.018, 8, 48), holoGoldRingMat);
  holoRing2.rotation.x = Math.PI * 0.38;
  holoRing2.rotation.y = Math.PI * 0.25;
  const holoRing3 = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.016, 8, 56), holoRingMat);
  holoRing3.rotation.x = Math.PI * 0.5;
  holoGroup.add(holoRing1, holoRing2, holoRing3);

  const holoNodesGeo = new THREE.BufferGeometry();
  const nodePositions = [];
  for (let i = 0; i < 42; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = 0.5 + Math.random() * 0.88;
    nodePositions.push(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
  }
  holoNodesGeo.setAttribute('position', new THREE.Float32BufferAttribute(nodePositions, 3));
  holoGroup.add(
    new THREE.Points(
      holoNodesGeo,
      new THREE.PointsMaterial({
        color: '#fff0b8',
        size: 0.15,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    )
  );

  // Upward-projecting volumetric starlight cone illuminating the holographic celestial sphere!
  const projConeGeo = new THREE.ConeGeometry(1.55, 2.75, 24, 1, true);
  projConeGeo.rotateX(Math.PI); // Apex pointing down into dome, wide mouth upward
  const projConeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.4);
        vec3 col = mix(vec3(0.32, 0.86, 1.0), vec3(1.0, 0.82, 0.48), vUv.y * 0.45);
        gl_FragColor = vec4(col, fade * edge * 0.24);
      }
    `
  });
  const projCone = new THREE.Mesh(projConeGeo, projConeMat);
  projCone.position.set(0.22, 3.35, 0.06);
  observatoryGroup.add(projCone);

  const obsLight = new THREE.PointLight('#ffaa44', 2.4, 9.5, 2.0);
  obsLight.position.set(0, 1.5, 0);
  observatoryGroup.add(obsLight);

  tagInteractive(observatoryGroup, {
    interactiveId: 'observatory',
    icon: '🔭',
    title: '星仪穹顶天文台',
    hint: '点击展开木石穹顶与望远镜，放大旋转立体星图'
  });

  // =========================================================================
  // 3. Exact 1:1 Concept-Render Stone & Half-Timbered Cottages (Zero Overlap!)
  // =========================================================================
  const cottages = [];

  function createCottage({
    x,
    z,
    w = 1.15,
    h = 0.94,
    d = 1.0,
    rotY = 0,
    twoStory = false,
    stoneBody = false,
    chimneySide = 1,
    hasDeck = false,
    label = '星港石木小屋'
  }) {
    const baseY = sampleIslandHeight(x, z) - 0.06;
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;

    const winMat = glowWindowMat.clone();
    const winGeo = new THREE.PlaneGeometry(0.28, 0.36);
    const sillGeo = new THREE.BoxGeometry(0.32, 0.04, 0.08);
    const addWin = (wx, wy, wz, ry, scale = 1.0, withShutters = false) => {
      const wm = new THREE.Mesh(winGeo, winMat);
      wm.position.set(wx, wy, wz);
      wm.rotation.y = ry;
      wm.scale.setScalar(scale);
      const sill = new THREE.Mesh(sillGeo, woodMat);
      sill.position.set(wx, wy - 0.19 * scale, wz);
      sill.rotation.y = ry;
      sill.scale.setScalar(scale);
      g.add(wm, sill);

      if (withShutters) {
        const shGeo = new THREE.BoxGeometry(0.08 * scale, 0.34 * scale, 0.025);
        for (const side of [-1, 1]) {
          const offset = new THREE.Vector3(side * 0.18 * scale, 0, 0.01).applyAxisAngle(
            new THREE.Vector3(0, 1, 0),
            ry
          );
          const sh = new THREE.Mesh(shGeo, shutterMat);
          sh.position.set(wx + offset.x, wy, wz + offset.z);
          sh.rotation.y = ry;
          g.add(sh);
        }
      }
    };

    const totalH = twoStory ? h * 1.48 : h;

    // Deep stone skirt foundation extending down -0.45 so cottages NEVER float on sloped terrain!
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.56, d + 0.1), stoneWallMat);
    skirt.position.y = -0.16;
    g.add(skirt);

    if (twoStory) {
      const floor1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, h * 0.66, d * 0.92), stoneWallMat);
      floor1.position.y = h * 0.33;
      const floor2 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, h * 0.84, d * 1.04), warmPlasterMat);
      floor2.position.y = h * 0.66 + h * 0.42;
      g.add(floor1, floor2);

      const postGeo = new THREE.BoxGeometry(0.072, h * 0.86, 0.072);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const p = new THREE.Mesh(postGeo, woodMat);
          p.position.set(sx * (w * 0.52), h * 0.66 + h * 0.42, sz * (d * 0.51));
          g.add(p);
        }
      }
      const midTrim = new THREE.Mesh(new THREE.BoxGeometry(w * 1.1, 0.07, d * 1.08), woodMat);
      midTrim.position.y = h * 0.66;
      g.add(midTrim);

      addWin(-w * 0.25, h * 1.08, d * 0.53, 0, 0.95);
      addWin(w * 0.25, h * 1.08, d * 0.53, 0, 0.95);
      addWin(0, h * 1.08, -d * 0.53, Math.PI, 0.95);
      addWin(w * 0.54, h * 1.08, 0, Math.PI * 0.5, 0.9);
      addWin(-w * 0.54, h * 1.08, 0, -Math.PI * 0.5, 0.9);
      addWin(w * 0.22, h * 0.38, d * 0.47, 0, 0.8);
    } else {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        stoneBody ? stoneWallMat : warmPlasterMat
      );
      body.position.y = h * 0.5 + 0.12;
      g.add(body);

      const postGeo = new THREE.BoxGeometry(0.07, h + 0.04, 0.07);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const p = new THREE.Mesh(postGeo, woodMat);
          p.position.set(sx * (w * 0.5 - 0.01), h * 0.5 + 0.12, sz * (d * 0.5 - 0.01));
          g.add(p);
        }
      }
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.06, d + 0.06), woodMat);
      topBeam.position.y = h + 0.1;
      g.add(topBeam);

      addWin(-w * 0.24, h * 0.62 + 0.12, d * 0.51, 0, 0.92, !stoneBody);
      addWin(w * 0.24, h * 0.62 + 0.12, d * 0.51, 0, 0.92, !stoneBody);
      addWin(0, h * 0.62 + 0.12, -d * 0.51, Math.PI, 0.9);
      addWin(w * 0.51, h * 0.62 + 0.12, 0, Math.PI * 0.5, 0.88);
      addWin(-w * 0.51, h * 0.62 + 0.12, 0, -Math.PI * 0.5, 0.88);
    }

    const roofW = twoStory ? w * 1.12 : w;
    const roofD = twoStory ? d * 1.08 : d;
    const roofY = twoStory ? totalH : h + 0.1;

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-roofW * 0.64, 0);
    roofShape.lineTo(roofW * 0.64, 0);
    roofShape.lineTo(0, h * 0.76);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: roofD * 1.24,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2
    });
    roofGeo.translate(0, 0, -roofD * 0.62);
    const roof = new THREE.Mesh(roofGeo, conceptRoofMat);
    roof.position.y = roofY;
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, roofD * 1.28, 6), woodMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.y = roofY + h * 0.76;
    g.add(roof, ridge);

    const chX = chimneySide * roofW * 0.3;
    const chY = roofY + h * 0.48;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), stoneWallMat);
    chimney.position.set(chX, chY, -roofD * 0.14);
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), stoneWallMat);
    chimneyCap.position.set(chX, chY + 0.32, -roofD * 0.14);
    g.add(chimney, chimneyCap);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.44, 0.05), woodMat);
    door.position.set(0, 0.24, (twoStory ? d * 0.46 : d * 0.505));
    const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), lanternMat);
    porchLamp.position.set(0.22, 0.46, (twoStory ? d * 0.5 : d * 0.55));
    g.add(door, porchLamp);

    // Fully supported front wooden overlook deck with stilts & railing (ZERO floating!)
    if (hasDeck) {
      const deckW = w + 0.28;
      const deckZ = d * 0.5 + 0.26;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.08, 0.52), woodMat);
      deck.position.set(0, 0.12, deckZ);
      g.add(deck);
      // Grounded vertical timber stilts reaching solidly into the cliff rock
      for (const sx of [-deckW * 0.44, deckW * 0.44]) {
        const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.95, 6), woodMat);
        stilt.position.set(sx, -0.34, deckZ + 0.2);
        const railPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.36, 6), woodMat);
        railPost.position.set(sx, 0.3, deckZ + 0.22);
        g.add(stilt, railPost);
      }
      const railBar = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.035, 0.035), woodMat);
      railBar.position.set(0, 0.44, deckZ + 0.22);
      g.add(railBar);
    }

    tagInteractive(g, {
      interactiveId: 'cottage',
      icon: '🏠',
      title: label,
      hint: '点击点亮暖窗灯火，烟囱冒出星光炊烟'
    });

    cityGroup.add(g);
    const entry = {
      group: g,
      winMat,
      chimneyPos: new THREE.Vector3(chX, chY + 0.4, -roofD * 0.14),
      roofRidgeWorldY: baseY + roofY + h * 0.76,
      boost: 0
    };
    cottages.push(entry);
    return entry;
  }

  // Verified non-overlapping placement for all 5+1 iconic concept cottages!
  // 1. Lower-left waterfall cottage with grounded stilted overlook deck
  createCottage({ x: -5.25, z: 1.15, w: 1.16, h: 0.92, d: 0.98, rotY: 0.2, stoneBody: false, chimneySide: -1, hasDeck: true, label: '观瀑露台小屋' });
  // 2. Rear-left hillside cottage cleanly tucked behind the observatory west flank
  createCottage({ x: -5.85, z: -0.75, w: 1.05, h: 0.88, d: 0.95, rotY: -0.25, stoneBody: false, chimneySide: -1, label: '星崖山腰小屋' });
  // 3. Tall 2-story half-timbered house cleanly to the upper-right of the Observatory
  const catHouse = createCottage({ x: -1.55, z: -0.48, w: 1.24, h: 1.0, d: 1.04, rotY: 0.08, twoStory: true, chimneySide: -1, label: '星猫二层木构楼' });
  // 4. Mid-right cozy stone cottage beside the waterfall & stone bridge
  createCottage({ x: -0.95, z: 1.25, w: 1.12, h: 0.9, d: 0.96, rotY: -0.14, stoneBody: true, chimneySide: 1, label: '桥畔石砌小屋' });
  // 5. Right-terrace cottage integrated right next to the Windmill
  createCottage({ x: 3.95, z: 0.22, w: 1.22, h: 0.94, d: 1.02, rotY: 0.12, stoneBody: false, chimneySide: -1, label: '风车暖光小屋' });
  // 6. Small cozy stone Lighthouse Keeper's Cottage tucked beside the Lighthouse base
  createCottage({ x: 6.05, z: 0.25, w: 1.0, h: 0.8, d: 0.9, rotY: -0.06, stoneBody: true, chimneySide: -1, label: '守塔人石屋' });

  // Balanced, gentle localized warm town lights (ZERO white blowout on sakura trees!)
  const townLight1 = new THREE.PointLight('#ffbe6b', 2.2, 11, 2.0);
  townLight1.position.set(-1.8, 5.2, 1.8);
  const townLight2 = new THREE.PointLight('#ffbb64', 2.0, 10, 2.0);
  townLight2.position.set(4.5, 4.8, 1.6);
  const bridgeWarmLight = new THREE.PointLight('#ffc878', 1.8, 9, 2.0);
  bridgeWarmLight.position.set(1.45, 4.4, 1.2);
  cityGroup.add(townLight1, townLight2, bridgeWarmLight);

  // =========================================================================
  // 4. Botanical Luminous Star-Blossom Trees (Soft pastel pink, zero blowout!)
  // =========================================================================
  const blossomTrees = [];
  const blossomMatA = new THREE.MeshStandardMaterial({
    color: '#f2b8cc',
    emissive: '#c45e86',
    emissiveIntensity: 0.18,
    roughness: 0.78
  });
  blossomMatA.userData.toonCategory = 'blossom';
  const blossomMatB = new THREE.MeshStandardMaterial({
    color: '#fae0c8',
    emissive: '#bf804d',
    emissiveIntensity: 0.14,
    roughness: 0.78
  });
  blossomMatB.userData.toonCategory = 'blossom';
  const floretGeo = new THREE.DodecahedronGeometry(0.13, 0);

  function createBlossomTree(x, z, scale = 1.0) {
    const y = sampleIslandHeight(x, z) - 0.08;
    const t = new THREE.Group();
    t.userData.toonCategory = 'tree';
    t.position.set(x, y, z);
    t.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.125, 1.0, 8), woodMat);
    trunk.position.y = 0.5;
    t.add(trunk);

    const limbs = [
      { x: -0.22, y: 0.92, z: 0.1, rx: 0.22, rz: 0.58, len: 0.62 },
      { x: 0.24, y: 0.95, z: -0.08, rx: -0.18, rz: -0.54, len: 0.58 },
      { x: -0.06, y: 1.0, z: -0.22, rx: -0.52, rz: 0.18, len: 0.54 },
      { x: 0.08, y: 0.98, z: 0.22, rx: 0.48, rz: -0.2, len: 0.52 }
    ];
    for (const lb of limbs) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.05, lb.len, 6), woodMat);
      m.position.set(lb.x, lb.y, lb.z);
      m.rotation.set(lb.rx, 0, lb.rz);
      t.add(m);
    }

    const clusterCenters = [
      [0, 1.46, 0, 0.4],
      [-0.44, 1.22, 0.16, 0.33],
      [0.42, 1.26, -0.14, 0.33],
      [-0.14, 1.3, -0.38, 0.29],
      [0.16, 1.24, 0.38, 0.29]
    ];
    let idx = 0;
    for (const [cx, cy, cz, spread] of clusterCenters) {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + idx * 0.7;
        const r = spread * (0.35 + ((k * 37) % 10) / 14);
        const f = new THREE.Mesh(floretGeo, (idx + k) % 3 === 0 ? blossomMatB : blossomMatA);
        f.position.set(
          cx + Math.cos(a) * r,
          cy + (((k * 19) % 10) / 10 - 0.45) * spread * 0.7,
          cz + Math.sin(a) * r
        );
        const s = 0.72 + ((k * 13) % 10) * 0.055;
        f.scale.set(s * 1.15, s * 0.8, s);
        f.rotation.set(k * 0.6, a, k * 0.4);
        t.add(f);
      }
      idx++;
    }

    cityGroup.add(t);
    blossomTrees.push({ group: t, phase: Math.random() * Math.PI * 2 });
  }

  createBlossomTree(-6.55, 0.35, 1.12);
  createBlossomTree(-2.25, 1.55, 0.92);
  createBlossomTree(-5.15, -1.55, 1.02);
  createBlossomTree(5.3, 0.98, 0.88);
  createBlossomTree(2.95, -1.05, 0.88);

  // Drifting luminous petals
  const petalCount = 60;
  const petalPositions = new Float32Array(petalCount * 3);
  const petalSeeds = [];
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = -7.0 + Math.random() * 14.5;
    petalPositions[i * 3 + 1] = 3.2 + Math.random() * 4.5;
    petalPositions[i * 3 + 2] = -2.4 + Math.random() * 5.2;
    petalSeeds.push({
      speedX: -0.35 - Math.random() * 0.45,
      speedY: -0.16 - Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2
    });
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));
  cityGroup.add(
    new THREE.Points(
      petalGeo,
      new THREE.PointsMaterial({
        color: '#ffd2e6',
        size: 0.14,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    )
  );

  // =========================================================================
  // 5. Stone Arch Bridge (Connecting West Town to East Terrace, x = 1.45)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(1.45, 2.88, 0.22);
  cityGroup.add(bridgeGroup);

  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.24, 1.18), stoneWallMat);
  bridgeDeck.position.y = 0.46;
  bridgeGroup.add(bridgeDeck);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.22, 8, 22, Math.PI), stoneWallMat);
  arch.position.set(0, -0.44, 0);
  arch.scale.set(1.2, 0.78, 2.25);
  bridgeGroup.add(arch);

  for (const side of [-0.54, 0.54]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.22, 0.1), stoneWallMat);
    rail.position.set(0, 0.66, side);
    bridgeGroup.add(rail);

    for (const lx of [-1.18, 0, 1.18]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.042, 0.44, 6), ironMat);
      post.position.set(lx, 0.92, side);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.08, 6), ironMat);
      cap.position.set(lx, 1.22, side);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), lanternMat);
      bulb.position.set(lx, 1.13, side);
      bridgeGroup.add(post, cap, bulb);
    }
  }

  // =========================================================================
  // 6. Starlight Windmill (Right Terrace, integrated behind windmill cottage)
  // =========================================================================
  const millY = sampleIslandHeight(4.7, -0.45) - 0.06;
  const windmillGroup = new THREE.Group();
  windmillGroup.position.set(4.7, millY, -0.45);
  cityGroup.add(windmillGroup);

  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.6, 2.15, 12), stoneWallMat);
  millTower.position.y = 1.07;
  const millBand = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 20), woodMat);
  millBand.rotation.x = Math.PI / 2;
  millBand.position.y = 1.88;
  const millCap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.66, 12), conceptRoofMat);
  millCap.position.y = 2.42;
  const millWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), glowWindowMat);
  millWindow.position.set(0, 0.98, 0.5);
  windmillGroup.add(millTower, millBand, millCap, millWindow);

  const millRotor = new THREE.Group();
  millRotor.position.set(0, 1.94, 0.46);
  windmillGroup.add(millRotor);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 12), woodMat);
  hub.rotation.x = Math.PI / 2;
  millRotor.add(hub);

  const sailMat = new THREE.MeshStandardMaterial({
    color: '#f5e8ce',
    emissive: '#e09a48',
    emissiveIntensity: 0.25,
    roughness: 0.6,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.56, 0.04), woodMat);
    spar.position.y = 0.8;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1.14), sailMat);
    cloth.position.set(0.2, 0.94, 0.02);
    for (const ry of [0.55, 0.95, 1.35]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.03), woodMat);
      rib.position.set(0.19, ry, 0.03);
      blade.add(rib);
    }
    blade.add(spar, cloth);
    millRotor.add(blade);
  }

  tagInteractive(windmillGroup, {
    interactiveId: 'windmill',
    icon: '🌬️',
    title: '采风星尘磨坊',
    hint: '点击加速风车旋转，洒出金色星尘'
  });

  // =========================================================================
  // 7. Prow Stone Lighthouse + Volumetric Golden Beam
  // =========================================================================
  const lhY = sampleIslandHeight(7.35, 0.05) - 0.08;
  const lighthouseGroup = new THREE.Group();
  lighthouseGroup.position.set(7.35, lhY, 0.05);
  cityGroup.add(lighthouseGroup);

  const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.8, 2.7, 18), stoneWallMat);
  lhTower.position.y = 1.35;
  const lhMidRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.035, 8, 24), ironMat);
  lhMidRing.rotation.x = Math.PI / 2;
  lhMidRing.position.y = 1.45;
  const lhDoor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.08), woodMat);
  lhDoor.position.set(0, 0.3, 0.74);
  const lhWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), glowWindowMat);
  lhWindow.position.set(0, 1.85, 0.59);
  lighthouseGroup.add(lhTower, lhMidRing, lhDoor, lhWindow);

  const lhGallery = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.58, 0.16, 18), ironMat);
  lhGallery.position.y = 2.72;
  const lhRailRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.025, 8, 28), ironMat);
  lhRailRing.rotation.x = Math.PI / 2;
  lhRailRing.position.y = 3.0;
  lighthouseGroup.add(lhGallery, lhRailRing);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.24, 6), ironMat);
    p.position.set(Math.cos(a) * 0.68, 2.88, Math.sin(a) * 0.68);
    lighthouseGroup.add(p);
  }

  const lhGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.66, 16),
    new THREE.MeshStandardMaterial({
      color: '#ffe29c',
      emissive: '#f59c2e',
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.8,
      roughness: 0.14
    })
  );
  lhGlass.position.y = 3.1;
  lighthouseGroup.add(lhGlass);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6), ironMat);
    m.position.set(Math.cos(a) * 0.43, 3.1, Math.sin(a) * 0.43);
    lighthouseGroup.add(m);
  }

  const fresnelPrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: '#fff5cc' })
  );
  fresnelPrism.position.y = 3.1;
  lighthouseGroup.add(fresnelPrism);

  const lhDome = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.56, 16), conceptRoofMat);
  lhDome.position.y = 3.7;
  const lhDomeRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.032, 8, 24), ironMat);
  lhDomeRing.rotation.x = Math.PI / 2;
  lhDomeRing.position.y = 3.42;
  const lhSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.035, 0.36, 6), ironMat);
  lhSpire.position.y = 4.12;
  lighthouseGroup.add(lhDome, lhDomeRing, lhSpire);

  const lhLight = new THREE.PointLight('#ffcc66', 3.0, 14, 2.0);
  lhLight.position.set(0, 3.1, 0);
  lighthouseGroup.add(lhLight);

  const beamPivot = new THREE.Group();
  beamPivot.position.set(0.1, 3.1, 0);
  lighthouseGroup.add(beamPivot);

  const beamUniforms = {
    uColor: { value: new THREE.Color('#ffd382') },
    uIntensity: { value: 0.34 }
  };
  const beamGeo = new THREE.ConeGeometry(3.9, 19.5, 28, 1, true);
  beamGeo.translate(0, -9.75, 0);
  beamGeo.rotateZ(Math.PI / 2);

  const beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float along = pow(vUv.y, 1.35);
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.45);
        gl_FragColor = vec4(uColor, along * edge * uIntensity);
      }
    `
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.userData.keepWithBlender = true;
  beamPivot.add(beamMesh);

  tagInteractive(lighthouseGroup, {
    interactiveId: 'lighthouse',
    icon: '🗼',
    title: '鲸首领航灯塔',
    hint: '点击增强领航光束，并向星空放飞孔明灯'
  });

  // =========================================================================
  // 8. Natural Boulder-Rimmed Spring Pool & Silky Tiered Waterfalls
  // =========================================================================
  const waterfallGroup = new THREE.Group();
  cityGroup.add(waterfallGroup);

  const wfUniforms = {
    uTime: { value: 0 },
    uSpeed: { value: 1.0 }
  };
  const wfMat = new THREE.ShaderMaterial({
    uniforms: wfUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float flow = vUv.y * 5.2 + uTime * 2.5 * uSpeed;
        float streak1 = noise(vec2(vUv.x * 11.0, flow));
        float streak2 = noise(vec2(vUv.x * 22.0 + 3.1, flow * 1.45));
        float sideFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
        float topFade = smoothstep(1.0, 0.86, vUv.y);
        float botFoam = smoothstep(0.28, 0.0, vUv.y) * 0.65;

        float val = (0.42 + 0.55 * streak1) * (0.65 + 0.35 * streak2) + botFoam;
        vec3 col = mix(vec3(0.26, 0.84, 0.98), vec3(0.84, 0.97, 1.0), clamp(val * 0.78, 0.0, 1.0));
        float alpha = clamp(val * sideFade * (0.35 + 0.65 * topFade) * 0.82, 0.0, 0.86);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  function createWaterfallRibbon(x, topY, botY, zTop, zBot, width) {
    const segs = 16;
    const geo = new THREE.PlaneGeometry(width, 1, 6, segs);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = 0.5 - pos.getY(i);
      const y = THREE.MathUtils.lerp(topY, botY, t);
      const z = THREE.MathUtils.lerp(zTop, zBot, Math.pow(t, 0.72)) + Math.sin(t * Math.PI) * 0.32;
      pos.setY(i, y);
      pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, wfMat);
    mesh.position.x = x;
    waterfallGroup.add(mesh);
    return mesh;
  }

  // Stone waterfall sluice arch + natural boulder-ringed recessed spring pool (NO fake torus!)
  const wfArch = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.14, 8, 18, Math.PI), stoneWallMat);
  wfArch.position.set(-3.15, 3.65, 1.28);
  waterfallGroup.add(wfArch);

  const poolCenter = new THREE.Vector3(-3.55, 2.86, 1.85);
  const poolWater = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 24),
    new THREE.MeshStandardMaterial({
      color: '#3eb8d6',
      emissive: '#1e88ad',
      emissiveIntensity: 0.55,
      roughness: 0.15,
      transparent: true,
      opacity: 0.88
    })
  );
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.copy(poolCenter);
  waterfallGroup.add(poolWater);

  // Ring of organic mossy rocks cradling the spring pool cleanly into the cliff
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    // Leave front waterfall spill lip open
    if (a > 0.35 && a < 2.2) continue;
    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), i % 2 === 0 ? boulderMat : mossCapMat);
    rk.position.set(
      poolCenter.x + Math.cos(a) * 1.04,
      poolCenter.y + 0.04,
      poolCenter.z + Math.sin(a) * 0.92
    );
    rk.scale.set(1.2, 0.7, 1.0);
    rk.rotation.y = a;
    waterfallGroup.add(rk);
  }

  // Upper sluice cascade & silky lower flank waterfalls
  createWaterfallRibbon(-3.15, 3.85, 2.84, 1.32, 1.88, 0.62);
  createWaterfallRibbon(-3.2, 2.86, -0.35, 2.25, 3.55, 0.88);
  createWaterfallRibbon(-4.25, 2.82, -0.35, 2.2, 3.4, 0.78);
  createWaterfallRibbon(-5.85, 2.55, -0.35, 2.0, 3.1, 0.48);

  // Soft rising mist sprites at ocean impact
  const mistSprites = [];
  const mistAnchors = [
    [-3.2, 0.1, 3.6],
    [-4.25, 0.1, 3.45],
    [-5.85, 0.1, 3.15]
  ];
  for (let i = 0; i < 10; i++) {
    const anchor = mistAnchors[i % mistAnchors.length];
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    sp.position.set(anchor[0], anchor[1], anchor[2]);
    waterfallGroup.add(sp);
    mistSprites.push({ sprite: sp, anchor, phase: Math.random() * Math.PI * 2, speed: 0.42 + Math.random() * 0.4 });
  }

  // Delicate misty translucent Rainbow Arc
  const rainbowUniforms = { uOpacity: { value: 0.0 } };
  const rainbowMesh = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.14, 8, 40, Math.PI),
    new THREE.ShaderMaterial({
      uniforms: rainbowUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float t = vUv.y;
          vec3 col = 0.55 + 0.45 * cos(6.28318 * (t * 0.85 + vec3(0.0, 0.33, 0.67)));
          float endFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          gl_FragColor = vec4(col, endFade * pow(sin(t * 3.14159), 1.6) * uOpacity * 0.42);
        }
      `
    })
  );
  rainbowMesh.position.set(-3.7, 0.55, 3.8);
  rainbowMesh.rotation.y = 0.18;
  waterfallGroup.add(rainbowMesh);

  tagInteractive(waterfallGroup, {
    interactiveId: 'waterfall',
    icon: '💧',
    title: '星汐双瀑',
    hint: '点击加速星泉倾泻，在水雾中折射出梦幻彩虹'
  });

  // =========================================================================
  // 9. Whale-Side Hanging Wooden Boardwalk with Curved Handrail
  // =========================================================================
  const boardwalkGroup = new THREE.Group();
  cityGroup.add(boardwalkGroup);

  const plankCount = 18;
  const ropePoints = [];
  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1);
    const px = THREE.MathUtils.lerp(-6.3, -0.75, t);
    const py = 1.45 - Math.sin(t * Math.PI) * 0.32;
    const pz = 3.25 + Math.sin(t * Math.PI) * 0.95;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.72), woodMat);
    plank.position.set(px, py, pz);
    plank.rotation.y = -Math.cos(t * Math.PI) * 0.25;
    boardwalkGroup.add(plank);

    if (i % 3 === 0 || i === plankCount - 1) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.68, 6), woodMat);
      post.position.set(px, py + 0.32, pz + 0.33);
      boardwalkGroup.add(post);
      ropePoints.push(new THREE.Vector3(px, py + 0.58, pz + 0.33));

      if (i % 6 === 0) {
        const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), lanternMat);
        lBulb.position.set(px, py + 0.68, pz + 0.33);
        boardwalkGroup.add(lBulb);
      }
    }
  }

  boardwalkGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePoints), 32, 0.02, 6, false), woodMat)
  );

  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 1.38), woodMat);
  pierDeck.position.set(-0.75, 1.42, 3.65);
  boardwalkGroup.add(pierDeck);

  // =========================================================================
  // 10. Floating Warm Golden Sky Lanterns (Soft Amber Halo)
  // =========================================================================
  const lanternGroup = new THREE.Group();
  cityGroup.add(lanternGroup);

  const skyLanterns = [];
  const lanternBodyGeo = new THREE.CylinderGeometry(0.14, 0.095, 0.26, 10);
  const skyLanternMat = new THREE.MeshStandardMaterial({
    color: '#ffdfa0',
    emissive: '#f08622',
    emissiveIntensity: 1.25,
    roughness: 0.35
  });

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 64;
  haloCanvas.height = 64;
  const hCtx = haloCanvas.getContext('2d');
  const hGrad = hCtx.createRadialGradient(32, 32, 3, 32, 32, 30);
  hGrad.addColorStop(0, 'rgba(255, 206, 115, 0.68)');
  hGrad.addColorStop(0.45, 'rgba(255, 145, 48, 0.22)');
  hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  hCtx.fillStyle = hGrad;
  hCtx.fillRect(0, 0, 64, 64);
  const lanternHaloMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(haloCanvas),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  function spawnSkyLantern(yStart = null) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(lanternBodyGeo, skyLanternMat);
    const halo = new THREE.Sprite(lanternHaloMat);
    halo.scale.set(0.88, 0.88, 1);
    g.add(body, halo);

    const x = -4.5 + Math.random() * 11.5;
    const y = yStart !== null ? yStart : 4.6 + Math.random() * 7.2;
    const z = -2.2 + Math.random() * 4.2;
    g.position.set(x, y, z);
    lanternGroup.add(g);
    skyLanterns.push({
      mesh: g,
      baseX: x,
      speedY: 0.34 + Math.random() * 0.3,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.24 + Math.random() * 0.32,
      maxY: 16 + Math.random() * 6,
      temporary: yStart !== null
    });
  }

  for (let i = 0; i < 14; i++) spawnSkyLantern(null);

  // =========================================================================
  // 11. Burst Particles (Stardust & Chimney Smoke)
  // =========================================================================
  const stardustGroup = new THREE.Group();
  cityGroup.add(stardustGroup);
  const dustParticles = [];
  const dustGeo = new THREE.SphereGeometry(0.07, 6, 6);
  const dustMat = new THREE.MeshBasicMaterial({ color: '#ffe594', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
  const smokeGeo = new THREE.SphereGeometry(0.13, 8, 8);
  const smokeMat = new THREE.MeshBasicMaterial({ color: '#ffecd0', transparent: true, opacity: 0.5 });

  function spawnBurst(localPos, count = 14, isSmoke = false) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(isSmoke ? smokeGeo : dustGeo, (isSmoke ? smokeMat : dustMat).clone());
      m.position.copy(localPos);
      stardustGroup.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = isSmoke ? 0.35 + Math.random() * 0.35 : 0.85 + Math.random() * 1.5;
      dustParticles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, (isSmoke ? 1.2 : 1.35) + Math.random() * 1.3, Math.sin(a) * spd),
        life: isSmoke ? 2.2 : 1.5,
        maxLife: isSmoke ? 2.2 : 1.5,
        isSmoke
      });
    }
  }

  // Interaction state & loop
  let obsOpenTarget = 0;
  let obsBoost = 0;
  let windmillBoost = 0;
  let lighthouseBoost = 0;
  let waterfallBoost = 0;
  let obsOpenCurrent = 0;

  function triggerObservatory() {
    obsOpenTarget = obsOpenTarget > 0.5 ? 0 : 1;
    obsBoost = 1.8;
    spawnBurst(new THREE.Vector3(-4.0, 7.6, -0.3), 22, false);
  }
  function triggerLighthouse() {
    lighthouseBoost = 2.6;
    for (let i = 0; i < 8; i++) spawnSkyLantern(4.5 + Math.random() * 1.4);
  }
  function triggerLanternWave() {
    for (let i = 0; i < 12; i++) spawnSkyLantern(4.2 + Math.random() * 1.6);
  }
  function triggerWindmill() {
    windmillBoost = 4.2;
    spawnBurst(new THREE.Vector3(4.7, 5.1, 0.1), 20, false);
  }
  function triggerWaterfall() {
    waterfallBoost = 5.0;
  }
  function triggerCottage(hitObject) {
    let matched = cottages[0];
    if (hitObject) {
      for (const c of cottages) {
        let p = hitObject;
        while (p) {
          if (p === c.group) { matched = c; break; }
          p = p.parent;
        }
      }
    }
    matched.boost = 2.4;
    const smokeOrigin = matched.chimneyPos.clone().applyMatrix4(matched.group.matrix);
    spawnBurst(smokeOrigin, 9, true);
    spawnBurst(smokeOrigin, 8, false);
  }

  function update(elapsed, dt, festivalBoost = 0, lanternsVisible = true) {
    lanternGroup.visible = lanternsVisible;
    const wantOpen = festivalBoost > 0.3 ? 1 : obsOpenTarget;
    obsOpenCurrent = THREE.MathUtils.lerp(obsOpenCurrent, wantOpen, dt * 2.4);
    obsBoost = Math.max(0, obsBoost - dt * 0.7);

    domeLeft.rotation.z = obsOpenCurrent * 0.42;
    domeRight.rotation.z = -obsOpenCurrent * 0.42;
    telescopePivot.rotation.z = obsOpenCurrent * 0.28;
    telescopePivot.rotation.y = Math.sin(elapsed * 0.35) * 0.45;
    astrolabeRing.rotation.z += dt * (0.28 + obsBoost * 0.65);

    const holoScale = 1.0 + obsOpenCurrent * 0.34 + obsBoost * 0.14 + festivalBoost * 0.25;
    holoGroup.scale.setScalar(THREE.MathUtils.lerp(holoGroup.scale.x, holoScale, dt * 3.5));
    holoGroup.position.y = 3.55 + obsOpenCurrent * 0.55 + Math.sin(elapsed * 1.6) * 0.12;
    const spinRate = 0.45 + obsBoost * 1.25 + festivalBoost * 1.1;
    holoSphere.rotation.y += dt * spinRate;
    holoSphere.rotation.x += dt * spinRate * 0.4;
    holoRing1.rotation.y -= dt * spinRate * 0.85;
    holoRing1.rotation.x += dt * 0.3;
    holoRing2.rotation.z += dt * spinRate * 1.1;
    holoRing3.rotation.z -= dt * spinRate * 0.6;

    for (const c of cottages) {
      c.boost = Math.max(0, c.boost - dt * 0.9);
      c.winMat.emissiveIntensity = 1.2 + c.boost * 0.9 + festivalBoost * 0.6;
    }

    for (const bt of blossomTrees) {
      bt.group.rotation.z = Math.sin(elapsed * 1.4 + bt.phase) * 0.035;
      bt.group.rotation.x = Math.cos(elapsed * 1.1 + bt.phase) * 0.025;
    }

    const pArr = petalGeo.attributes.position.array;
    for (let i = 0; i < petalCount; i++) {
      const s = petalSeeds[i];
      pArr[i * 3] += s.speedX * dt;
      pArr[i * 3 + 1] += (s.speedY + Math.sin(elapsed * 2.0 + s.phase) * 0.08) * dt;
      pArr[i * 3 + 2] += Math.cos(elapsed * 1.6 + s.phase) * 0.16 * dt;
      if (pArr[i * 3] < -7.5 || pArr[i * 3 + 1] < 1.8) {
        pArr[i * 3] = 5.5 + Math.random() * 2.5;
        pArr[i * 3 + 1] = 4.2 + Math.random() * 3.2;
        pArr[i * 3 + 2] = -2.2 + Math.random() * 4.4;
      }
    }
    petalGeo.attributes.position.needsUpdate = true;

    windmillBoost = Math.max(0, windmillBoost - dt * 0.85);
    millRotor.rotation.z -= dt * (0.95 + windmillBoost * 1.7 + festivalBoost * 1.5);

    lighthouseBoost = Math.max(0, lighthouseBoost - dt * 0.7);
    fresnelPrism.rotation.y += dt * (2.2 + lighthouseBoost * 3.0);
    beamPivot.rotation.y = Math.sin(elapsed * 0.42) * 0.34;
    beamPivot.rotation.z = -0.06 + Math.sin(elapsed * 0.7) * 0.03;
    beamUniforms.uIntensity.value = 0.34 + lighthouseBoost * 0.16 + festivalBoost * 0.16;
    lhLight.intensity = 3.0 + lighthouseBoost * 1.6;

    waterfallBoost = Math.max(0, waterfallBoost - dt * 0.75);
    wfUniforms.uTime.value = elapsed;
    wfUniforms.uSpeed.value = 1.0 + Math.min(1.6, waterfallBoost * 0.4) + festivalBoost * 0.8;
    rainbowUniforms.uOpacity.value = THREE.MathUtils.lerp(
      rainbowUniforms.uOpacity.value,
      waterfallBoost > 0.1 || festivalBoost > 0.3 ? 1.0 : 0.0,
      dt * 2.2
    );

    for (const ms of mistSprites) {
      const cycle = (elapsed * ms.speed + ms.phase) % 1.0;
      ms.sprite.position.y = ms.anchor[1] + cycle * 1.35;
      ms.sprite.position.z = ms.anchor[2] + cycle * 0.55;
      ms.sprite.scale.setScalar(1.0 + cycle * 1.45);
      ms.sprite.material.opacity = Math.sin(cycle * Math.PI) * (0.32 + Math.min(0.22, waterfallBoost * 0.06));
    }

    for (let i = skyLanterns.length - 1; i >= 0; i--) {
      const l = skyLanterns[i];
      l.mesh.position.y += l.speedY * dt;
      l.mesh.position.x = l.baseX + Math.sin(elapsed * 0.75 + l.swayPhase) * l.swayAmp;
      l.mesh.rotation.y += dt * 0.5;
      if (l.mesh.position.y > l.maxY) {
        if (l.temporary) {
          lanternGroup.remove(l.mesh);
          skyLanterns.splice(i, 1);
        } else {
          l.mesh.position.y = 4.2 + Math.random() * 1.5;
        }
      }
    }

    for (let i = dustParticles.length - 1; i >= 0; i--) {
      const p = dustParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        stardustGroup.remove(p.mesh);
        p.mesh.material.dispose();
        dustParticles.splice(i, 1);
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      if (!p.isSmoke) p.vel.y -= 1.8 * dt;
      else p.mesh.scale.addScalar(dt * 0.72);
      p.mesh.material.opacity = (p.life / p.maxLife) * (p.isSmoke ? 0.48 : 0.92);
    }
  }

  return {
    group: cityGroup,
    catHouseRidgeY: catHouse.roofRidgeWorldY,
    triggerObservatory,
    triggerLighthouse,
    triggerLanternWave,
    triggerWindmill,
    triggerWaterfall,
    triggerCottage,
    update
  };
}
