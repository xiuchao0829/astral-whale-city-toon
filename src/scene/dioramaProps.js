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

/**
 * Clean, terrain-grounded miniature diorama props for The Astral Whale City:
 * - Zero fence/stair collisions (open gateway at top of cliff staircase!)
 * - Zero festoon cables slicing through cottage walls (only clean post-to-post spans!)
 * - Terrain-sampled benches, barrels, signposts, street lamps, bushes, wildflowers & vines
 * - Moored bobbing rowboat at the fisherman's pier
 */
export function createDioramaProps(cityAnchor) {
  const group = new THREE.Group();
  cityAnchor.add(group);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b472f', roughness: 0.84, metalness: 0.04 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#472f20', roughness: 0.88 });
  const stoneStepMat = new THREE.MeshStandardMaterial({ color: '#c4cddb', roughness: 0.82 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#4c4945', roughness: 0.72, metalness: 0.28 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#242c3c', roughness: 0.8 });
  const warmBulbMat = new THREE.MeshStandardMaterial({
    color: '#ffefc4',
    emissive: '#ffaa38',
    emissiveIntensity: 1.5,
    roughness: 0.2
  });
  const bushMatA = new THREE.MeshStandardMaterial({ color: '#3b755b', roughness: 0.88, flatShading: true });
  const bushMatB = new THREE.MeshStandardMaterial({ color: '#4d8a64', roughness: 0.88, flatShading: true });
  const vineMat = new THREE.MeshStandardMaterial({ color: '#38704e', roughness: 0.88 });

  // =========================================================================
  // 1. Complete, Fully-Supported Timber & Stone Staircases (Zero floating!)
  // =========================================================================
  function buildSupportedStaircase(start, end, stepCount = 12, width = 0.56, addUndersideBeams = true) {
    const sg = new THREE.Group();
    const dir = new THREE.Vector3().subVectors(end, start);
    const yaw = Math.atan2(dir.x, dir.z);

    const railPtsL = [];
    const railPtsR = [];
    const stringerL = [];
    const stringerR = [];

    for (let i = 0; i < stepCount; i++) {
      const t = i / (stepCount - 1);
      const pos = new THREE.Vector3().lerpVectors(start, end, t);
      const step = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, 0.24), stoneStepMat);
      step.position.copy(pos);
      step.rotation.y = yaw;
      sg.add(step);

      for (const side of [-1, 1]) {
        const edgeOff = new THREE.Vector3(side * (width * 0.46), 0, 0).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          yaw
        );
        const edgePt = pos.clone().add(edgeOff);
        if (side < 0) stringerL.push(edgePt.clone().add(new THREE.Vector3(0, -0.06, 0)));
        else stringerR.push(edgePt.clone().add(new THREE.Vector3(0, -0.06, 0)));

        if (i % 3 === 0 || i === stepCount - 1) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.46, 6), woodMat);
          post.position.copy(edgePt).add(new THREE.Vector3(0, 0.24, 0));
          sg.add(post);

          // Grounded support pillars on lower steps so stairs connect solidly to the cliff/pier!
          if (addUndersideBeams && i > 0 && i % 4 === 0) {
            const support = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.05, 6), darkWoodMat);
            support.position.copy(edgePt).add(new THREE.Vector3(0, -0.52, 0));
            sg.add(support);
          }

          const railTop = edgePt.clone().add(new THREE.Vector3(0, 0.44, 0));
          if (side < 0) railPtsL.push(railTop);
          else railPtsR.push(railTop);
        }
      }
    }

    if (railPtsL.length >= 2) {
      sg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsL), 18, 0.02, 5, false), woodMat));
      sg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsR), 18, 0.02, 5, false), woodMat));
      sg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringerL), 18, 0.045, 5, false), darkWoodMat));
      sg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringerR), 18, 0.045, 5, false), darkWoodMat));
    }
    group.add(sg);
  }

  // Cliff staircase cleanly descending from the stone cottage terrace RIGHT ONTO the wooden pier!
  buildSupportedStaircase(
    new THREE.Vector3(-0.95, sampleIslandHeight(-0.95, 1.85), 1.88),
    new THREE.Vector3(-0.78, 1.46, 3.38),
    13,
    0.54,
    true
  );

  // Gentle east bridge exit steps down onto the right Windmill terrace (matching concept render!)
  buildSupportedStaircase(
    new THREE.Vector3(2.95, 3.3, 0.35),
    new THREE.Vector3(3.45, sampleIslandHeight(3.45, 0.85), 0.85),
    5,
    0.58,
    false
  );

  // West bridge approach walkway connecting the west bridge end cleanly onto the West Island plaza (no air gap!)
  buildSupportedStaircase(
    new THREE.Vector3(-0.08, 3.41, 0.34),
    new THREE.Vector3(-0.92, sampleIslandHeight(-0.92, 0.42) - 0.04, 0.42),
    6,
    0.54,
    true
  );

  // =========================================================================
  // 2. Terrain-Grounded Wooden Cliff Fences (Clean gateway — never blocking stairs!)
  // =========================================================================
  function buildFenceRun(xzPoints) {
    const fg = new THREE.Group();
    const upperRail = [];
    const lowerRail = [];
    for (const [x, z] of xzPoints) {
      const y = sampleIslandHeight(x, z) - 0.04;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), woodMat);
      post.position.set(x, y + 0.18, z);
      fg.add(post);
      upperRail.push(new THREE.Vector3(x, y + 0.34, z));
      lowerRail.push(new THREE.Vector3(x, y + 0.18, z));
    }
    fg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperRail), 20, 0.02, 5, false), woodMat));
    fg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerRail), 20, 0.016, 5, false), woodMat));
    group.add(fg);
  }

  // Left side of front stone cottage (stops neatly at x = -1.35 leaving an open stair gateway!)
  buildFenceRun([
    [-2.25, 1.78],
    [-1.78, 1.92],
    [-1.32, 1.92]
  ]);
  // Right side of front stone cottage (starts neatly at x = -0.58 after the stair gateway!)
  buildFenceRun([
    [-0.58, 1.88],
    [-0.12, 1.58]
  ]);
  // Right headland scenic overlook fence
  buildFenceRun([
    [3.65, 1.48],
    [4.65, 1.62],
    [5.65, 1.42],
    [6.45, 1.18]
  ]);

  // =========================================================================
  // 3. Clean Open-Air Festoon String Lights (ONLY across the Stone Arch Bridge & Promenade!)
  // =========================================================================
  const festoonBulbs = [];

  function buildFestoonString(pA, pB, sag = 0.34, bulbCount = 6) {
    const mid = new THREE.Vector3().lerpVectors(pA, pB, 0.5);
    mid.y -= sag;
    const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.014, 4, false), wireMat));

    for (let i = 1; i <= bulbCount; i++) {
      const pt = curve.getPoint(i / (bulbCount + 1));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 7, 7), warmBulbMat);
      bulb.position.set(pt.x, pt.y - 0.035, pt.z);
      group.add(bulb);
      festoonBulbs.push({ mesh: bulb, phase: Math.random() * Math.PI * 2 });
    }
  }

  // Iconic concept-render festoon string lights gracefully arching over the Stone Arch Bridge!
  buildFestoonString(new THREE.Vector3(0.28, 4.05, 0.76), new THREE.Vector3(2.62, 4.05, 0.76), 0.32, 7);
  buildFestoonString(new THREE.Vector3(0.28, 4.05, -0.32), new THREE.Vector3(2.62, 4.05, -0.32), 0.32, 7);
  // Clean open-air string from bridge east lamp to Windmill terrace lamp (zero wall clipping!)
  buildFestoonString(new THREE.Vector3(2.62, 4.05, 0.76), new THREE.Vector3(3.3, 4.1, 1.35), 0.25, 4);

  // =========================================================================
  // 4. Terrain-Grounded Cozy Props (Benches, Barrels, Signposts, Street Lamps)
  // =========================================================================
  function createBench(x, z, rotY = 0) {
    const y = sampleIslandHeight(x, z) - 0.03;
    const b = new THREE.Group();
    b.position.set(x, y, z);
    b.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.17), woodMat);
    seat.position.y = 0.16;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.035), woodMat);
    back.position.set(0, 0.26, -0.072);
    back.rotation.x = -0.15;
    for (const lx of [-0.17, 0.17]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.15), darkWoodMat);
      leg.position.set(lx, 0.08, 0);
      b.add(leg);
    }
    b.add(seat, back);
    group.add(b);
  }

  function createBarrelCluster(x, z, customY = null) {
    const y = customY !== null ? customY : sampleIslandHeight(x, z) - 0.04;
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    const barrelGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.28, 10);
    const b1 = new THREE.Mesh(barrelGeo, woodMat);
    b1.position.set(0, 0.14, 0);
    const b2 = new THREE.Mesh(barrelGeo, darkWoodMat);
    b2.position.set(0.2, 0.14, 0.08);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.22), woodMat);
    crate.position.set(-0.18, 0.1, 0.14);
    crate.rotation.y = 0.35;
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.04, 0.1, 6),
      new THREE.MeshBasicMaterial({ color: '#7ef6ff' })
    );
    bottle.position.set(-0.18, 0.25, 0.14);
    cg.add(b1, b2, crate, bottle);
    group.add(cg);
  }

  function createSignpost(x, z, rotY = 0) {
    const y = sampleIslandHeight(x, z) - 0.04;
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.72, 6), darkWoodMat);
    pole.position.y = 0.36;
    const sign1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.095, 0.026), woodMat);
    sign1.position.set(0.12, 0.58, 0);
    const sign2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.088, 0.026), woodMat);
    sign2.position.set(-0.1, 0.44, 0.02);
    sign2.rotation.y = 0.45;
    sg.add(pole, sign1, sign2);
    group.add(sg);
  }

  function createStreetLamp(x, z, customY = null, withPointLight = false) {
    const y = customY !== null ? customY : sampleIslandHeight(x, z) - 0.04;
    const lg = new THREE.Group();
    lg.position.set(x, y, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.038, 0.96, 8), darkWoodMat);
    pole.position.y = 0.48;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.03), ironMat);
    arm.position.set(0.1, 0.94, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.08, 6), ironMat);
    cap.position.set(0.2, 0.91, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), warmBulbMat);
    bulb.position.set(0.2, 0.83, 0);
    lg.add(pole, arm, cap, bulb);

    if (withPointLight) {
      const pl = new THREE.PointLight('#ffbb5c', 1.8, 4.8, 2.0);
      pl.position.set(0.2, 0.8, 0);
      lg.add(pl);
    }
    group.add(lg);
  }

  createBench(-1.72, 1.65, 0.12);
  createBench(4.55, 1.32, -0.2);
  createBench(6.35, 0.92, -0.5);

  createBarrelCluster(-0.22, 1.45);
  createBarrelCluster(4.95, 1.05);
  createBarrelCluster(-1.25, 3.45, 1.48); // Pier deck
  createBarrelCluster(6.75, 0.55);

  createSignpost(3.05, 1.02, -0.35);

  createStreetLamp(-2.1, 1.4, null, true);
  createStreetLamp(3.3, 1.35, null, true);
  createStreetLamp(6.55, 0.88, null, true);
  createStreetLamp(-1.45, 3.85, 1.48, true);

  // =========================================================================
  // 5. Lush Terrain-Grounded Bushes, Wildflowers & Cliff Vines!
  // =========================================================================
  const bushGeo = new THREE.DodecahedronGeometry(0.21, 0);
  const flowerGeo = new THREE.SphereGeometry(0.044, 6, 6);
  const flowerMats = [
    new THREE.MeshBasicMaterial({ color: '#f5a9c4' }),
    new THREE.MeshBasicMaterial({ color: '#ffe078' }),
    new THREE.MeshBasicMaterial({ color: '#8ee8ff' })
  ];

  const bushAnchors = [
    [-6.1, 1.15], [-5.4, 1.65], [-4.5, 1.78], [-2.4, 1.85],
    [-1.6, 1.85], [-0.35, 1.62], [3.3, 1.32], [4.1, 1.48],
    [5.1, 1.42], [5.9, 1.15], [6.8, -0.55], [5.3, -1.1],
    [3.5, -1.0], [-1.3, -1.4], [-2.8, -1.85], [-4.6, -1.8],
    [-5.9, -1.25], [-2.9, 0.85]
  ];

  bushAnchors.forEach(([bx, bz], idx) => {
    const by = sampleIslandHeight(bx, bz) - 0.05;
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(bushGeo, (idx + k) % 2 === 0 ? bushMatA : bushMatB);
      const ox = ((k * 37 + idx * 13) % 10 - 5) * 0.075;
      const oz = ((k * 23 + idx * 17) % 10 - 5) * 0.075;
      m.position.set(bx + ox, by + 0.06, bz + oz);
      const s = 0.62 + ((idx + k) % 4) * 0.2;
      m.scale.set(s * 1.15, s * 0.72, s);
      group.add(m);

      if ((idx + k) % 2 === 0) {
        const fl = new THREE.Mesh(flowerGeo, flowerMats[(idx + k) % flowerMats.length]);
        fl.position.set(bx + ox, by + 0.2 * s, bz + oz + 0.06);
        group.add(fl);
      }
    }
  });

  // Hanging cliff vines hugging the terrain edge smoothly (zero floating shards!)
  const vineLeafGeo = new THREE.DodecahedronGeometry(0.08, 0);
  const vineAnchors = [
    [-5.8, 1.85], [-2.15, 2.0], [-0.45, 1.9],
    [3.4, 1.55], [4.5, 1.72], [5.8, 1.45],
    [7.0, 1.05], [-4.4, -2.0], [-2.2, -1.95]
  ];
  vineAnchors.forEach(([vx, vz], vIdx) => {
    const topY = sampleIslandHeight(vx, vz) - 0.1;
    const len = 3 + (vIdx % 3);
    for (let s = 0; s < len; s++) {
      const leaf = new THREE.Mesh(vineLeafGeo, s % 2 === 0 ? vineMat : bushMatB);
      leaf.position.set(
        vx + Math.sin(s * 1.1 + vIdx) * 0.06,
        topY - s * 0.2,
        vz + Math.cos(s * 0.9 + vIdx) * 0.05
      );
      leaf.scale.set(1.0, 1.2, 0.75);
      group.add(leaf);
    }
  });

  // =========================================================================
  // 6. Moored Bobbing Wooden Rowboat resting cleanly in open water beside pier
  // =========================================================================
  const boatGroup = new THREE.Group();
  boatGroup.position.set(0.85, -0.18, 5.45);
  boatGroup.rotation.y = -0.35;
  group.add(boatGroup);

  const hullGeo = new THREE.CylinderGeometry(0.42, 0.26, 1.45, 12, 1, false, 0, Math.PI);
  hullGeo.rotateZ(Math.PI / 2);
  hullGeo.rotateY(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, woodMat);
  hull.rotation.x = Math.PI;
  hull.position.y = 0.26;
  hull.scale.set(1.0, 0.75, 1.0);
  boatGroup.add(hull);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 20), darkWoodMat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(0.86, 1.55, 1.0);
  rim.position.y = 0.26;
  const bench1 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.18), woodMat);
  bench1.position.set(0, 0.22, -0.15);
  const bench2 = bench1.clone();
  bench2.position.z = 0.22;
  const bowPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.42, 6), ironMat);
  bowPost.position.set(0, 0.42, 0.65);
  const bowLantern = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), warmBulbMat);
  bowLantern.position.set(0, 0.62, 0.65);
  const bowLight = new THREE.PointLight('#ffbb5c', 1.8, 4.5, 2.0);
  bowLight.position.set(0, 0.65, 0.65);
  boatGroup.add(rim, bench1, bench2, bowPost, bowLantern, bowLight);

  const boatFoam = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.84, 32),
    new THREE.MeshBasicMaterial({
      color: '#a8f4ff',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  boatFoam.rotation.x = -Math.PI / 2;
  boatFoam.scale.set(0.95, 1.48, 1.0);
  boatFoam.position.y = 0.04;
  boatGroup.add(boatFoam);

  const moorCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 1.46, 4.15),
    new THREE.Vector3(0.35, 0.62, 4.82),
    new THREE.Vector3(0.85, 0.25, 5.45)
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(moorCurve, 12, 0.016, 4, false), woodMat));

  tagInteractive(boatGroup, {
    interactiveId: 'rowboat',
    icon: '⛵',
    title: '星港系泊小木船',
    hint: '点击摇晃小木船，荡开星光水纹并点亮船头暖灯'
  });

  let boatRockBoost = 0;

  function triggerRowboat() {
    boatRockBoost = 2.6;
  }

  function update(elapsed, dt) {
    boatRockBoost = Math.max(0, boatRockBoost - dt * 0.9);
    const rockAmp = 0.08 + boatRockBoost * 0.14;
    boatGroup.position.y = -0.2 + Math.sin(elapsed * 2.1) * 0.07;
    boatGroup.rotation.z = Math.sin(elapsed * 2.4 + boatRockBoost * 3.0) * rockAmp;
    boatGroup.rotation.x = Math.cos(elapsed * 1.9) * (rockAmp * 0.65);

    const fScale = 1.0 + Math.sin(elapsed * 2.2) * 0.08 + boatRockBoost * 0.12;
    boatFoam.scale.set(0.95 * fScale, 1.48 * fScale, 1.0);
    boatFoam.material.opacity = 0.38 + Math.sin(elapsed * 2.2) * 0.12 + Math.min(0.25, boatRockBoost * 0.15);

    for (const fb of festoonBulbs) {
      fb.mesh.scale.setScalar(0.92 + 0.12 * Math.sin(elapsed * 3.0 + fb.phase));
    }
  }

  return { group, triggerRowboat, update };
}
