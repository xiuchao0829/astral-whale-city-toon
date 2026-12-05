import * as THREE from 'three';

/**
 * Creates a crisp stepped 1D DataTexture for MeshToonMaterial.
 * NearestFilter ensures sharp 2D cel-shaded shadow boundaries (no muddy 3D gradients).
 */
export function createToonGradientMap(steps = [118, 202, 255]) {
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i++) {
    const v = steps[i];
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function getAncestorCategory(obj) {
  let cur = obj;
  while (cur) {
    if (cur.userData && cur.userData.toonCategory) {
      return cur.userData.toonCategory;
    }
    cur = cur.parent;
  }
  return null;
}

/**
 * Converts standard/physical PBR meshes in a subtree into crisp 2D-style
 * cel-shaded MeshToonMaterial with a live zero-overhead toggle between:
 *  - 'soft' (柔和绘本): soft silhouette outlines, no structural crease lines
 *  - 'ink'  (建筑线稿): deepened dark architectural crease lines + bold silhouettes,
 *                       while keeping cherry blossom trees soft & painterly
 */
export function applyToonStyle(root, gradientMap, options = {}) {
  const initialMode = options.initialMode || 'ink';

  const matCache = new Map();
  const trackedMaterials = []; // { mat, category, sizeScale }
  const createdEdgeLines = []; // LineSegments[]

  // Deepened crisp ink line materials for architectural crease lines & rock facets
  const archEdgeMat = new THREE.LineBasicMaterial({
    color: '#0e0b16',
    transparent: true,
    opacity: 0.96
  });
  archEdgeMat.userData.outlineParameters = { visible: false };

  const softEdgeMat = new THREE.LineBasicMaterial({
    color: '#1e1a2a',
    transparent: true,
    opacity: 0.72
  });
  softEdgeMat.userData.outlineParameters = { visible: false };

  const edgeTargets = [];

  function convertMaterial(mat, mesh, category) {
    if (!mat) return mat;

    const matCat = mat.userData?.toonCategory || category;

    // Never outline invisible hitbox meshes or transparent / additive / shader / sprite / line / point materials
    if (
      mat.visible === false ||
      mesh?.visible === false ||
      mat.isShaderMaterial ||
      mat.isSpriteMaterial ||
      mat.isPointsMaterial ||
      mat.isLineBasicMaterial ||
      mat.isLineDashedMaterial ||
      mat.transparent ||
      mat.blending === THREE.AdditiveBlending ||
      mat.opacity < 0.98
    ) {
      mat.userData = mat.userData || {};
      mat.userData.outlineParameters = { visible: false };
      return mat;
    }

    // Keep bright emissive materials (glowing cottage windows, lanterns, lightbulbs)
    // intact so runtime animations on emissiveIntensity keep working!
    if (mat.emissiveIntensity && mat.emissiveIntensity > 0.55) {
      mat.userData = mat.userData || {};
      mat.userData.outlineParameters = { visible: false };
      return mat;
    }

    if (mat.isMeshToonMaterial) {
      mat.gradientMap = gradientMap;
      return mat;
    }

    if (
      mat.isMeshStandardMaterial ||
      mat.isMeshPhysicalMaterial ||
      mat.isMeshPhongMaterial ||
      mat.isMeshLambertMaterial
    ) {
      const cacheKey = `${mat.uuid}::${matCat || 'default'}`;
      if (matCache.has(cacheKey)) {
        return matCache.get(cacheKey);
      }

      // Lift brightness & saturation slightly for cheerful 2D storybook look
      const color = mat.color ? mat.color.clone() : new THREE.Color('#ffffff');
      const hsl = { h: 0, s: 0, l: 0 };
      color.getHSL(hsl);
      if (hsl.l > 0.06 && hsl.l < 0.92) {
        hsl.s = Math.min(1.0, hsl.s * 1.18);
        hsl.l = Math.min(0.88, hsl.l * 1.08 + 0.03);
        color.setHSL(hsl.h, hsl.s, hsl.l);
      }

      const toonMat = new THREE.MeshToonMaterial({
        color,
        map: mat.map || null,
        gradientMap,
        emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
        emissiveMap: mat.emissiveMap || null,
        emissiveIntensity: mat.emissiveIntensity || 0,
        side: mat.side,
        vertexColors: mat.vertexColors,
        alphaTest: mat.alphaTest || 0
      });

      const geo = mesh?.geometry;
      let sizeScale = 1.0;
      if (geo) {
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const r = geo.boundingSphere ? geo.boundingSphere.radius : 1.0;
        if (r < 0.22) sizeScale = 0.72;
        else if (r > 3.2) sizeScale = 1.18;
      }

      toonMat.userData.toonCategory = matCat;
      toonMat.userData.outlineParameters = {
        thickness: 0.0054 * sizeScale,
        color: [0.07, 0.06, 0.11],
        alpha: 0.98,
        visible: true
      };

      trackedMaterials.push({ mat: toonMat, category: matCat, sizeScale });
      matCache.set(cacheKey, toonMat);
      return toonMat;
    }

    mat.userData = mat.userData || {};
    mat.userData.outlineParameters = { visible: false };
    return mat;
  }

  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isSprite && !obj.isPoints && !obj.isLine) return;
    if (!obj.material) return;

    const category = getAncestorCategory(obj);

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((m) => convertMaterial(m, obj, category));
    } else {
      obj.material = convertMaterial(obj.material, obj, category);
    }

    // Collect solid visible non-tree meshes to add crisp architectural/structural crease ink lines!
    if (
      obj.isMesh &&
      obj.geometry &&
      !obj.userData.hasInkEdges &&
      category !== 'blossom' &&
      category !== 'tree'
    ) {
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (
        mat &&
        mat.visible !== false &&
        obj.visible !== false &&
        !mat.transparent &&
        mat.opacity >= 0.98 &&
        !mat.isShaderMaterial &&
        (!mat.emissiveIntensity || mat.emissiveIntensity <= 0.55)
      ) {
        edgeTargets.push(obj);
      }
    }
  });

  // Attach EdgesGeometry ink lines to architecture, roofs, chimneys, bridges, stairs, rocks, props
  for (const mesh of edgeTargets) {
    const geo = mesh.geometry;
    const type = geo.type || '';
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const radius = geo.boundingSphere ? geo.boundingSphere.radius : 0;

    if (radius < 0.085) continue;
    if (type === 'SphereGeometry' || type === 'TorusGeometry' || type === 'RingGeometry') continue;
    if (type === 'BufferGeometry' && (geo.attributes.position?.count || 0) > 350) continue;

    let threshold = 24;
    let lineMat = archEdgeMat;

    if (type === 'DodecahedronGeometry' || type === 'IcosahedronGeometry') {
      threshold = 28;
      lineMat = softEdgeMat;
    } else if (type === 'CylinderGeometry' || type === 'ConeGeometry') {
      threshold = 26;
      lineMat = archEdgeMat;
    } else if (type === 'BoxGeometry' || type === 'ExtrudeGeometry') {
      threshold = 20;
      lineMat = archEdgeMat;
    } else {
      threshold = 26;
      lineMat = softEdgeMat;
    }

    const edgesGeo = new THREE.EdgesGeometry(geo, threshold);
    if (!edgesGeo.attributes.position || edgesGeo.attributes.position.count === 0) {
      edgesGeo.dispose();
      continue;
    }

    const lines = new THREE.LineSegments(edgesGeo, lineMat);
    lines.scale.setScalar(1.0025);
    lines.raycast = () => {};
    lines.userData.isInkEdge = true;
    mesh.add(lines);
    mesh.userData.hasInkEdges = true;
    createdEdgeLines.push(lines);
  }

  function setLineMode(mode) {
    const isInk = mode === 'ink';

    for (const lines of createdEdgeLines) {
      lines.visible = isInk;
    }

    for (const entry of trackedMaterials) {
      const p = entry.mat.userData.outlineParameters;
      if (!p) continue;

      if (entry.category === 'blossom') {
        // Keep cherry blossoms soft & airy in both modes (slightly softer in ink mode so buildings shine)
        p.thickness = isInk ? 0.0010 : 0.0013;
        p.color = [0.56, 0.38, 0.44];
        p.alpha = isInk ? 0.32 : 0.40;
      } else if (entry.category === 'tree') {
        p.thickness = isInk ? 0.0018 : 0.0016;
        p.color = [0.24, 0.16, 0.14];
        p.alpha = isInk ? 0.56 : 0.52;
      } else if (isInk) {
        // Deepened, bold 2D architectural ink outlines
        p.thickness = 0.0054 * entry.sizeScale;
        p.color = [0.07, 0.06, 0.11];
        p.alpha = 0.98;
      } else {
        // Soft storybook outlines without architectural crease lines
        p.thickness = 0.0026 * entry.sizeScale;
        p.color = [0.16, 0.13, 0.19];
        p.alpha = 0.82;
      }
    }
  }

  setLineMode(initialMode);
  return { setLineMode };
}

/**
 * Disables OutlineEffect on every material inside an Object3D subtree
 * (used for sky dome, ocean, stars, particles, etc.).
 */
export function disableOutlines(root) {
  root.traverse((obj) => {
    if (!obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      m.userData = m.userData || {};
      m.userData.outlineParameters = { visible: false };
    }
  });
}
