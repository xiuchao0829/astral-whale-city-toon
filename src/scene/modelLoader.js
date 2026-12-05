import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

/**
 * Production GLB/GLTF Model Loader for integrating high-poly Blender / AI-3D models
 * seamlessly into the procedural Astral Whale City world.
 *
 * Features:
 * - Automatic Draco decompression (via CDN decoder with graceful fallback)
 * - Automatic bounding-box normalization to match each slot's exact world scale & pivot
 * - Automatic AnimationMixer playback for Blender skeletal/keyframe animations
 * - Preserves raycasting interactive tags & PBR material enhancement
 */
export function createModelLoader({ whale, city, onStatus }) {
  const gltfLoader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  gltfLoader.setDRACOLoader(dracoLoader);

  const mixers = [];
  const loadedSlots = new Map();
  const animatedParts = [];

  // Slot definitions: target anchor, desired bounding size, pivot offset, and interactive tag
  const SLOT_CONFIG = {
    whale: {
      label: '星海巨鲸',
      parent: whale.root,
      targetMaxDim: 27.5,
      position: new THREE.Vector3(-0.8, 0.5, 0),
      alignBottom: false,
      interactive: {
        interactiveId: 'whale',
        icon: '🐳',
        title: '星海巨鲸「阿斯特拉」(精模)',
        hint: '点击唤醒深海鲸鸣与星尘彩虹喷泉'
      },
      hideProcedural: () => {
        whale.root.children.forEach((child) => {
          if (child !== whale.cityAnchor && !child.isPoints && !child.userData.isBlenderSlot) {
            child.visible = false;
          }
        });
      }
    },
    observatory: {
      label: '星仪天文台',
      parent: whale.cityAnchor,
      targetMaxDim: 5.2,
      position: new THREE.Vector3(-4.3, 4.25, -0.25),
      alignBottom: true,
      interactive: {
        interactiveId: 'observatory',
        icon: '🔭',
        title: '星仪天文台 (精模)',
        hint: '点击展开星图与全息奇观'
      },
      hideProcedural: () => {
        city.group.traverse((obj) => {
          if (obj.userData?.interactiveId === 'observatory' && !obj.userData.isBlenderSlot) {
            obj.visible = false;
          }
        });
      }
    },
    lighthouse: {
      label: '鲸首领航灯塔',
      parent: whale.cityAnchor,
      targetMaxDim: 4.5,
      position: new THREE.Vector3(7.45, 2.85, 0.0),
      alignBottom: true,
      interactive: {
        interactiveId: 'lighthouse',
        icon: '🗼',
        title: '鲸首领航灯塔 (精模)',
        hint: '点击增强光束并放飞孔明灯'
      },
      hideProcedural: () => {
        city.group.traverse((obj) => {
          if (
            obj.isMesh &&
            obj.userData?.interactiveId === 'lighthouse' &&
            !obj.userData.isBlenderSlot &&
            !obj.userData.keepWithBlender
          ) {
            obj.visible = false;
          }
        });
      }
    },
    city: {
      label: '整座鲸背城',
      parent: whale.cityAnchor,
      targetMaxDim: 15.5,
      position: new THREE.Vector3(0.4, 2.85, 0),
      alignBottom: true,
      interactive: {
        interactiveId: 'cottage',
        icon: '🏰',
        title: '星海漂流城 (精模)',
        hint: '点击触发星光粒子与音效反馈'
      },
      hideProcedural: () => {
        city.group.visible = false;
      }
    }
  };

  function normalizeAndMount(gltf, slotKey) {
    const cfg = SLOT_CONFIG[slotKey];
    if (!cfg) return;

    // Remove previously loaded model in this slot
    if (loadedSlots.has(slotKey)) {
      const prev = loadedSlots.get(slotKey);
      cfg.parent.remove(prev.wrapper);
      loadedSlots.delete(slotKey);
    }

    // Hide procedural counterpart
    cfg.hideProcedural();

    const model = gltf.scene;

    // Compute raw bounding box and normalize scale to fit seamlessly
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = cfg.targetMaxDim / maxDim;
    model.scale.setScalar(scale);

    // Re-center model around pivot
    model.position.x = -center.x * scale;
    model.position.z = -center.z * scale;
    model.position.y = cfg.alignBottom ? -box.min.y * scale : -center.y * scale;

    // Tag all meshes for raycasting & bind live custom GLSL shaders / refined PBR onto Blender high-poly geometry!
    model.traverse((child) => {
      if (child.isMesh) {
        child.userData = { ...child.userData, ...cfg.interactive, isBlenderSlot: true };

        if (slotKey === 'whale') {
          const n = (child.name || '').toLowerCase();
          const matName = (child.material?.name || '').toLowerCase();
          if (n.includes('body') || matName.includes('whaleskin') || matName.includes('belly')) {
            // Bind our live animated bioluminescent starlight GLSL shader onto Blender's Subdivision-Surfaced whale body!
            child.material = whale.whaleMat;
          } else if (n.includes('fluke') || n.includes('pectoral') || matName.includes('fin')) {
            child.material = whale.finMat;
          } else if (n.includes('starvein') || matName.includes('starvein')) {
            child.material = new THREE.MeshBasicMaterial({
              color: '#6ef2ff',
              transparent: true,
              opacity: 0.75,
              blending: THREE.AdditiveBlending
            });
          } else if (n.includes('eye') || matName.includes('eye')) {
            child.material = new THREE.MeshPhysicalMaterial({
              color: '#030814',
              roughness: 0.05,
              metalness: 0.15,
              clearcoat: 1.0,
              clearcoatRoughness: 0.04
            });
          }
        } else if (slotKey === 'observatory') {
          const matName = (child.material?.name || '').toLowerCase();
          if (matName.includes('warmglass')) {
            // Tame bright center glare into rich velvety amber gold
            child.material.emissiveIntensity = 0.78;
            child.material.color.set('#f0b662');
          } else if (matName.includes('holocyan')) {
            child.material = new THREE.MeshBasicMaterial({
              color: '#7ef4ff',
              transparent: true,
              opacity: 0.72,
              blending: THREE.AdditiveBlending
            });
            animatedParts.push({ mesh: child, speedY: 0.65, speedZ: 0.35 });
          } else if (matName.includes('brass')) {
            child.material.metalness = 0.88;
            child.material.roughness = 0.24;
          }
        } else if (slotKey === 'lighthouse') {
          const matName = (child.material?.name || '').toLowerCase();
          if (matName.includes('lamp')) {
            child.material.emissiveIntensity = 1.25;
            child.material.color.set('#ffe29c');
          } else if (matName.includes('brass')) {
            child.material.metalness = 0.88;
            child.material.roughness = 0.24;
          }
        }

        if (child.material) {
          child.material.needsUpdate = true;
        }
      }
    });

    const wrapper = new THREE.Group();
    wrapper.position.copy(cfg.position);
    wrapper.userData = { ...cfg.interactive, isBlenderSlot: true };
    wrapper.add(model);
    cfg.parent.add(wrapper);

    // Play embedded Blender animations if present
    let mixer = null;
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      gltf.animations.forEach((clip) => {
        mixer.clipAction(clip).play();
      });
      mixers.push(mixer);
    }

    loadedSlots.set(slotKey, { wrapper, mixer });
    if (onStatus) {
      onStatus(`✨ 已加载 Blender 精模至「${cfg.label}」槽位（自动适配比例与交互）`);
    }
  }

  function loadFromUrl(url, slotKey) {
    return new Promise((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => {
          normalizeAndMount(gltf, slotKey);
          resolve(gltf);
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  function loadFromFile(file, slotKey) {
    const objectUrl = URL.createObjectURL(file);
    return loadFromUrl(objectUrl, slotKey).finally(() => {
      URL.revokeObjectURL(objectUrl);
    });
  }

  // Silently auto-load any pre-placed .glb files in public/models/
  async function autoDetectPublicModels() {
    for (const slotKey of Object.keys(SLOT_CONFIG)) {
      const url = `./models/${slotKey}.glb`;
      try {
        const res = await fetch(url, { method: 'HEAD' });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && !contentType.includes('text/html')) {
          await loadFromUrl(url, slotKey);
        }
      } catch {
        // Ignore missing optional models
      }
    }
  }

  function update(dt) {
    for (const m of mixers) {
      m.update(dt);
    }
    for (const part of animatedParts) {
      part.mesh.rotation.y += dt * part.speedY;
      part.mesh.rotation.z += dt * part.speedZ;
    }
  }

  return {
    loadFromFile,
    loadFromUrl,
    autoDetectPublicModels,
    update,
    slots: Object.keys(SLOT_CONFIG)
  };
}
