import * as THREE from 'three';

export const MOODS = {
  aurora: {
    skyTop: new THREE.Color('#04091a'),
    skyMid: new THREE.Color('#0c1e42'),
    skyHorizon: new THREE.Color('#1a3b68'),
    auroraA: new THREE.Color('#3effc8'),
    auroraB: new THREE.Color('#7c5cff'),
    auroraIntensity: 0.92,
    fogColor: new THREE.Color('#0c1e3e'),
    fogDensity: 0.0042,
    oceanDeep: new THREE.Color('#010510'),
    oceanShallow: new THREE.Color('#061a36'),
    sunDir: new THREE.Vector3(0.45, 0.36, -0.82).normalize(),
    sunColor: new THREE.Color('#b4dcff'),
    ambientColor: new THREE.Color('#8cb8ff'),
    groundColor: new THREE.Color('#2d466e'),
    frontKeyColor: new THREE.Color('#ffe6c2'),
    ambientIntensity: 0.85,
    sunIntensity: 1.15,
    frontKeyIntensity: 1.55,
    rimFillIntensity: 0.65,
    envIntensity: 0.52,
    villageLightScale: 1.0,
    oceanGlow: 1.0,
    lanternsVisible: true,
    exposure: 1.02,
    moonOpacity: 0.92,
    starOpacity: 1.0,
    bloomStrength: 0.24
  },
  twilight: {
    skyTop: new THREE.Color('#101133'),
    skyMid: new THREE.Color('#3b285c'),
    skyHorizon: new THREE.Color('#d47a63'),
    auroraA: new THREE.Color('#ffb86c'),
    auroraB: new THREE.Color('#b66bff'),
    auroraIntensity: 0.35,
    fogColor: new THREE.Color('#3d2c54'),
    fogDensity: 0.0038,
    oceanDeep: new THREE.Color('#060718'),
    oceanShallow: new THREE.Color('#1d1738'),
    sunDir: new THREE.Vector3(0.65, 0.16, -0.74).normalize(),
    sunColor: new THREE.Color('#ffc28a'),
    ambientColor: new THREE.Color('#b598d4'),
    groundColor: new THREE.Color('#473558'),
    frontKeyColor: new THREE.Color('#ffd3a6'),
    ambientIntensity: 0.95,
    sunIntensity: 1.35,
    frontKeyIntensity: 1.65,
    rimFillIntensity: 0.58,
    envIntensity: 0.56,
    villageLightScale: 0.85,
    oceanGlow: 0.0,
    lanternsVisible: true,
    exposure: 1.04,
    moonOpacity: 0.55,
    starOpacity: 0.65,
    bloomStrength: 0.26
  },
  dawn: {
    skyTop: new THREE.Color('#328ef0'),
    skyMid: new THREE.Color('#6cc4ff'),
    skyHorizon: new THREE.Color('#d2f1ff'),
    auroraA: new THREE.Color('#88d8ff'),
    auroraB: new THREE.Color('#4aa8f5'),
    auroraIntensity: 0.0,
    fogColor: new THREE.Color('#c2ebff'),
    fogDensity: 0.00045,
    oceanDeep: new THREE.Color('#1f73d1'),
    oceanShallow: new THREE.Color('#39b8eb'),
    sunDir: new THREE.Vector3(0.45, 0.62, 0.64).normalize(),
    sunColor: new THREE.Color('#fffbe8'),
    ambientColor: new THREE.Color('#e8f6ff'),
    groundColor: new THREE.Color('#5da8c8'),
    frontKeyColor: new THREE.Color('#fff7e2'),
    ambientIntensity: 0.92,
    sunIntensity: 0.75,
    frontKeyIntensity: 1.55,
    rimFillIntensity: 0.35,
    envIntensity: 0.0,
    villageLightScale: 0.05,
    oceanGlow: 0.0,
    lanternsVisible: false,
    exposure: 1.0,
    moonOpacity: 0.0,
    starOpacity: 0.0,
    bloomStrength: 0.0
  }
};

export function createSkySystem(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // 1. Sky Dome with procedural Aurora Borealis + Milky Way band
  const skyGeo = new THREE.SphereGeometry(260, 48, 32);
  const skyUniforms = {
    uTime: { value: 0 },
    uTopColor: { value: MOODS.dawn.skyTop.clone() },
    uMidColor: { value: MOODS.dawn.skyMid.clone() },
    uHorizonColor: { value: MOODS.dawn.skyHorizon.clone() },
    uAuroraA: { value: MOODS.dawn.auroraA.clone() },
    uAuroraB: { value: MOODS.dawn.auroraB.clone() },
    uAuroraIntensity: { value: MOODS.dawn.auroraIntensity },
    uStarOpacity: { value: MOODS.dawn.starOpacity },
    uFestivalBoost: { value: 0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform float uAuroraIntensity;
      uniform float uStarOpacity;
      uniform float uFestivalBoost;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Base atmospheric gradient
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.82, h));

        // Subtle Milky Way diagonal nebula band (night/twilight only — keep daytime sky crystal clear!)
        float mwCoord = d.x * 0.55 + d.y * 0.68 - d.z * 0.22;
        float mwBand = exp(-pow((mwCoord - 0.18) * 3.8, 2.0)) * smoothstep(0.04, 0.35, h);
        float mwTex = fbm(vec2(d.x * 6.5 - d.z * 3.5, d.y * 7.0));
        col += vec3(0.32, 0.48, 0.88) * mwBand * mwTex * 0.42 * uStarOpacity;

        // Puffy cel-shaded Ghibli / anime cumulus clouds in daytime
        float dayAmt = 1.0 - smoothstep(0.0, 0.35, uStarOpacity);
        if (dayAmt > 0.01 && d.y > 0.02) {
          vec2 cloudUv = d.xz / (d.y + 0.38);
          float cBase = fbm(cloudUv * 0.72 + vec2(uTime * 0.006, 0.0));
          float cDetail = fbm(cloudUv * 1.95 - vec2(uTime * 0.004, 0.009));
          float cloudVal = cBase * 0.74 + cDetail * 0.26;
          float horizonFade = smoothstep(0.03, 0.16, d.y) * (1.0 - smoothstep(0.55, 0.88, d.y));
          // Crisp cel-shaded 2-tone cloud silhouette (soft blue-grey underside + pure sunlit white top)
          float cloudBody = smoothstep(0.52, 0.56, cloudVal) * horizonFade;
          float cloudHighlight = smoothstep(0.58, 0.63, cloudVal + d.y * 0.14) * horizonFade;
          vec3 cloudShadowCol = vec3(0.82, 0.92, 0.99);
          vec3 cloudLitCol = vec3(0.99, 0.995, 1.0);
          vec3 cloudCol = mix(cloudShadowCol, cloudLitCol, cloudHighlight);
          col = mix(col, cloudCol, cloudBody * 0.88 * dayAmt);
        }

        // Rich Multi-Layer Silky Vertical-Ray Aurora Borealis Curtains
        if (d.y > 0.02) {
          vec2 p = d.xz / (d.y + 0.34);
          float warp1 = fbm(p * 0.65 + vec2(uTime * 0.035, -uTime * 0.025)) * 2.8;
          float wave1 = sin(p.x * 1.55 + p.y * 0.45 + uTime * 0.12 + warp1);
          float ribbon1 = exp(-pow(wave1 * 3.2, 2.0));
          // Fine shimmering vertical aurora ray striations
          float rays1 = pow(0.5 + 0.5 * sin(p.x * 18.0 + warp1 * 4.5 + uTime * 0.4), 2.2) * 0.65 + 0.35;
          float fbmRays1 = fbm(vec2(p.x * 6.5 + uTime * 0.06, d.y * 2.2 - uTime * 0.08));

          float warp2 = fbm(p * 0.85 - vec2(uTime * 0.03, uTime * 0.04)) * 2.4;
          float wave2 = sin(p.x * 1.15 - p.y * 0.85 - uTime * 0.09 + warp2);
          float ribbon2 = exp(-pow(wave2 * 3.4, 2.0));
          float rays2 = pow(0.5 + 0.5 * cos(p.x * 14.0 - warp2 * 3.8 - uTime * 0.32), 2.0) * 0.6 + 0.4;

          float vertFade = smoothstep(0.03, 0.22, d.y) * (1.0 - smoothstep(0.58, 0.92, d.y));
          // Emerald-cyan base transitioning gracefully into violet-indigo upper tips
          vec3 auroraCol = mix(uAuroraA, uAuroraB, smoothstep(0.14, 0.48, d.y + fbmRays1 * 0.14));
          float aurora = (ribbon1 * rays1 * fbmRays1 * 0.95 + ribbon2 * rays2 * 0.55) * vertFade;

          col += auroraCol * aurora * (uAuroraIntensity + uFestivalBoost * 0.75) * 0.92;
        }

        // Horizon soft mist band (very restrained in clear daytime so horizon stays sharp & crisp)
        float horizonGlow = exp(-abs(d.y) * 16.0);
        col += uHorizonColor * horizonGlow * mix(0.05, 0.32, uStarOpacity);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // 2. Twinkling Starfield (3200 stars with varied colors and Milky Way concentration)
  const starCount = 3200;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);

  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#c8ecff'),
    new THREE.Color('#ffe8c4'),
    new THREE.Color('#b6c8ff'),
    new THREE.Color('#80f4ff')
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random();
    const phi = Math.acos(Math.pow(u, 0.72)); // More stars above horizon
    const r = 195 + Math.random() * 40;

    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = Math.abs(r * Math.cos(phi)) + 3.0;
    const z = r * Math.sin(phi) * Math.sin(theta);

    starPositions[i * 3] = x;
    starPositions[i * 3 + 1] = y;
    starPositions[i * 3 + 2] = z;

    const c = palette[Math.floor(Math.random() * palette.length)];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;

    starSizes[i] = 1.1 + Math.pow(Math.random(), 2.8) * 3.8;
    starPhases[i] = Math.random() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));

  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uStarOpacity: { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uStarOpacity;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = color;
        float twinkle = 0.62 + 0.38 * sin(uTime * 1.9 + aPhase);
        vAlpha = twinkle * uStarOpacity;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (260.0 / -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.04, d);
        gl_FragColor = vec4(vColor * (1.0 + core * 0.4), core * vAlpha);
      }
    `
  });

  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // 3. Glowing Crescent Moon (placed in upper-right sky, matching V1 composition)
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = 256;
  moonCanvas.height = 256;
  const ctx = moonCanvas.getContext('2d');

  // Outer moon halo
  const haloGrad = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  haloGrad.addColorStop(0, 'rgba(210, 240, 255, 0.55)');
  haloGrad.addColorStop(0.45, 'rgba(130, 200, 255, 0.16)');
  haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = haloGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp crescent cutout on offscreen canvas
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 256;
  cCanvas.height = 256;
  const cCtx = cCanvas.getContext('2d');
  cCtx.fillStyle = '#fff9eb';
  cCtx.beginPath();
  cCtx.arc(128, 128, 46, 0, Math.PI * 2);
  cCtx.fill();
  cCtx.globalCompositeOperation = 'destination-out';
  cCtx.beginPath();
  cCtx.arc(108, 114, 42, 0, Math.PI * 2);
  cCtx.fill();

  ctx.drawImage(cCanvas, 0, 0);

  const moonTex = new THREE.CanvasTexture(moonCanvas);
  const moonMat = new THREE.SpriteMaterial({
    map: moonTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.0
  });
  const moonSprite = new THREE.Sprite(moonMat);
  moonSprite.position.set(28, 32, -68);
  moonSprite.scale.set(24, 24, 1);
  group.add(moonSprite);

  // 4. Shooting Stars (occasional dreamy streaks)
  const shootingStars = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-8, 3.2, 0)
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: '#dff6ff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    const line = new THREE.Line(geo, mat);
    group.add(line);
    shootingStars.push({
      mesh: line,
      timer: 2 + i * 5 + Math.random() * 4,
      active: false,
      progress: 0,
      start: new THREE.Vector3(),
      vel: new THREE.Vector3()
    });
  }

  let currentMoodKey = 'dawn';
  let targetMood = MOODS.dawn;

  function setMood(key) {
    if (MOODS[key]) {
      currentMoodKey = key;
      targetMood = MOODS[key];
    }
  }

  function update(elapsed, dt, festivalBoost = 0) {
    skyUniforms.uTime.value = elapsed;
    starMat.uniforms.uTime.value = elapsed;
    skyUniforms.uFestivalBoost.value = THREE.MathUtils.lerp(
      skyUniforms.uFestivalBoost.value,
      festivalBoost,
      dt * 2.0
    );

    const lerpRate = Math.min(1, dt * 2.8);
    skyUniforms.uTopColor.value.lerp(targetMood.skyTop, lerpRate);
    skyUniforms.uMidColor.value.lerp(targetMood.skyMid, lerpRate);
    skyUniforms.uHorizonColor.value.lerp(targetMood.skyHorizon, lerpRate);
    skyUniforms.uAuroraA.value.lerp(targetMood.auroraA, lerpRate);
    skyUniforms.uAuroraB.value.lerp(targetMood.auroraB, lerpRate);
    skyUniforms.uAuroraIntensity.value = THREE.MathUtils.lerp(
      skyUniforms.uAuroraIntensity.value,
      targetMood.auroraIntensity,
      lerpRate
    );
    moonMat.opacity = THREE.MathUtils.lerp(moonMat.opacity, targetMood.moonOpacity, lerpRate);
    starMat.uniforms.uStarOpacity.value = THREE.MathUtils.lerp(
      starMat.uniforms.uStarOpacity.value,
      targetMood.starOpacity ?? 1.0,
      lerpRate
    );
    skyUniforms.uStarOpacity.value = starMat.uniforms.uStarOpacity.value;

    stars.rotation.y = elapsed * 0.004;

    // Update shooting stars
    for (const s of shootingStars) {
      if (!s.active) {
        s.timer -= dt;
        if (s.timer <= 0) {
          s.active = true;
          s.progress = 0;
          s.start.set(
            -55 + Math.random() * 110,
            28 + Math.random() * 35,
            -75 - Math.random() * 45
          );
          s.vel.set(42 + Math.random() * 18, -16 - Math.random() * 8, 0);
          s.mesh.position.copy(s.start);
        }
      } else {
        s.progress += dt * 1.15;
        s.mesh.position.addScaledVector(s.vel, dt);
        const fade = Math.sin(Math.min(1, s.progress) * Math.PI);
        s.mesh.material.opacity = fade * 0.85 * starMat.uniforms.uStarOpacity.value;
        if (s.progress >= 1) {
          s.active = false;
          s.mesh.material.opacity = 0;
          s.timer = 5 + Math.random() * 9;
        }
      }
    }
  }

  return {
    group,
    setMood,
    getMood: () => targetMood,
    getMoodKey: () => currentMoodKey,
    update
  };
}
