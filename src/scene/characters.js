import * as THREE from 'three';
import { sampleIslandHeight } from './city.js';

function tagInteractive(obj, data) {
  obj.userData = { ...obj.userData, ...data };
  obj.traverse((child) => {
    if (child.isMesh) {
      child.userData = { ...child.userData, ...data };
    }
  });
}

export function createCharacters(scene, cityAnchor, catRidgeY = 5.95) {
  const charGroup = new THREE.Group();
  cityAnchor.add(charGroup);

  const seaCreaturesGroup = new THREE.Group();
  scene.add(seaCreaturesGroup);

  // Shared materials
  const cloakMat = new THREE.MeshStandardMaterial({ color: '#273c6b', roughness: 0.72 });
  const cloakTrimMat = new THREE.MeshStandardMaterial({ color: '#d9a44a', roughness: 0.35, metalness: 0.7 });
  const warmCloakMat = new THREE.MeshStandardMaterial({ color: '#9c483d', roughness: 0.72 });
  const darkBootMat = new THREE.MeshStandardMaterial({ color: '#241c1a', roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#ffe1c6', roughness: 0.58 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#2c2233', roughness: 0.75 });
  const hatMat = new THREE.MeshStandardMaterial({ color: '#c89246', roughness: 0.68 });
  const rodMat = new THREE.MeshStandardMaterial({ color: '#d9a653', metalness: 0.65, roughness: 0.32 });
  const starGlowMat = new THREE.MeshBasicMaterial({ color: '#9cf7ff' });
  const goldGlowMat = new THREE.MeshBasicMaterial({ color: '#ffd978' });

  // Floating burst effects pool
  const fxGroup = new THREE.Group();
  cityAnchor.add(fxGroup);
  const fxParticles = [];
  const fxGeo = new THREE.OctahedronGeometry(0.105, 0);

  function spawnFxBurst(pos, colorHex = '#8ff7ff', count = 12) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending
      });
      const m = new THREE.Mesh(fxGeo, mat);
      m.position.copy(pos);
      fxGroup.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.45;
      fxParticles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 1.35 + Math.random() * 1.6, Math.sin(a) * spd),
        life: 1.8,
        maxLife: 1.8
      });
    }
  }

  // =========================================================================
  // 1. Star-Catching Fisherman「老诺亚」+ Curved Fishing Line + Jumping Star-Koi
  // =========================================================================
  const fisherGroup = new THREE.Group();
  fisherGroup.position.set(-0.68, 1.48, 3.85);
  fisherGroup.rotation.y = 0.25;
  charGroup.add(fisherGroup);

  const fisherHit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 1.45, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  fisherHit.position.y = 0.68;
  fisherGroup.add(fisherHit);

  // Articulated cloak, shoulder cape, belt, head, hat & arms
  const fBody = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.64, 12), cloakMat);
  fBody.position.y = 0.34;
  const fBelt = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.028, 6, 16), cloakTrimMat);
  fBelt.rotation.x = Math.PI / 2;
  fBelt.position.y = 0.36;
  const fCape = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.24, 12, 1, true), cloakMat);
  fCape.position.y = 0.56;
  const fHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), skinMat);
  fHead.position.y = 0.74;
  const fBeard = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 8), new THREE.MeshStandardMaterial({ color: '#e6ebf5', roughness: 0.8 }));
  fBeard.position.set(0, 0.64, 0.1);
  fBeard.rotation.x = Math.PI;
  const fHatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.038, 16), hatMat);
  fHatBrim.position.y = 0.85;
  const fHatTop = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.19, 14), hatMat);
  fHatTop.position.y = 0.96;

  // Side hip lantern
  const fHipLantern = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), goldGlowMat);
  fHipLantern.position.set(-0.22, 0.36, 0.08);
  fisherGroup.add(fBody, fBelt, fCape, fHead, fBeard, fHatBrim, fHatTop, fHipLantern);

  // Fishing rod pivot + arm
  const rodPivot = new THREE.Group();
  rodPivot.position.set(0.14, 0.54, 0.14);
  fisherGroup.add(rodPivot);

  const fArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.32, 8), cloakMat);
  fArm.position.set(0, 0.02, 0.12);
  fArm.rotation.x = Math.PI * 0.42;
  rodPivot.add(fArm);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.026, 1.75, 8), rodMat);
  rod.position.set(0, 0.62, 0.58);
  rod.rotation.x = 0.74;
  rodPivot.add(rod);

  // Catenary fishing line from rod tip down to glowing bobber
  const linePts = [
    new THREE.Vector3(0, 1.24, 1.15),
    new THREE.Vector3(0, 0.35, 1.28),
    new THREE.Vector3(0, -0.75, 1.35)
  ];
  const fishLineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
  const fishLine = new THREE.Line(
    fishLineGeo,
    new THREE.LineBasicMaterial({ color: '#b8f5ff', transparent: true, opacity: 0.72 })
  );
  rodPivot.add(fishLine);

  const lure = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldGlowMat);
  lure.position.set(0, -0.75, 1.35);
  rodPivot.add(lure);

  const fisherLight = new THREE.PointLight('#ffd27a', 1.8, 5.0);
  fisherLight.position.set(0.15, 0.9, 1.0);
  fisherGroup.add(fisherLight);

  // Jumping Luminous Star-Koi (arcs gracefully out of the water when fisherman is clicked!)
  const koiGroup = new THREE.Group();
  koiGroup.visible = false;
  charGroup.add(koiGroup);
  const koiMat = new THREE.MeshBasicMaterial({
    color: '#7ef7ff',
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending
  });
  const koiBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), koiMat);
  koiBody.scale.set(0.75, 0.95, 2.2);
  const koiTail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 6), goldGlowMat);
  koiTail.rotation.x = Math.PI * 0.5;
  koiTail.position.z = -0.38;
  koiGroup.add(koiBody, koiTail);

  tagInteractive(fisherGroup, {
    interactiveId: 'fisherman',
    icon: '🎣',
    title: '捞星渔夫「老诺亚」',
    hint: '点击甩出星光鱼竿，钓起跃出水面的发光星锦鲤'
  });

  // =========================================================================
  // 2. Kite-Flying Youth「小璃」+ Flowing Ribbon-Tail Manta Kite (Open front overlook terrace!)
  // =========================================================================
  const youthBaseY = sampleIslandHeight(4.1, 1.1) - 0.04;
  const youthGroup = new THREE.Group();
  youthGroup.position.set(4.1, youthBaseY, 1.1);
  youthGroup.rotation.y = 0.25;
  charGroup.add(youthGroup);

  const youthHit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 1.45, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  youthHit.position.y = 0.68;
  youthGroup.add(youthHit);

  const yBody = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.56, 12), warmCloakMat);
  yBody.position.y = 0.3;
  const yHead = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 12), skinMat);
  yHead.position.y = 0.7;
  const yHair = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  yHair.position.y = 0.72;
  const yScarf = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.042, 6, 14), goldGlowMat);
  yScarf.rotation.x = Math.PI / 2;
  yScarf.position.y = 0.58;
  const yScarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.03), goldGlowMat);
  yScarfTail.position.set(-0.12, 0.48, -0.08);
  yScarfTail.rotation.z = 0.4;

  // Articulated waving arms
  const yArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.3, 6), warmCloakMat);
  yArmL.position.set(-0.18, 0.52, 0.04);
  yArmL.rotation.z = 0.9;
  const yArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.3, 6), warmCloakMat);
  yArmR.position.set(0.18, 0.58, 0.08);
  yArmR.rotation.z = -1.2;
  youthGroup.add(yBody, yHead, yHair, yScarf, yScarfTail, yArmL, yArmR);

  // Glowing Manta-Ray Kite + Multi-segment flowing ribbon tail
  const kiteGroup = new THREE.Group();
  kiteGroup.position.set(-2.2, 6.2, -1.2);
  charGroup.add(kiteGroup);

  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, 0.6);
  kiteShape.quadraticCurveTo(0.85, 0.12, 0.5, -0.38);
  kiteShape.lineTo(0, -0.15);
  kiteShape.lineTo(-0.5, -0.38);
  kiteShape.quadraticCurveTo(-0.85, 0.12, 0, 0.6);

  const kiteMat = new THREE.MeshBasicMaterial({
    color: '#7ef6ff',
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  const kiteMesh = new THREE.Mesh(new THREE.ShapeGeometry(kiteShape), kiteMat);
  kiteMesh.rotation.x = -Math.PI * 0.35;
  kiteGroup.add(kiteMesh);

  const kiteTailSegs = [];
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075 - i * 0.01, 0),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#b88aff' : '#7ef6ff',
        transparent: true,
        opacity: 0.85 - i * 0.12,
        blending: THREE.AdditiveBlending
      })
    );
    seg.position.set(0, -0.25 - i * 0.24, -0.15 - i * 0.18);
    kiteGroup.add(seg);
    kiteTailSegs.push(seg);
  }

  const stringGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(4.25, youthBaseY + 0.62, 1.15),
    new THREE.Vector3(4.2, 7.45, 0.25)
  ]);
  const stringLine = new THREE.Line(
    stringGeo,
    new THREE.LineBasicMaterial({ color: '#b5f3ff', transparent: true, opacity: 0.55 })
  );
  charGroup.add(stringLine);

  tagInteractive(youthGroup, {
    interactiveId: 'kiteYouth',
    icon: '🪁',
    title: '追星少年「小璃」',
    hint: '点击牵动星纱风筝，让发光蝠鲼在星空中翻滚盘旋'
  });
  tagInteractive(kiteGroup, {
    interactiveId: 'kiteYouth',
    icon: '🪁',
    title: '星纱蝠鲼风筝',
    hint: '点击牵动风筝，在星空中划出流光回环'
  });

  // =========================================================================
  // 3. Bridge Lantern Keeper (Articulated walking stride + Spiraling Wish-Orb)
  // =========================================================================
  const keeperGroup = new THREE.Group();
  keeperGroup.position.set(1.35, 3.46, 0.15);
  charGroup.add(keeperGroup);

  const keeperHit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 1.45, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  keeperHit.position.y = 0.68;
  keeperGroup.add(keeperHit);

  const kLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.24, 6), darkBootMat);
  kLegL.position.set(-0.07, 0.12, 0);
  const kLegR = kLegL.clone();
  kLegR.position.x = 0.07;

  const kTorsoPivot = new THREE.Group();
  kTorsoPivot.position.y = 0.2;
  keeperGroup.add(kLegL, kLegR, kTorsoPivot);

  const kBody = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 12), cloakMat);
  kBody.position.y = 0.24;
  const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), skinMat);
  kHead.position.y = 0.58;
  const kHood = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.28, 10), cloakMat);
  kHood.position.set(0, 0.72, -0.03);
  kHood.rotation.x = -0.22;

  const kStaffGroup = new THREE.Group();
  kStaffGroup.position.set(0.22, 0.34, 0.1);
  const kStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 1.05, 6), rodMat);
  kStaff.position.y = 0.12;
  const kHook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI), rodMat);
  kHook.position.set(0, 0.64, 0.08);
  kHook.rotation.y = Math.PI * 0.5;
  const kLantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), goldGlowMat);
  kLantern.position.set(0, 0.54, 0.16);
  kStaffGroup.add(kStaff, kHook, kLantern);
  kTorsoPivot.add(kBody, kHead, kHood, kStaffGroup);

  // Spiraling golden wish-orbs launched by the keeper
  const wishOrbs = [];

  tagInteractive(keeperGroup, {
    interactiveId: 'keeper',
    icon: '🏮',
    title: '提灯守夜人',
    hint: '点击行礼举起星灯，向星河放飞旋转许愿光球'
  });

  // =========================================================================
  // 4. Rooftop Astral Cat「煤球」(Seated flush on 2-story cottage roof ridge!)
  // =========================================================================
  const catBaseY = catRidgeY;
  const catGroup = new THREE.Group();
  catGroup.position.set(-1.55, catBaseY, -0.48);
  charGroup.add(catGroup);

  const catHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  catHit.position.y = 0.22;
  catGroup.add(catHit);

  const catMat = new THREE.MeshStandardMaterial({
    color: '#ffae52',
    emissive: '#8f4412',
    emissiveIntensity: 0.32,
    roughness: 0.58
  });
  const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), catMat);
  catBody.scale.set(1.28, 0.88, 0.95);
  catBody.position.y = 0.18;
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 12), catMat);
  catHead.position.set(0.2, 0.3, 0);

  // Cute glowing cyan cat eyes + golden collar bell
  const catEyeGeo = new THREE.SphereGeometry(0.025, 6, 6);
  const catEyeL = new THREE.Mesh(catEyeGeo, starGlowMat);
  catEyeL.position.set(0.32, 0.33, 0.055);
  const catEyeR = catEyeL.clone();
  catEyeR.position.z = -0.055;
  const catBell = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), goldGlowMat);
  catBell.position.set(0.24, 0.18, 0);

  const earGeo = new THREE.ConeGeometry(0.055, 0.12, 4);
  const earL = new THREE.Mesh(earGeo, catMat);
  earL.position.set(0.2, 0.43, 0.065);
  const earR = earL.clone();
  earR.position.z = -0.065;

  const catTailPivot = new THREE.Group();
  catTailPivot.position.set(-0.22, 0.2, 0);
  const catTail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.042, 0.38, 8), catMat);
  catTail.position.set(-0.08, 0.16, 0);
  catTail.rotation.z = 0.55;
  const tailStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), starGlowMat);
  tailStar.position.set(-0.18, 0.34, 0);
  catTailPivot.add(catTail, tailStar);

  catGroup.add(catBody, catHead, catEyeL, catEyeR, catBell, earL, earR, catTailPivot);

  tagInteractive(catGroup, {
    interactiveId: 'cat',
    icon: '🐱',
    title: '屋檐星猫「煤球」',
    hint: '点击逗弄星猫，看它开心翻滚跳跃并抖落星尘音符'
  });

  // =========================================================================
  // 5. Circling Luminous Star-Birds (Tapered spirit-bird wings, soft cyan-gold glow!)
  // =========================================================================
  const starBirds = [];
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.04);
  wingShape.quadraticCurveTo(0.18, 0.12, 0.38, -0.02);
  wingShape.quadraticCurveTo(0.2, -0.08, 0, -0.04);
  wingShape.closePath();
  const birdWingGeo = new THREE.ShapeGeometry(wingShape);
  birdWingGeo.rotateX(-Math.PI / 2);

  const birdMat = new THREE.MeshBasicMaterial({
    color: '#9ceeff',
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  for (let i = 0; i < 5; i++) {
    const bg = new THREE.Group();
    const wL = new THREE.Mesh(birdWingGeo, birdMat);
    const wR = new THREE.Mesh(birdWingGeo, birdMat);
    wR.scale.x = -1;
    bg.add(wL, wR);
    charGroup.add(bg);
    starBirds.push({
      group: bg,
      wL,
      wR,
      radiusX: 5.5 + i * 1.4,
      radiusZ: 2.8 + (i % 3) * 1.1,
      baseY: 7.4 + i * 0.75,
      speed: 0.35 + i * 0.06,
      phase: (i / 5) * Math.PI * 2
    });
  }

  // =========================================================================
  // 6. Luxury Fresnel Glass Bioluminescent Jellyfish (Translucent center + glowing rim ribs!)
  // =========================================================================
  const jellyfishes = [];
  const jellyBellGeo = new THREE.SphereGeometry(0.56, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const jellyUniforms = { uTime: { value: 0 } };
  const jellyBellMat = new THREE.ShaderMaterial({
    uniforms: jellyUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - abs(dot(N, V)), 2.4);
        float angle = atan(vLocalPos.z, vLocalPos.x);
        float ribs = pow(0.5 + 0.5 * cos(angle * 8.0), 4.0);
        float rimBand = smoothstep(0.28, -0.05, vLocalPos.y);
        float pulse = 0.75 + 0.25 * sin(uTime * 2.4 - vLocalPos.y * 5.0);

        vec3 innerCol = vec3(0.18, 0.38, 0.85);
        vec3 rimCol = mix(vec3(0.35, 0.90, 1.0), vec3(0.75, 0.45, 1.0), rimBand);
        vec3 col = innerCol * 0.25 + rimCol * (fresnel * 0.95 + ribs * 0.35 + rimBand * 0.45) * pulse;
        float alpha = clamp(0.14 + fresnel * 0.65 + rimBand * 0.35 + ribs * 0.18, 0.0, 0.82);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  function createJellyfish(x, y, z, scale = 1.0, temporary = false) {
    const jg = new THREE.Group();
    jg.position.set(x, y, z);
    jg.scale.setScalar(scale);

    jg.add(new THREE.Mesh(jellyBellGeo, jellyBellMat));

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshBasicMaterial({
        color: '#a884ff',
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    core.position.y = 0.16;
    jg.add(core);

    const tentMat = new THREE.LineBasicMaterial({
      color: '#6ce2ff',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending
    });
    const tentacles = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = 0.22 + (i % 2) * 0.1;
      const pts = [];
      for (let k = 0; k < 7; k++) {
        pts.push(new THREE.Vector3(Math.cos(a) * r, -k * 0.24, Math.sin(a) * r));
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), tentMat);
      jg.add(line);
      tentacles.push({ line, a, r });
    }

    seaCreaturesGroup.add(jg);
    jellyfishes.push({
      group: jg,
      baseX: x,
      baseY: y,
      baseZ: z,
      phase: Math.random() * Math.PI * 2,
      tentacles,
      temporary,
      life: temporary ? 7.0 : 999
    });
  }

  createJellyfish(-12.5, 1.35, 6.2, 1.05);
  createJellyfish(-9.2, 2.3, -4.5, 0.72);
  createJellyfish(12.2, 1.25, 5.8, 1.15);
  createJellyfish(10.5, 2.1, -5.2, 0.78);
  createJellyfish(-4.5, 0.85, 8.8, 0.82);
  createJellyfish(4.8, 0.95, 9.2, 0.75);

  // =========================================================================
  // Interaction Triggers & Animation Loop
  // =========================================================================
  let fisherAnim = 0;
  let koiTimer = 0;
  let kiteAnim = 0;
  let keeperAnim = 0;
  let catAnim = 0;

  function triggerFisherman() {
    fisherAnim = 2.6;
    koiTimer = 1.9;
    koiGroup.visible = true;
    spawnFxBurst(new THREE.Vector3(-0.35, 1.6, 5.15), '#9cf8ff', 20);
    spawnFxBurst(new THREE.Vector3(-0.35, 2.2, 5.15), '#ffe082', 12);
  }

  function triggerKiteYouth() {
    kiteAnim = 3.2;
    spawnFxBurst(kiteGroup.position.clone(), '#b58cff', 20);
  }

  function triggerKeeper() {
    keeperAnim = 2.8;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({
        color: '#ffe082',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending
      })
    );
    const origin = keeperGroup.position.clone().add(new THREE.Vector3(0.2, 1.25, 0.2));
    orb.position.copy(origin);
    fxGroup.add(orb);
    wishOrbs.push({ mesh: orb, origin, age: 0, maxAge: 4.2 });
    spawnFxBurst(origin, '#ffd978', 14);
  }

  function triggerCat() {
    catAnim = 2.4;
    spawnFxBurst(catGroup.position.clone().add(new THREE.Vector3(0, 0.45, 0)), '#ffb7e2', 16);
  }

  function summonJellyfishAt(x, z) {
    createJellyfish(x, 0.3, z, 0.85 + Math.random() * 0.35, true);
  }

  function update(elapsed, dt, festivalBoost = 0) {
    // 1. Fisherman & Jumping Star-Koi
    fisherAnim = Math.max(0, fisherAnim - dt);
    const castSwing = fisherAnim > 0 ? -0.45 + Math.sin(fisherAnim * 5.2) * 0.45 : Math.sin(elapsed * 1.4) * 0.08;
    rodPivot.rotation.x = castSwing;
    const lureY = -0.75 + Math.sin(elapsed * 2.8) * 0.1 + (fisherAnim > 0 ? 0.95 : 0);
    lure.position.y = lureY;
    const lp = fishLineGeo.attributes.position.array;
    lp[4] = (1.24 + lureY) * 0.5 - 0.12;
    lp[7] = lureY;
    fishLineGeo.attributes.position.needsUpdate = true;
    fisherGroup.position.y = 1.48 + (fisherAnim > 0 ? Math.abs(Math.sin(fisherAnim * 6.0)) * 0.22 : 0);

    if (koiTimer > 0) {
      koiTimer -= dt;
      const p = 1.0 - Math.max(0, koiTimer / 1.9); // 0 -> 1
      koiGroup.position.set(
        -0.45 + p * 2.2,
        0.1 + Math.sin(p * Math.PI) * 2.65,
        5.15 + Math.sin(p * Math.PI) * 0.55
      );
      koiGroup.rotation.x = -Math.cos(p * Math.PI) * 0.95;
      koiGroup.rotation.y = Math.PI * 0.42;
      koiTail.rotation.y = Math.sin(elapsed * 22.0) * 0.38;
      if (koiTimer <= 0) {
        koiGroup.visible = false;
      }
    }

    // 2. Kite-Flying Youth & Ribbon-Tail Manta Kite (soars high & clear of rooftops!)
    kiteAnim = Math.max(0, kiteAnim - dt);
    const loopBoost = kiteAnim > 0 ? kiteAnim : festivalBoost * 1.5;
    youthGroup.position.y = youthBaseY + (kiteAnim > 0 ? Math.abs(Math.sin(kiteAnim * 7.5)) * 0.3 : 0);
    yArmL.rotation.z = 0.85 + Math.sin(elapsed * 3.0 + kiteAnim * 8.0) * (kiteAnim > 0 ? 0.55 : 0.15);
    yArmR.rotation.z = -1.15 - Math.cos(elapsed * 3.0 + kiteAnim * 8.0) * (kiteAnim > 0 ? 0.5 : 0.15);
    yScarfTail.rotation.z = 0.4 + Math.sin(elapsed * 4.2) * 0.22;

    const kx = 4.2 + Math.sin(elapsed * 0.85 + loopBoost * 2.2) * (1.05 + loopBoost * 0.4);
    const ky = 7.45 + Math.cos(elapsed * 1.15 + loopBoost * 2.6) * (0.45 + loopBoost * 0.35);
    const kz = 0.25 + Math.sin(elapsed * 0.65) * 0.85;
    kiteGroup.position.set(kx, ky, kz);
    kiteGroup.rotation.z = Math.sin(elapsed * 1.8) * 0.28 + (kiteAnim > 0 ? kiteAnim * 2.8 : 0);
    kiteTailSegs.forEach((seg, idx) => {
      seg.position.x = Math.sin(elapsed * 5.2 - idx * 0.7) * (0.08 + idx * 0.04);
    });

    const sPos = stringLine.geometry.attributes.position.array;
    sPos[0] = youthGroup.position.x + 0.15;
    sPos[1] = youthGroup.position.y + 0.62;
    sPos[2] = youthGroup.position.z + 0.05;
    sPos[3] = kx;
    sPos[4] = ky;
    sPos[5] = kz;
    stringLine.geometry.attributes.position.needsUpdate = true;

    // 3. Bridge Lantern Keeper (Walking stride + Bow salute + Spiraling Wish Orbs)
    keeperAnim = Math.max(0, keeperAnim - dt);
    if (keeperAnim <= 0) {
      const patrol = Math.sin(elapsed * 0.45);
      keeperGroup.position.x = 1.35 + patrol * 0.95;
      keeperGroup.rotation.y = Math.cos(elapsed * 0.45) > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const walkCycle = Math.sin(elapsed * 4.2);
      kLegL.rotation.x = walkCycle * 0.42;
      kLegR.rotation.x = -walkCycle * 0.42;
      kTorsoPivot.rotation.x = 0;
      kStaffGroup.rotation.x = Math.sin(elapsed * 2.1) * 0.08;
    } else {
      keeperGroup.rotation.y = 0;
      kLegL.rotation.x = 0;
      kLegR.rotation.x = 0;
      kTorsoPivot.rotation.x = Math.sin(Math.min(1, keeperAnim) * Math.PI) * 0.22;
      kStaffGroup.rotation.x = -0.32;
    }

    for (let i = wishOrbs.length - 1; i >= 0; i--) {
      const w = wishOrbs[i];
      w.age += dt;
      if (w.age >= w.maxAge) {
        fxGroup.remove(w.mesh);
        w.mesh.material.dispose();
        wishOrbs.splice(i, 1);
        continue;
      }
      const prog = w.age / w.maxAge;
      w.mesh.position.set(
        w.origin.x + Math.cos(w.age * 3.8) * (0.2 + prog * 0.7),
        w.origin.y + w.age * 1.9,
        w.origin.z + Math.sin(w.age * 3.8) * (0.2 + prog * 0.7)
      );
      w.mesh.material.opacity = (1.0 - prog) * 0.95;
    }

    // 4. Rooftop Astral Cat (Seated flush on catHouse roof ridge)
    catAnim = Math.max(0, catAnim - dt);
    catTailPivot.rotation.y = Math.sin(elapsed * 3.4) * 0.42;
    catTailPivot.rotation.z = Math.cos(elapsed * 2.2) * 0.14;
    if (catAnim > 0) {
      const hop = Math.abs(Math.sin(catAnim * 6.5));
      catGroup.position.y = catBaseY + hop * 0.42;
      catGroup.rotation.y += dt * 6.2;
      catGroup.rotation.z = Math.sin(catAnim * 6.5) * 0.25;
    } else {
      catGroup.position.y = catBaseY;
      catGroup.rotation.y = THREE.MathUtils.lerp(catGroup.rotation.y, 0.35, dt * 2.0);
      catGroup.rotation.z = THREE.MathUtils.lerp(catGroup.rotation.z, 0, dt * 4.0);
    }

    // 5. Circling Luminous Star-Birds
    for (const b of starBirds) {
      const t = elapsed * b.speed + b.phase;
      const nx = Math.cos(t) * b.radiusX;
      const nz = Math.sin(t * 2.0) * b.radiusZ;
      const ny = b.baseY + Math.sin(t * 1.7) * 0.65;
      const dx = -Math.sin(t) * b.radiusX * b.speed;
      const dz = Math.cos(t * 2.0) * b.radiusZ * b.speed * 2.0;
      b.group.position.set(nx, ny, nz);
      b.group.rotation.y = Math.atan2(dx, dz);
      const flap = Math.sin(elapsed * 9.5 + b.phase * 4.0) * 0.58;
      b.wL.rotation.z = flap;
      b.wR.rotation.z = -flap;
    }

    // 6. Fresnel Glass Bioluminescent Jellyfish + Sinuous Undulating Tentacles
    jellyUniforms.uTime.value = elapsed;
    for (let i = jellyfishes.length - 1; i >= 0; i--) {
      const j = jellyfishes[i];
      const pulse = Math.sin(elapsed * 1.9 + j.phase);
      j.group.scale.y = (0.92 + pulse * 0.14) * (j.temporary ? 0.95 : 1.0);
      j.group.scale.x = 1.05 - pulse * 0.09;
      j.group.scale.z = 1.05 - pulse * 0.09;

      // Sinuous fluid wave along tentacles
      for (const t of j.tentacles) {
        const arr = t.line.geometry.attributes.position.array;
        for (let k = 1; k < 7; k++) {
          const sway = Math.sin(elapsed * 2.6 - k * 0.55 + j.phase + t.a) * (0.04 * k);
          arr[k * 3] = Math.cos(t.a) * t.r + sway;
          arr[k * 3 + 2] = Math.sin(t.a) * t.r + sway * 0.7;
        }
        t.line.geometry.attributes.position.needsUpdate = true;
      }

      if (j.temporary) {
        j.life -= dt;
        j.group.position.y += dt * 0.55;
        j.group.position.x -= dt * 0.45;
        if (j.life <= 0) {
          seaCreaturesGroup.remove(j.group);
          jellyfishes.splice(i, 1);
          continue;
        }
      } else {
        j.group.position.y = j.baseY + Math.sin(elapsed * 0.95 + j.phase) * 0.42;
        j.group.position.x = j.baseX + Math.cos(elapsed * 0.42 + j.phase) * 0.75;
      }
      j.group.rotation.y = elapsed * 0.22 + j.phase;
    }

    // 7. Character FX Particles
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        fxGroup.remove(p.mesh);
        p.mesh.material.dispose();
        fxParticles.splice(i, 1);
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.y -= 1.2 * dt;
      p.mesh.rotation.y += dt * 4.0;
      p.mesh.material.opacity = p.life / p.maxLife;
    }
  }

  return {
    triggerFisherman,
    triggerKiteYouth,
    triggerKeeper,
    triggerCat,
    summonJellyfishAt,
    update
  };
}
