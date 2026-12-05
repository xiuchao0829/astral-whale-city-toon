import * as THREE from 'three';
import { MOODS } from './sky.js';

const MAX_RIPPLES = 12;

export function createOcean(scene) {
  // Higher vertex density for crisp Gerstner swells and ripple displacement
  const geo = new THREE.PlaneGeometry(380, 380, 220, 220);
  geo.rotateX(-Math.PI / 2);

  const ripplePositions = [];
  const rippleTimes = [];
  for (let i = 0; i < MAX_RIPPLES; i++) {
    ripplePositions.push(new THREE.Vector2(9999, 9999));
    rippleTimes.push(-100.0);
  }

  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: MOODS.dawn.oceanDeep.clone() },
    uShallowColor: { value: MOODS.dawn.oceanShallow.clone() },
    uSkyMid: { value: MOODS.dawn.skyMid.clone() },
    uSkyHorizon: { value: MOODS.dawn.skyHorizon.clone() },
    uAuroraA: { value: MOODS.dawn.auroraA.clone() },
    uAuroraB: { value: MOODS.dawn.auroraB.clone() },
    uSunDir: { value: MOODS.dawn.sunDir.clone() },
    uSunColor: { value: MOODS.dawn.sunColor.clone() },
    uRipplePos: { value: ripplePositions },
    uRippleTime: { value: rippleTimes },
    uWhaleGlow: { value: 1.0 },
    uNightGlow: { value: 0.0 },
    uFestivalBoost: { value: 0.0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uRipplePos[${MAX_RIPPLES}];
      uniform float uRippleTime[${MAX_RIPPLES}];
      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vWaveHeight;

      // Analytical Gerstner wave helper
      vec3 gerstnerWave(vec2 pos, vec2 dir, float steepness, float wavelength, float speed, inout vec3 tangent, inout vec3 binormal) {
        float k = 6.2831853 / wavelength;
        float c = sqrt(9.8 / k) * speed;
        vec2 d = normalize(dir);
        float f = k * (dot(d, pos) - c * uTime);
        float a = steepness / k;

        tangent += vec3(
          -d.x * d.x * (steepness * sin(f)),
          d.x * (steepness * cos(f)),
          -d.x * d.y * (steepness * sin(f))
        );
        binormal += vec3(
          -d.x * d.y * (steepness * sin(f)),
          d.y * (steepness * cos(f)),
          -d.y * d.y * (steepness * sin(f))
        );

        return vec3(
          d.x * (a * cos(f)),
          a * sin(f),
          d.y * (a * cos(f))
        );
      }

      void main() {
        vec3 pos = position;
        // Gentle open-ocean drift
        vec2 scrollXZ = vec2(pos.x - uTime * 1.15, pos.z);

        vec3 tangent = vec3(1.0, 0.0, 0.0);
        vec3 binormal = vec3(0.0, 0.0, 1.0);
        vec3 disp = vec3(0.0);

        // Calm, subtle distant open-sea breeze swells (peaceful horizon, no stormy chop!)
        disp += gerstnerWave(scrollXZ, vec2(-0.92, 0.39),  0.024, 34.0, 0.38, tangent, binormal);
        disp += gerstnerWave(scrollXZ, vec2(-0.55, -0.83), 0.018, 21.0, 0.42, tangent, binormal);
        disp += gerstnerWave(scrollXZ, vec2(0.48, 0.88),   0.012, 13.5, 0.46, tangent, binormal);

        pos += disp;

        // Subtle bow swell right in front of whale's snout
        float bowWave = exp(-pow(length(vec2(pos.x - 11.4, pos.z * 1.15)) * 0.32, 2.0)) * 0.22;
        pos.y += bowWave;

        // Whale-tail-driven physical water waves (synchronized with whale tail undulation: uTime * 1.45)
        vec2 tailCenter = vec2(-13.4, sin(uTime * 1.05 - 2.86) * 0.35);
        vec2 fromTail = pos.xz - tailCenter;
        float dTail = length(fromTail);
        float tailDir = dTail > 0.001 ? 1.0 : 0.0;
        vec2 radialDir = fromTail / max(dTail, 0.001);
        // Propagating rings pushed outward by every tail fluke beat
        float tailBeat = 0.65 + 0.35 * abs(cos(-13.0 * 0.26 + uTime * 1.45));
        float tailEnv = exp(-dTail * 0.078) * smoothstep(0.4, 2.6, dTail) * tailBeat;
        float tailPhase = dTail * 1.18 - uTime * 3.45;
        float tailWave = sin(tailPhase) * tailEnv * 0.34;
        // Analytical slope contribution so vertex normals accurately reflect the tail ripples
        float dTailWaveDr = (cos(tailPhase) * 1.18 - sin(tailPhase) * 0.078) * tailEnv * 0.34;
        tangent.y += dTailWaveDr * radialDir.x * tailDir;
        binormal.y += dTailWaveDr * radialDir.y * tailDir;
        pos.y += tailWave;

        // Gentle flanking swell around the whale's torso
        float hullDist = length(vec2((pos.x - 0.5) * 0.10, pos.z * 0.24));
        float hullRippleEnv = exp(-pow((hullDist - 1.05) * 1.8, 2.0));
        float hullRipple = sin(hullDist * 7.5 - uTime * 2.2) * hullRippleEnv * 0.09;
        pos.y += hullRipple;

        // Physical vertical ripple displacement from user clicks
        float clickLift = 0.0;
        for (int i = 0; i < ${MAX_RIPPLES}; i++) {
          float age = uTime - uRippleTime[i];
          if (age > 0.0 && age < 4.5) {
            float d = length(pos.xz - uRipplePos[i]);
            float radius = age * 5.2;
            float env = exp(-pow((d - radius) * 0.65, 2.0)) * (1.0 - age / 4.5);
            clickLift += sin((d - radius) * 3.4) * env * 0.26;
          }
        }
        pos.y += clickLift;

        vWaveHeight = disp.y + bowWave + tailWave + hullRipple + clickLift;
        vWaveNormal = normalize(cross(binormal, tangent));
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyMid;
      uniform vec3 uSkyHorizon;
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec2 uRipplePos[${MAX_RIPPLES}];
      uniform float uRippleTime[${MAX_RIPPLES}];
      uniform float uWhaleGlow;
      uniform float uNightGlow;
      uniform float uFestivalBoost;

      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vWaveHeight;

      // True 2D Simplex Noise (triangular lattice, C2 smooth — ZERO square grid artifacts!)
      vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

      float snoise(vec2 v) {
        const vec4 C = vec4(
          0.211324865405187,  // (3.0-sqrt(3.0))/6.0
          0.366025403784439,  // 0.5*(sqrt(3.0)-1.0)
         -0.577350269189626,  // -1.0 + 2.0 * C.x
          0.024390243902439   // 1.0 / 41.0
        );
        vec2 i  = floor(v + dot(v, C.yy));
        vec2 x0 = v - i + dot(i, C.xx);
        vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
        vec4 x12 = x0.xyxy + C.xxzz;
        x12.xy -= i1;
        i = mod(i, 289.0);
        vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
        vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
        m = m * m;
        m = m * m;
        vec3 x = 2.0 * fract(p * C.www) - 1.0;
        vec3 h = abs(x) - 0.5;
        vec3 ox = floor(x + 0.5);
        vec3 a0 = x - ox;
        m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
        vec3 g;
        g.x  = a0.x  * x0.x  + h.x  * x0.y;
        g.yz = a0.yz * x12.xz + h.yz * x12.yw;
        return 130.0 * dot(m, g);
      }

      float noise(vec2 p) {
        return snoise(p) * 0.5 + 0.5;
      }

      // Procedural water caustics pattern
      float caustics(vec2 uv, float t) {
        vec2 p1 = uv * 0.65 + vec2(t * 0.28, t * 0.14);
        vec2 p2 = uv * 0.92 - vec2(t * 0.22, -t * 0.19);
        float c1 = abs(snoise(p1));
        float c2 = abs(snoise(p2));
        return pow(clamp(1.0 - (c1 + c2) * 0.95, 0.0, 1.0), 3.0);
      }

      // Smooth, natural open-water surface height (ZERO stringy/fingerprint lines!)
      // Calm glossy water in the distance with soft passing breeze patches; richer ripples near the whale & tail
      float seaDetail(vec2 worldP, float t, float nearWhale, float nearTail) {
        vec2 p = vec2(worldP.x - t * 0.75, worldP.y);

        // Soft drifting breeze patches across the calm ocean (quiet patches + gently rippled patches)
        float breeze = smoothstep(-0.25, 0.75, snoise(worldP * 0.026 + vec2(-t * 0.045, t * 0.025)));
        float calmAmp = 0.22 + breeze * 0.42 + nearWhale * 0.45;

        // Smooth non-warped multi-angle Simplex swells (broad soft liquid facets, never stringy!)
        mat2 r1 = mat2(0.85, -0.52, 0.52, 0.85);
        mat2 r2 = mat2(-0.41, -0.91, 0.91, -0.41);
        mat2 r3 = mat2(0.32, 0.95, -0.95, 0.32);

        float s1 = snoise(r1 * p * 0.16 + vec2(t * 0.14, -t * 0.09)) * 0.52;
        float s2 = snoise(r2 * p * 0.38 + vec2(-t * 0.22, t * 0.16) + 11.4) * 0.30;
        float s3 = snoise(r3 * p * 0.85 + vec2(t * 0.31, t * 0.21) + 27.9) * 0.18;

        float h = (s1 + s2 + s3) * calmAmp;

        // Secondary crisp circular ripples radiating from the whale's beating tail
        if (nearTail > 0.01) {
          vec2 tailCenter = vec2(-13.4, sin(t * 1.05 - 2.86) * 0.35);
          float dTail = length(worldP - tailCenter);
          float tailRipple = sin(dTail * 2.15 - t * 4.2) * 0.42 + sin(dTail * 3.6 - t * 5.8) * 0.18;
          h += tailRipple * nearTail;
        }

        return h;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float flowX = p.x - uTime * 1.25;

        // Spatial activity weights: quiet distant sea vs active water around whale & tail
        float dWhale = length(vec2((p.x + 1.5) * 0.055, p.y * 0.11));
        float nearWhale = exp(-dWhale * dWhale * 0.85);

        vec2 tailCenter = vec2(-13.4, sin(uTime * 1.05 - 2.86) * 0.35);
        float dTail = length(p - tailCenter);
        float nearTail = exp(-dTail * 0.095) * smoothstep(0.3, 2.2, dTail);

        // Soft, realistic liquid surface normals (subtle in distance, expressive around whale & tail)
        float eps = 0.22;
        float hC = seaDetail(p, uTime, nearWhale, nearTail);
        float hX = seaDetail(p + vec2(eps, 0.0), uTime, nearWhale, nearTail);
        float hZ = seaDetail(p + vec2(0.0, eps), uTime, nearWhale, nearTail);

        float normalStrength = mix(0.62, 1.55, clamp(nearWhale + nearTail * 0.8, 0.0, 1.0));
        vec3 microN = normalize(vec3((hC - hX) * normalStrength, 1.0, (hC - hZ) * normalStrength));
        vec3 N = normalize(mix(vWaveNormal, microN, mix(0.36, 0.65, clamp(nearWhale + nearTail, 0.0, 1.0))));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.2);

        // Stylized 2D Anime / Ghibli Cel-Shaded Ocean
        vec2 whaleSpace = vec2((p.x - 0.5) / 12.2, p.y / 4.6);
        float whaleRadius = length(whaleSpace);
        float shallowRing = exp(-max(0.0, whaleRadius - 0.85) * 1.45);

        // Stepped cel-shaded wave color bands (deep cerulean -> bright azure -> luminous turquoise shallow ring)
        float waveFactor = clamp(vWaveHeight * 1.35 + hC * 0.34 + 0.42, 0.0, 1.0);
        float celWave = floor(waveFactor * 3.0) / 3.0;
        vec3 baseCol = mix(uDeepColor, uShallowColor, mix(waveFactor, celWave, 0.65));

        // Bright turquoise shallow-water halo around the whale (like the island shore in anime scenes!)
        vec3 dayShallowAqua = vec3(0.26, 0.86, 0.88);
        baseCol = mix(baseCol, dayShallowAqua, shallowRing * 0.62 * (1.0 - uNightGlow));

        float auroraRibbon = 0.5 + 0.5 * sin(p.x * 0.05 + p.y * 0.03 + uTime * 0.25 + hC * 1.8);
        vec3 auroraRefl = mix(uAuroraA, uAuroraB, auroraRibbon) * 0.32 * uNightGlow;
        vec3 daySkyRefl = mix(uSkyMid * 0.85, uSkyHorizon * 0.92, 0.45);
        vec3 nightSkyRefl = mix(uSkyHorizon * 0.78, auroraRefl + uSkyHorizon * 0.48, 0.38);
        vec3 reflCol = mix(daySkyRefl, nightSkyRefl, uNightGlow);
        vec3 col = mix(baseCol, reflCol, clamp(fresnel * mix(0.32, 0.72, uNightGlow), 0.0, 0.75));

        // Crisp anime horizontal wave highlight strokes (subtle hand-drawn water ripples across sea)
        float rippleLines = smoothstep(0.62, 0.74, snoise(vec2(flowX * 0.42, p.y * 1.35 + sin(flowX * 0.2) * 0.6)));
        col = mix(col, mix(vec3(0.62, 0.92, 1.0), vec3(0.42, 0.82, 0.98), uNightGlow), rippleLines * mix(0.24, 0.12, uNightGlow));

        // Crisp cel-shaded sun/moon sparkle glints
        vec3 H = normalize(uSunDir + V);
        float specCel = step(0.986, max(dot(N, H), 0.0));
        col += uSunColor * specCel * mix(0.55, 1.15, uNightGlow);

        // Crisp liquid-gold town & lighthouse reflections (night/twilight only)
        vec3 townLightDir = normalize(vec3(-0.8 - vWorldPos.x, 5.5, 0.2 - vWorldPos.z));
        vec3 Htown = normalize(townLightDir + V);
        float townSpec = pow(max(dot(N, Htown), 0.0), 42.0);
        float townReflMask = exp(-pow((p.x + 0.8) * 0.12, 2.0)) * exp(-pow((p.y - 5.2) * 0.14, 2.0));
        float fineRippleBars = pow(smoothstep(0.46, 0.86, noise(vec2(flowX * 1.4, p.y * 4.8 + uTime * 0.35))), 1.8);
        col += vec3(1.0, 0.70, 0.30) * townReflMask * (townSpec * 0.85 + fineRippleBars * 0.42) * uNightGlow;

        float lhMask = exp(-pow((p.x - 11.5) * 0.14, 2.0)) * exp(-pow((p.y - 2.2) * 0.24, 2.0));
        col += vec3(1.0, 0.74, 0.36) * lhMask * fineRippleBars * 0.38 * uNightGlow;

        // Whale bioluminescent cyan aura + underwater caustics (night/twilight only)
        float whaleAura = exp(-whaleRadius * whaleRadius * 1.65);
        float caust = caustics(vec2(flowX * 1.25, p.y * 1.25), uTime);
        col += vec3(0.10, 0.62, 0.88) * whaleAura * (0.18 + caust * 0.45) * uWhaleGlow * uNightGlow;

        // Crisp anime white foam ring hugging the whale's waterline (hard cel-shaded cartoon foam!)
        float collarNoise = noise(vec2(p.x * 1.4 - uTime * 0.9, p.y * 1.4));
        float collarDist = abs(whaleRadius - (0.94 + sin(uTime * 2.2 + collarNoise * 5.0) * 0.035));
        float foamBand1 = smoothstep(0.10, 0.055, collarDist) * smoothstep(0.28, 0.45, collarNoise);
        float foamBand2 = smoothstep(0.06, 0.025, abs(whaleRadius - 1.14 - sin(uTime * 1.8 - collarNoise * 3.0) * 0.04)) * smoothstep(0.42, 0.58, collarNoise);
        vec3 foamCol = mix(vec3(0.96, 0.99, 1.0), vec3(0.55, 0.94, 1.0), uNightGlow);
        col = mix(col, foamCol, clamp(foamBand1 * 0.88 + foamBand2 * 0.55, 0.0, 0.92));

        // Waterfall splash foam pools at whale's flank (natural white spray in daytime, glowing mist at night)
        float splash1 = exp(-length(p - vec2(-3.2, 3.65)) * 0.82);
        float splash2 = exp(-length(p - vec2(-4.3, 3.45)) * 0.86);
        float splash3 = exp(-length(p - vec2(-5.85, 3.15)) * 0.95);
        float splashFoam = (splash1 + splash2 + splash3 * 0.6) * (0.72 + 0.28 * sin(uTime * 6.0 + hC * 10.0));
        vec3 splashColor = mix(vec3(0.82, 0.92, 0.98), vec3(0.44, 0.88, 0.98), uNightGlow);
        col += splashColor * splashFoam * mix(0.24, 0.45 + caust * 0.28, uNightGlow);

        // V-shaped Kelvin wake trailing behind whale (subtle white sea foam in daytime, bioluminescent at night)
        if (p.x < 10.8) {
          float dx = 10.8 - p.x;
          float wakeHalfWidth = 1.55 + dx * 0.23;
          float edgeDist = abs(abs(p.y) - wakeHalfWidth);
          float wakeLine = exp(-edgeDist * 1.55) * exp(-dx * 0.04) * smoothstep(0.0, 2.8, dx);
          float wakeInner = exp(-abs(abs(p.y) - wakeHalfWidth * 0.68) * 2.0) * exp(-dx * 0.052) * smoothstep(0.0, 3.5, dx);
          float wakeSparkle = smoothstep(0.42, 0.88, hC);
          vec3 wakeColor = mix(vec3(0.75, 0.88, 0.95), vec3(0.24, 0.90, 1.0), uNightGlow);
          float wakeStrength = mix(0.18, 1.0 + uFestivalBoost * 0.7, uNightGlow);
          col += wakeColor * (wakeLine + wakeInner * 0.5) * (0.38 + 0.72 * wakeSparkle) * wakeStrength;
        }

        // Twinkling bioluminescent "Blue Tears" micro-glints (night/twilight only)
        float microGlint = smoothstep(0.90, 0.99, noise(vec2(flowX * 4.8, p.y * 4.8)) * noise(vec2(flowX * 2.7, p.y * 3.1 + uTime * 0.3)) * 1.65) * exp(-length(p) * 0.02);
        col += vec3(0.45, 0.96, 1.0) * microGlint * (0.85 + uFestivalBoost * 0.8) * uNightGlow;

        // Interactive Click Ripples (soft white water rings in daytime, glowing rings at night)
        for (int i = 0; i < ${MAX_RIPPLES}; i++) {
          float age = uTime - uRippleTime[i];
          if (age > 0.0 && age < 4.5) {
            float d = length(p - uRipplePos[i]);
            float radius = age * 5.2;
            float ring1 = exp(-pow((d - radius) * 1.5, 2.0));
            float ring2 = exp(-pow((d - radius * 0.72) * 1.9, 2.0)) * 0.68;
            float ring3 = exp(-pow((d - radius * 0.45) * 2.3, 2.0)) * 0.42;
            float fade = (1.0 - age / 4.5);
            fade *= fade;
            vec3 nightRipCol = mix(vec3(0.28, 0.95, 1.0), vec3(0.76, 0.56, 1.0), clamp(age * 0.25, 0.0, 0.6));
            vec3 ripCol = mix(vec3(0.84, 0.93, 0.98), nightRipCol, uNightGlow);
            col += ripCol * (ring1 + ring2 + ring3) * mix(0.42, (0.85 + 0.5 * caust) * 1.75, uNightGlow) * fade;
          }
        }

        // Crisp, clear atmospheric horizon blend (minimal haze in clear daytime/twilight)
        float dist = length(cameraPosition - vWorldPos);
        float fogScale = mix(0.0024, 0.0062, uNightGlow);
        float fogFactor = 1.0 - exp(-pow(dist * fogScale, 2.0));
        col = mix(col, uSkyHorizon * mix(0.88, 0.72, uNightGlow), clamp(fogFactor, 0.0, 0.92));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0;
  mesh.name = 'ocean';
  mesh.userData = {
    interactiveId: 'ocean',
    icon: '🌊',
    title: '星汐镜海',
    hint: '点击激起蓝眼泪荧光涟漪，召唤深海水母'
  };
  scene.add(mesh);

  let rippleIndex = 0;

  function addRipple(x, z, currentTime) {
    ripplePositions[rippleIndex].set(x, z);
    rippleTimes[rippleIndex] = currentTime;
    rippleIndex = (rippleIndex + 1) % MAX_RIPPLES;
  }

  function update(elapsed, dt, targetMood, whaleGlowBoost = 0, festivalBoost = 0) {
    uniforms.uTime.value = elapsed;
    const lerpRate = Math.min(1, dt * 1.8);
    uniforms.uDeepColor.value.lerp(targetMood.oceanDeep, lerpRate);
    uniforms.uShallowColor.value.lerp(targetMood.oceanShallow, lerpRate);
    uniforms.uSkyMid.value.lerp(targetMood.skyMid, lerpRate);
    uniforms.uSkyHorizon.value.lerp(targetMood.skyHorizon, lerpRate);
    uniforms.uAuroraA.value.lerp(targetMood.auroraA, lerpRate);
    uniforms.uAuroraB.value.lerp(targetMood.auroraB, lerpRate);
    uniforms.uSunDir.value.lerp(targetMood.sunDir, lerpRate).normalize();
    uniforms.uSunColor.value.lerp(targetMood.sunColor, lerpRate);
    uniforms.uWhaleGlow.value = THREE.MathUtils.lerp(
      uniforms.uWhaleGlow.value,
      1.0 + whaleGlowBoost,
      dt * 3.0
    );
    uniforms.uNightGlow.value = THREE.MathUtils.lerp(
      uniforms.uNightGlow.value,
      targetMood.oceanGlow ?? 1.0,
      lerpRate
    );
    uniforms.uFestivalBoost.value = THREE.MathUtils.lerp(
      uniforms.uFestivalBoost.value,
      festivalBoost,
      dt * 2.0
    );
  }

  return { mesh, addRipple, update };
}
