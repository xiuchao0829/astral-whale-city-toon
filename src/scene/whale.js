import * as THREE from 'three';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Computes whale cross-section profile along normalized u in [0, 1]
 * u = 0 is tail peduncle tip (x = -13.2), u = 1 is snout tip (x = +11.6)
 */
function sampleWhaleProfile(u) {
  const x = THREE.MathUtils.lerp(-13.2, 11.6, u);

  // Horizontal half-width (z)
  let width = 0;
  if (u < 0.35) {
    // Peduncle tapering up into torso
    width = 0.42 + Math.pow(u / 0.35, 1.35) * 3.15;
  } else if (u < 0.78) {
    // Broad main body
    const t = (u - 0.35) / 0.43;
    width = 3.57 + Math.sin(t * Math.PI) * 0.65;
  } else {
    // Broad rounded whale snout
    const t = (u - 0.78) / 0.22;
    width = 3.57 * Math.pow(Math.max(0.001, 1 - t * t), 0.52);
  }

  // Vertical height (top & bottom separately for realistic whale profile)
  let topY = 0;
  let botY = 0;
  if (u < 0.34) {
    const t = u / 0.34;
    // Tail peduncle rises slightly toward the rear fluke like V1
    const tailLift = (1 - t) * 1.45;
    topY = 0.5 + tailLift + Math.pow(t, 1.4) * 2.45;
    botY = -0.3 + tailLift - Math.pow(t, 1.2) * 1.65;
  } else if (u < 0.76) {
    const t = (u - 0.34) / 0.42;
    // Broad gentle dorsal arch for the city
    topY = 2.95 + Math.sin(t * Math.PI) * 0.42 - t * 0.38;
    botY = -1.95 - Math.sin(t * Math.PI) * 0.55;
  } else {
    const t = (u - 0.76) / 0.24;
    const round = Math.pow(Math.max(0.001, 1 - t * t), 0.56);
    topY = 0.65 + (2.57 - 0.65) * round;
    botY = 0.45 + (-1.95 - 0.45) * Math.pow(Math.max(0.001, 1 - t * t), 0.62);
  }

  return { x, width, topY, botY };
}

function buildWhaleBodyGeometry() {
  const segsU = 96;
  const segsV = 48;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segsU; i++) {
    const u = i / segsU;
    const { x, width, topY, botY } = sampleWhaleProfile(u);
    const centerY = (topY + botY) * 0.5;
    const halfH = (topY - botY) * 0.5;

    for (let j = 0; j <= segsV; j++) {
      const v = j / segsV;
      const angle = v * Math.PI * 2; // 0 = top, PI/2 = +Z side, PI = bottom, 3PI/2 = -Z side
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      // Slightly flatten top dorsal saddle in mid-body so city sits naturally
      let yNorm = cosA;
      if (cosA > 0 && u > 0.28 && u < 0.8) {
        const saddleAmt = smoothstep(0.28, 0.4, u) * (1 - smoothstep(0.7, 0.82, u));
        yNorm = THREE.MathUtils.lerp(cosA, Math.pow(cosA, 0.72), saddleAmt * 0.55);
      }

      // Subtle ventral throat pleats on underside of front half
      let pleatOffset = 0;
      if (cosA < -0.15 && u > 0.42 && u < 0.96) {
        const pleatMask = smoothstep(-0.15, -0.5, cosA) * smoothstep(0.42, 0.56, u) * (1 - smoothstep(0.9, 0.98, u));
        pleatOffset = Math.sin(sinA * 22.0) * 0.09 * pleatMask;
      }

      // Slight mouth line crease near snout
      let mouthIndent = 0;
      if (u > 0.72 && Math.abs(cosA + 0.08) < 0.18) {
        const mMask = smoothstep(0.72, 0.84, u) * (1 - Math.abs(cosA + 0.08) / 0.18);
        mouthIndent = -0.14 * mMask * Math.abs(sinA);
      }

      const y = centerY + yNorm * halfH + pleatOffset;
      const z = sinA * (width + mouthIndent);

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < segsU; i++) {
    for (let j = 0; j < segsV; j++) {
      const a = i * (segsV + 1) + j;
      const b = (i + 1) * (segsV + 1) + j;
      const c = (i + 1) * (segsV + 1) + (j + 1);
      const d = i * (segsV + 1) + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildTailFlukeGeometry() {
  // Swept crescent whale flukes centered at origin, extending in -X and ±Z
  const shape = new THREE.Shape();
  shape.moveTo(0.8, 0.0);
  shape.bezierCurveTo(0.4, 1.4, -0.6, 3.6, -2.9, 4.9);
  shape.bezierCurveTo(-3.4, 4.5, -2.5, 2.5, -1.7, 1.0);
  shape.bezierCurveTo(-1.4, 0.35, -1.9, 0.12, -2.2, 0.0);
  shape.bezierCurveTo(-1.9, -0.12, -1.4, -0.35, -1.7, -1.0);
  shape.bezierCurveTo(-2.5, -2.5, -3.4, -4.5, -2.9, -4.9);
  shape.bezierCurveTo(-0.6, -3.6, 0.4, -1.4, 0.8, 0.0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.18,
    bevelSegments: 4,
    curveSegments: 24
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.12, 0);

  // Subtle organic upward curl at fluke tips
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const x = pos.getX(i);
    const y = pos.getY(i);
    const tipAmt = Math.min(1, Math.abs(z) / 4.8);
    // Taper thickness toward tips
    const newY = y * (1 - tipAmt * 0.65) + Math.pow(tipAmt, 2.0) * 0.55 - Math.max(0, -x) * 0.06;
    pos.setY(i, newY);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPectoralFinGeometry(side = 1) {
  // Graceful long humpback pectoral fin extending in -X and +side*Z
  const shape = new THREE.Shape();
  shape.moveTo(1.2, 0);
  shape.bezierCurveTo(1.0, 1.5, -0.8, 4.2, -3.8, 5.6);
  shape.bezierCurveTo(-4.4, 5.5, -4.1, 4.4, -3.1, 3.2);
  shape.bezierCurveTo(-2.2, 2.0, -1.5, 0.8, -1.0, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.14,
    bevelSegments: 3,
    curveSegments: 20
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.09, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const y = pos.getY(i);
    const tip = Math.min(1, Math.abs(z) / 5.5);
    const curvedY = y * (1 - tip * 0.68) - Math.pow(tip, 1.5) * 1.1;
    pos.setY(i, curvedY);
    if (side < 0) pos.setZ(i, -z);
  }
  if (side < 0) {
    // Flip triangle winding after Z mirror
    const idx = geo.index;
    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        const tmp = idx.getX(i + 1);
        idx.setX(i + 1, idx.getX(i + 2));
        idx.setX(i + 2, tmp);
      }
      idx.needsUpdate = true;
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
        pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
        pos.setXYZ(i + 2, x1, y1, z1);
      }
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export function createWhale(scene) {
  const whaleRoot = new THREE.Group();
  scene.add(whaleRoot);

  // Anchor for the city on the whale's back (tracks gentle heave/pitch without tail distortion)
  const cityAnchor = new THREE.Group();
  whaleRoot.add(cityAnchor);

  const whaleUniforms = {
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uPulseOrigin: { value: 0.9 },
    uFestivalBoost: { value: 0 },
    uBellyGlow: { value: 1.0 },
    uInkMode: { value: 1.0 },
    uLightDir: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() }
  };

  const whaleMat = new THREE.ShaderMaterial({
    uniforms: whaleUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;

        // Graceful swimming undulation: calm under the city, stronger toward tail (-X)
        float tailWeight = smoothstep(-2.5, -13.5, pos.x);
        float swimWaveY = sin(pos.x * 0.26 + uTime * 1.45) * 0.92 * tailWeight;
        float swimWaveZ = cos(pos.x * 0.22 + uTime * 1.05) * 0.35 * tailWeight;
        pos.y += swimWaveY;
        pos.z += swimWaveZ;

        vLocalPos = pos;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPulse;
      uniform float uFestivalBoost;
      uniform float uBellyGlow;
      uniform float uInkMode;
      uniform vec3 uLightDir;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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

      float hash3(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.2);

        // 2D Anime Cel-Shaded Whale Palette (bright storybook ocean-blue by day, starlit indigo by night)
        float bellyFactor = smoothstep(-0.25, -1.65, vLocalPos.y);
        vec3 dayDorsal = vec3(0.18, 0.44, 0.76);
        vec3 dayFlank  = vec3(0.28, 0.58, 0.88);
        vec3 dayBelly  = vec3(0.76, 0.90, 0.98);

        vec3 nightDorsal = vec3(0.06, 0.14, 0.34);
        vec3 nightFlank  = vec3(0.10, 0.24, 0.50);
        vec3 nightBelly  = vec3(0.26, 0.56, 0.78);

        vec3 dorsalCol = mix(dayDorsal, nightDorsal, uBellyGlow);
        vec3 flankCol  = mix(dayFlank,  nightFlank,  uBellyGlow);
        vec3 bellyCol  = mix(dayBelly,  nightBelly,  uBellyGlow);

        // Crisp 2-tone body-to-belly separation like hand-drawn anime creatures
        float flankBand = smoothstep(1.9, 0.2, vLocalPos.y);
        float bellyCut  = smoothstep(0.38, 0.46, bellyFactor);
        vec3 baseCol = mix(dorsalCol, flankCol, flankBand);
        baseCol = mix(baseCol, bellyCol, bellyCut);

        // Stepped 3-band Cel Shading (Shadow / Midtone / Highlight)
        float ndl = dot(N, uLightDir);
        float celBand = ndl > 0.48 ? 1.12 : (ndl > 0.02 ? 0.92 : 0.66);
        // Crisp anime specular pill highlight
        vec3 H = normalize(uLightDir + V);
        float specMask = step(0.955, max(dot(N, H), 0.0));
        vec3 col = baseCol * celBand + vec3(0.85, 0.96, 1.0) * specMask * mix(0.28, 0.16, uBellyGlow);

        // Stylized ventral throat pleat ink lines
        float pleatLines = smoothstep(0.65, 0.95, 0.5 + 0.5 * sin(vLocalPos.z * 14.0));
        float throatMask = smoothstep(-0.3, -1.5, vLocalPos.y) * smoothstep(-0.5, 5.0, vLocalPos.x);
        col = mix(col, col * 0.82, throatMask * pleatLines * (1.0 - uBellyGlow) * 0.55);
        col += vec3(0.22, 0.76, 0.95) * throatMask * pleatLines * 0.32 * uBellyGlow;

        // Crisp starlight speckles (subtle cream freckles by day, glowing star dots by night)
        vec3 g1 = vLocalPos * 2.6;
        vec3 c1 = floor(g1);
        vec3 f1 = fract(g1) - 0.5;
        float r1 = hash3(c1);
        float s1 = smoothstep(0.15, 0.08, length(f1)) * step(0.85, r1);
        float tw1 = 0.65 + 0.35 * sin(uTime * 3.1 + r1 * 30.0);

        vec3 g2 = vLocalPos * 5.0;
        vec3 c2 = floor(g2);
        vec3 f2 = fract(g2) - 0.5;
        float r2 = hash3(c2 + 19.3);
        float s2 = smoothstep(0.14, 0.07, length(f2)) * step(0.90, r2);
        float tw2 = 0.65 + 0.35 * cos(uTime * 2.4 + r2 * 40.0);

        vec3 dotCol = mix(vec3(0.88, 0.97, 1.0), vec3(0.70, 0.98, 1.0), uBellyGlow);
        col += dotCol * (s1 * tw1 * mix(0.32, 0.95, uBellyGlow) + s2 * tw2 * mix(0.22, 0.70, uBellyGlow));

        // Stylized flowing energy ribbon along flanks (subtle in daytime, luminous at night/pulse)
        float streamY = vLocalPos.y * 2.8 + sin(vLocalPos.x * 0.25) * 0.7;
        float nWarp = noise(vec2(vLocalPos.x * 0.35 - uTime * 0.18, vLocalPos.y * 0.9)) * 2.4;
        float filigree = step(0.76, exp(-pow(sin(streamY + nWarp) * 5.2, 2.0))) * smoothstep(2.0, -0.2, vLocalPos.y) * smoothstep(-1.7, -0.2, vLocalPos.y);
        vec3 veinCol = mix(vec3(0.55, 0.92, 1.0), vec3(0.68, 0.55, 1.0), smoothstep(6.0, -10.0, vLocalPos.x));
        col = mix(col, veinCol, filigree * (mix(0.14, 0.42, uBellyGlow) + uPulse * 0.38 + uFestivalBoost * 0.32));

        // Nighttime glowing rim + Crisp 2D Ink Outline Silhouette!
        vec3 nightRim = mix(vec3(0.30, 0.88, 1.0), vec3(0.68, 0.48, 1.0), smoothstep(6.0, -13.0, vLocalPos.x));
        col += nightRim * fresnel * (0.65 * uBellyGlow + uPulse * 0.45 + uFestivalBoost * 0.35);

        // Hand-drawn dark charcoal-indigo ink contour along silhouette edge (scales with ink/soft mode)
        float inkOuter = mix(0.24, 0.34, uInkMode);
        float inkInner = mix(0.15, 0.22, uInkMode);
        float inkEdge = smoothstep(inkOuter, inkInner, ndv);
        vec3 inkCol = mix(vec3(0.08, 0.10, 0.18), vec3(0.03, 0.05, 0.13), uBellyGlow);
        col = mix(col, inkCol, inkEdge * mix(0.82, 0.96, uInkMode));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  // Main body mesh
  const bodyGeo = buildWhaleBodyGeometry();
  const bodyMesh = new THREE.Mesh(bodyGeo, whaleMat);
  bodyMesh.userData = {
    interactiveId: 'whale',
    icon: '🐳',
    title: '星海巨鲸「阿斯特拉」',
    hint: '点击唤醒深海鲸鸣与星尘彩虹喷泉'
  };
  whaleRoot.add(bodyMesh);

  // Translucent luminous fin material
  const finMat = new THREE.ShaderMaterial({
    uniforms: whaleUniforms,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPulse;
      uniform float uFestivalBoost;
      uniform float uBellyGlow;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = abs(dot(N, V));
        float edgeDist = smoothstep(0.8, 5.0, length(vLocalPos.xz));
        vec3 dayBase = mix(vec3(0.22, 0.50, 0.82), vec3(0.42, 0.76, 0.96), step(0.45, edgeDist));
        vec3 nightBase = mix(vec3(0.06, 0.16, 0.42), vec3(0.18, 0.45, 0.76), step(0.45, edgeDist));
        vec3 col = mix(dayBase, nightBase, uBellyGlow);
        vec3 nightRim = mix(vec3(0.28, 0.86, 1.0), vec3(0.62, 0.42, 0.96), edgeDist);
        col += nightRim * pow(1.0 - ndv, 2.5) * (0.55 * uBellyGlow + uPulse * 0.35 + uFestivalBoost * 0.25);
        // Dark ink contour edge on fins
        float ink = smoothstep(0.28, 0.16, ndv);
        col = mix(col, vec3(0.11, 0.15, 0.25), ink * 0.85);
        gl_FragColor = vec4(col, 0.96);
      }
    `
  });

  // Tail fluke pivot at rear peduncle tip
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-13.0, 1.55, 0);
  const tailFluke = new THREE.Mesh(buildTailFlukeGeometry(), finMat);
  tailFluke.userData = bodyMesh.userData;
  tailPivot.add(tailFluke);
  whaleRoot.add(tailPivot);

  // Left & Right Pectoral Fins (positioned cleanly beneath the waterline & below moored rowboat)
  const leftFinPivot = new THREE.Group();
  leftFinPivot.position.set(2.8, -0.92, 3.2);
  const leftFin = new THREE.Mesh(buildPectoralFinGeometry(1), finMat);
  leftFin.userData = bodyMesh.userData;
  leftFinPivot.add(leftFin);
  whaleRoot.add(leftFinPivot);

  const rightFinPivot = new THREE.Group();
  rightFinPivot.position.set(2.8, -0.92, -3.2);
  const rightFin = new THREE.Mesh(buildPectoralFinGeometry(-1), finMat);
  rightFin.userData = bodyMesh.userData;
  rightFinPivot.add(rightFin);
  whaleRoot.add(rightFinPivot);

  // Subtle, naturalistic almond-shaped dark glossy whale eyes (flush with cheek contour)
  const eyeSocketMat = new THREE.MeshPhysicalMaterial({
    color: '#030814',
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });
  const eyeGlintMat = new THREE.MeshBasicMaterial({
    color: '#cceeff',
    transparent: true,
    opacity: 0.72
  });

  function buildWhaleEye(side = 1) {
    const eg = new THREE.Group();
    // Nestled right behind the mouth corner, flush with the cheek surface
    eg.position.set(7.45, 0.42, side * 3.24);
    eg.rotation.y = side > 0 ? 0.34 : Math.PI - 0.34;
    eg.rotation.z = -0.08;

    // Sleek almond-shaped glossy obsidian cornea
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), eyeSocketMat);
    cornea.scale.set(1.25, 0.72, 0.32);
    eg.add(cornea);

    // Tiny subtle wet specular catchlight
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeGlintMat);
    glint.position.set(0.055, 0.032, 0.048);
    eg.add(glint);

    eg.userData = bodyMesh.userData;
    return eg;
  }

  whaleRoot.add(buildWhaleEye(1), buildWhaleEye(-1));

  // Interactive Rainbow Starlight Water Spout (600 glowing soft-orb particles from blowhole)
  const spoutCount = 600;
  const spoutPos = new Float32Array(spoutCount * 3);
  const spoutCol = new Float32Array(spoutCount * 3);
  const spoutVel = [];
  const spoutLife = new Float32Array(spoutCount);

  const spoutPalette = [
    new THREE.Color('#66f7ff'),
    new THREE.Color('#e0fcff'),
    new THREE.Color('#c28bff'),
    new THREE.Color('#ffe085'),
    new THREE.Color('#6affd6')
  ];

  for (let i = 0; i < spoutCount; i++) {
    spoutPos[i * 3] = 9.5;
    spoutPos[i * 3 + 1] = -20;
    spoutPos[i * 3 + 2] = 0;
    const c = spoutPalette[i % spoutPalette.length];
    spoutCol[i * 3] = c.r;
    spoutCol[i * 3 + 1] = c.g;
    spoutCol[i * 3 + 2] = c.b;
    spoutVel.push(new THREE.Vector3());
    spoutLife[i] = 0;
  }

  // Soft circular glow texture for water spout orbs
  const orbCanvas = document.createElement('canvas');
  orbCanvas.width = 64;
  orbCanvas.height = 64;
  const orbCtx = orbCanvas.getContext('2d');
  const orbGrad = orbCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  orbGrad.addColorStop(0, 'rgba(255,255,255,1)');
  orbGrad.addColorStop(0.45, 'rgba(210,248,255,0.75)');
  orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
  orbCtx.fillStyle = orbGrad;
  orbCtx.fillRect(0, 0, 64, 64);
  const orbTex = new THREE.CanvasTexture(orbCanvas);

  const spoutGeo = new THREE.BufferGeometry();
  spoutGeo.setAttribute('position', new THREE.BufferAttribute(spoutPos, 3));
  spoutGeo.setAttribute('color', new THREE.BufferAttribute(spoutCol, 3));

  const spoutMat = new THREE.PointsMaterial({
    size: 0.72,
    map: orbTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const spoutPoints = new THREE.Points(spoutGeo, spoutMat);
  whaleRoot.add(spoutPoints);

  let spoutTimer = 0;
  let pulseEnergy = 0;
  let surgeEnergy = 0;

  function triggerSpout() {
    spoutTimer = 4.2;
    pulseEnergy = 1.4;
    surgeEnergy = 1.0;
  }

  function update(elapsed, dt, festivalBoost = 0, bellyGlow = 1.0) {
    whaleUniforms.uTime.value = elapsed;
    whaleUniforms.uFestivalBoost.value = THREE.MathUtils.lerp(
      whaleUniforms.uFestivalBoost.value,
      festivalBoost,
      dt * 2.0
    );
    whaleUniforms.uBellyGlow.value = THREE.MathUtils.lerp(
      whaleUniforms.uBellyGlow.value,
      bellyGlow,
      Math.min(1, dt * 1.8)
    );

    pulseEnergy = Math.max(0, pulseEnergy - dt * 0.55);
    surgeEnergy = Math.max(0, surgeEnergy - dt * 0.42);
    whaleUniforms.uPulse.value = pulseEnergy;

    // Gentle living breathing & swimming heave
    const heave = Math.sin(elapsed * 0.85) * 0.24 + Math.sin(surgeEnergy * Math.PI) * 0.45;
    const pitch = Math.sin(elapsed * 0.85 - 0.6) * 0.024 + Math.sin(surgeEnergy * Math.PI) * 0.032;
    const roll = Math.cos(elapsed * 0.55) * 0.018;

    whaleRoot.position.y = 0.28 + heave;
    whaleRoot.rotation.z = pitch;
    whaleRoot.rotation.x = roll;

    // Tail fluke follows spine wave seamlessly
    const tailWaveY = Math.sin(-13.0 * 0.26 + elapsed * 1.45) * 0.92;
    const tailWaveZ = cosApprox(-13.0 * 0.22 + elapsed * 1.05) * 0.35;
    tailPivot.position.y = 1.55 + tailWaveY;
    tailPivot.position.z = tailWaveZ;
    tailPivot.rotation.z = Math.cos(-13.0 * 0.26 + elapsed * 1.45) * 0.22;

    // Graceful pectoral fin swimming stroke (stays smoothly under waterline, never clipping rowboat)
    const finStroke = Math.sin(elapsed * 1.05) * 0.1 + surgeEnergy * 0.08;
    leftFinPivot.rotation.x = 0.06 + finStroke;
    leftFinPivot.rotation.y = 0.12 + Math.cos(elapsed * 1.05) * 0.06;
    rightFinPivot.rotation.x = -0.06 - finStroke;
    rightFinPivot.rotation.y = -0.12 - Math.cos(elapsed * 1.05) * 0.06;

    // Update rainbow starlight spout particles
    const posArr = spoutGeo.attributes.position.array;
    const activeEmit = spoutTimer > 0 || festivalBoost > 0.3;
    if (spoutTimer > 0) spoutTimer -= dt;

    for (let i = 0; i < spoutCount; i++) {
      if (spoutLife[i] <= 0) {
        if (activeEmit && Math.random() < 0.34) {
          spoutLife[i] = 1.9 + Math.random() * 1.4;
          posArr[i * 3] = 9.5 + (Math.random() - 0.5) * 0.32;
          posArr[i * 3 + 1] = 2.4;
          posArr[i * 3 + 2] = (Math.random() - 0.5) * 0.32;

          const angle = Math.random() * Math.PI * 2;
          const spread = 0.8 + Math.random() * 2.2;
          spoutVel[i].set(
            Math.cos(angle) * spread + 0.4,
            10.2 + Math.random() * 5.2,
            Math.sin(angle) * spread
          );
        } else {
          posArr[i * 3 + 1] = -30;
        }
      } else {
        spoutLife[i] -= dt;
        spoutVel[i].y -= 6.4 * dt;
        posArr[i * 3] += spoutVel[i].x * dt;
        posArr[i * 3 + 1] += spoutVel[i].y * dt;
        posArr[i * 3 + 2] += spoutVel[i].z * dt;
        if (posArr[i * 3 + 1] < -0.5) {
          spoutLife[i] = 0;
          posArr[i * 3 + 1] = -30;
        }
      }
    }
    spoutGeo.attributes.position.needsUpdate = true;
  }

  return {
    root: whaleRoot,
    cityAnchor,
    whaleMat,
    finMat,
    triggerSpout,
    setInkMode: (isInk) => {
      whaleUniforms.uInkMode.value = isInk ? 1.0 : 0.0;
    },
    getGlowBoost: () => pulseEnergy * 0.75,
    update
  };
}

function cosApprox(v) {
  return Math.cos(v);
}
