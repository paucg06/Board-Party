import * as THREE from 'three';

const PATH_WORLD_EXTENT = 34.0; // covers [-17, +17] in X and Z on the 1.5x island
const PATH_MAX_Y = 10.5;        // covers [0, 10.5] in Y across 8 height slices (4x2 atlas)
const PATH_LAYERS = 8;
const PATH_TILE_PX = 256;

export function createPathMaskTexture(grassPaths = [], autoPathTiles = [], autoPathWidth = 0.36) {
  const canvas = document.createElement('canvas');
  canvas.width = PATH_TILE_PX * 4;  // 1024
  canvas.height = PATH_TILE_PX * 2; // 512
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  redrawPathMaskTexture(tex, grassPaths, autoPathTiles, autoPathWidth);
  return tex;
}

export function redrawPathMaskTexture(tex, grassPaths = [], autoPathTiles = [], autoPathWidth = 0.36) {
  const canvas = tex.image;
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Additive blending so Red (dirt path) and Green (alternate lush grass) coexist cleanly!
  ctx.globalCompositeOperation = 'lighter';

  const drawStamp3D = (x, y, z, r, channel) => {
    const localU = (x / PATH_WORLD_EXTENT + 0.5) * PATH_TILE_PX;
    const localV = (z / PATH_WORLD_EXTENT + 0.5) * PATH_TILE_PX;
    const radPx = (r / PATH_WORLD_EXTENT) * PATH_TILE_PX;
    if (radPx <= 0.4) return;
    const rgb = channel === 'green' ? '0, 255, 0' : channel === 'snow' ? '0, 0, 255' : '255, 0, 0';

    for (let layer = 0; layer < PATH_LAYERS; layer++) {
      const layerY = (layer / (PATH_LAYERS - 1)) * PATH_MAX_Y;
      const yDist = Math.abs((y ?? 0) - layerY);
      if (yDist >= 1.35) continue;
      const yWeight = Math.max(0, 1 - yDist / 1.35);

      const col = layer % 4;
      const row = Math.floor(layer / 4);
      const ox = col * PATH_TILE_PX;
      const oy = row * PATH_TILE_PX;

      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, PATH_TILE_PX, PATH_TILE_PX);
      ctx.clip();

      const u = ox + localU;
      const v = oy + localV;
      const grad = ctx.createRadialGradient(u, v, radPx * 0.1, u, v, radPx * 1.45);
      grad.addColorStop(0, `rgba(${rgb}, ${(0.96 * yWeight).toFixed(3)})`);
      grad.addColorStop(0.35, `rgba(${rgb}, ${(0.68 * yWeight).toFixed(3)})`);
      grad.addColorStop(0.7, `rgba(${rgb}, ${(0.26 * yWeight).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0.0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(u, v, radPx * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  // 1) Auto-path connecting consecutive board tiles (skipping any tile with noPath: true!)
  if (autoPathTiles.length >= 2) {
    for (let i = 0; i < autoPathTiles.length - 1; i++) {
      const a = autoPathTiles[i];
      const b = autoPathTiles[i + 1];
      if (a.noPath || b.noPath) continue;
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      if (dist > 5.5) continue;
      const steps = Math.max(4, Math.ceil(dist / 0.25));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        drawStamp3D(
          a.x + (b.x - a.x) * t,
          (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * t,
          a.z + (b.z - a.z) * t,
          autoPathWidth,
          'path'
        );
      }
    }
  }
  for (const t of autoPathTiles) {
    if (t.noPath) continue;
    drawStamp3D(t.x, t.y ?? 0, t.z, (t.r || 0.28) + autoPathWidth * 0.55, 'path');
  }

  // 2) Manual brush strokes ('path' -> Red, 'green' -> Green, 'snow' -> Blue, height-aware!)
  for (const cp of grassPaths) {
    const ch = cp.mode === 'green' ? 'green' : cp.mode === 'snow' ? 'snow' : 'path';
    drawStamp3D(cp.x, cp.y ?? 0, cp.z, cp.r || 1.0, ch);
  }

  ctx.globalCompositeOperation = 'source-over';
  tex.needsUpdate = true;
}

export function createHybridCartoonMaterial(
  sourceMap,
  baseColor,
  { isTerrain = false, isWood = false, isBark = false, isTree = false, isStone = false, isWater = false } = {},
  timeUniform,
  pathMaskTex
) {
  const lightDir = new THREE.Vector3(0.58, 0.48, -0.68).normalize();

  if (isWater) {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uTime: timeUniform },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          float w = sin(vWorldPos.x * 5.0 + uTime * 3.0) * cos(vWorldPos.z * 5.0 - uTime * 2.4);
          vec3 col = mix(vec3(0.18, 0.77, 0.95), vec3(0.90, 0.99, 1.0), smoothstep(0.45, 0.95, w * 0.5 + 0.5) * 0.45);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: sourceMap },
      uHasMap: { value: sourceMap ? 1.0 : 0.0 },
      uBaseColor: { value: baseColor || new THREE.Color('#a6855c') },
      uPathMask: { value: pathMaskTex },
      uPathExtent: { value: PATH_WORLD_EXTENT },
      uPathMaxY: { value: PATH_MAX_Y },
      uLightDir: { value: lightDir },
      uIsTerrain: { value: isTerrain ? 1.0 : 0.0 },
      uIsWood: { value: isWood ? 1.0 : 0.0 },
      uIsBark: { value: isBark ? 1.0 : 0.0 },
      uIsTree: { value: isTree ? 1.0 : 0.0 },
      uIsStone: { value: isStone ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uBaseColor;
      uniform sampler2D uPathMask;
      uniform float uPathExtent;
      uniform float uPathMaxY;
      uniform vec3 uLightDir;
      uniform float uIsTerrain;
      uniform float uIsWood;
      uniform float uIsBark;
      uniform float uIsTree;
      uniform float uIsStone;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec3 N = normalize(vNormalW);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewDir);
        vec3 orig = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : uBaseColor;

        float isGreenPx = smoothstep(1.05, 1.22, orig.g / max(orig.r, 0.05));
        float n1 = noise(vWorldPos.xz * 1.15);
        float n2 = noise(vWorldPos.xz * 4.4);
        vec3 col = orig;

        if (uIsBark > 0.5 || (uIsTree > 0.5 && isGreenPx < 0.5)) {
          // Distinct vertical cartoon tree bark (darker & warmer than bridge planks!)
          float barkRidge = sin(vWorldPos.x * 22.0 + vWorldPos.z * 22.0 + noise(vWorldPos.xy * 6.0) * 4.2) * 0.5 + 0.5;
          float knot = noise(vec2(vWorldPos.x * 5.0 + vWorldPos.z * 5.0, vWorldPos.y * 2.4));
          vec3 darkBark = vec3(0.32, 0.19, 0.11);
          vec3 warmBark = vec3(0.50, 0.31, 0.18);
          col = mix(darkBark, warmBark, smoothstep(0.18, 0.85, barkRidge * 0.65 + knot * 0.35));
        } else if (uIsWood > 0.5) {
          // Bridges & fences: preserve multi-tone atlas planks + crisp wood grain
          float grain = sin((vWorldPos.x + vWorldPos.z) * 14.0 + sin(vWorldPos.y * 9.0) * 1.6) * 0.5 + 0.5;
          float plankVar = noise(vWorldPos.xz * 3.5 + vWorldPos.y * 2.0);
          col = orig * mix(0.82, 1.14, smoothstep(0.2, 0.85, grain * 0.7 + plankVar * 0.3));
        } else if (uIsTree > 0.5) {
          // Unified cartoon tree foliage (same lush pine/leaf look for ALL trees!)
          vec3 deepLeaf = vec3(0.12, 0.44, 0.14);
          vec3 brightLeaf = vec3(0.28, 0.68, 0.19);
          float leafPatch = noise(vWorldPos.xz * 3.2 + vWorldPos.y * 2.2);
          col = mix(deepLeaf, brightLeaf, smoothstep(-0.15, 0.78, N.y * 0.58 + leafPatch * 0.42));
        } else if (uIsStone > 0.5) {
          // Stylized cartoon GREY rock (same stratified rock texture style as cliffs, in crisp grey!)
          float strata = noise(vec2(vWorldPos.y * 2.4 + noise(vWorldPos.xz * 0.9) * 0.9, vWorldPos.x * 0.55 + vWorldPos.z * 0.55));
          float grain = noise(vWorldPos.xy * 4.2 + vWorldPos.zy * 4.2);
          vec3 darkGrey = vec3(0.42, 0.45, 0.50);
          vec3 lightGrey = vec3(0.68, 0.72, 0.77);
          col = mix(darkGrey, lightGrey, smoothstep(0.22, 0.80, strata * 0.72 + grain * 0.28));
          // Subtle warm moss/highlight on very top faces
          col = mix(col, vec3(0.76, 0.80, 0.84), smoothstep(0.68, 0.95, N.y) * 0.35);
        } else if (uIsTerrain > 0.5) {
          float strata = noise(vec2(vWorldPos.y * 1.85 + noise(vWorldPos.xz * 0.55) * 0.9, vWorldPos.x * 0.25 + vWorldPos.z * 0.25));
          float grain = noise(vWorldPos.xy * 3.2 + vWorldPos.zy * 3.2);
          vec3 rockCol = mix(vec3(0.60, 0.38, 0.20), vec3(0.80, 0.55, 0.31), smoothstep(0.25, 0.78, strata * 0.75 + grain * 0.25));
          rockCol = mix(rockCol * 0.75, rockCol, smoothstep(0.0, 1.6, vWorldPos.y));

          vec3 grassCol = mix(vec3(0.36, 0.76, 0.22), vec3(0.54, 0.88, 0.28), smoothstep(0.25, 0.78, n1 * 0.68 + n2 * 0.32));
          float topMask = max(isGreenPx * smoothstep(0.35, 0.70, N.y), smoothstep(0.62, 0.80, N.y));
          col = mix(rockCol, grassCol, topMask);

          // Sample 3D Height-Aware 2-channel Paint Mask (4x2 vertical slices!)
          vec2 localUv = clamp(vec2(vWorldPos.x / uPathExtent + 0.5, vWorldPos.z / uPathExtent + 0.5), 0.004, 0.996);
          float lf = clamp(vWorldPos.y / uPathMaxY * 7.0, 0.0, 7.0);
          float i0 = floor(lf);
          float i1 = min(i0 + 1.0, 7.0);
          vec2 uv0 = (vec2(mod(i0, 4.0), floor(i0 / 4.0)) + localUv) / vec2(4.0, 2.0);
          vec2 uv1 = (vec2(mod(i1, 4.0), floor(i1 / 4.0)) + localUv) / vec2(4.0, 2.0);
          uv0.y = 1.0 - uv0.y;
          uv1.y = 1.0 - uv1.y;
          vec4 maskPx = mix(texture2D(uPathMask, uv0), texture2D(uPathMask, uv1), lf - i0);
          float flatFactor = smoothstep(0.42, 0.72, N.y);

          // Green channel: Soft feathered emerald/mossy meadow green brush
          float greenRaw = maskPx.g * flatFactor;
          if (greenRaw > 0.01) {
            float greenBlend = smoothstep(0.03, 0.88, greenRaw + (n2 - 0.5) * 0.12 * greenRaw);
            vec3 altGreen = mix(vec3(0.18, 0.56, 0.20), vec3(0.30, 0.68, 0.26), n2);
            col = mix(col, altGreen, greenBlend);
          }

          // Blue channel: Soft feathered Snowy White brush (crisp snow + icy-blue sparkle!)
          float snowRaw = maskPx.b * flatFactor;
          if (snowRaw > 0.01) {
            float snowBlend = smoothstep(0.03, 0.86, snowRaw + (n2 - 0.5) * 0.14 * snowRaw);
            vec3 snowCol = mix(vec3(0.84, 0.91, 0.98), vec3(0.97, 0.99, 1.0), smoothstep(0.2, 0.85, n2 * 0.6 + N.y * 0.4));
            col = mix(col, snowCol, snowBlend);
          }

          // Red channel: Soft feathered Warm Sandy-Cream Path with natural grassy-tan rim!
          float pathRaw = maskPx.r * flatFactor;
          if (pathRaw > 0.01) {
            float organic = pathRaw + (n2 - 0.5) * 0.14 * pathRaw;
            float rimBlend = smoothstep(0.02, 0.52, organic);
            float coreBlend = smoothstep(0.24, 0.92, organic);
            float pebble = smoothstep(0.75, 0.91, noise(vWorldPos.xz * 7.8));
            float sandGrain = noise(vWorldPos.xz * 3.4);
            vec3 rimCol = mix(vec3(0.68, 0.74, 0.40), vec3(0.82, 0.77, 0.52), sandGrain);
            vec3 pathCol = mix(vec3(0.90, 0.81, 0.62), vec3(0.97, 0.90, 0.74), sandGrain);
            pathCol = mix(pathCol, vec3(0.76, 0.67, 0.52), pebble * 0.52);
            col = mix(col, rimCol, rimBlend * 0.65);
            col = mix(col, pathCol, coreBlend);
          }
        }

        float ndotl = dot(N, normalize(uLightDir));
        float cel = 0.76 + smoothstep(-0.2, 0.5, ndotl) * 0.28;
        vec3 sunTint = mix(vec3(0.92, 0.95, 1.04), vec3(1.06, 1.01, 0.93), smoothstep(-0.15, 0.5, ndotl));
        col *= cel * sunTint;
        col += vec3(1.0, 0.94, 0.80) * pow(1.0 - max(dot(N, V), 0.0), 3.2) * 0.14;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Neat, shorter, fuller cartoon grass blades (sits cleanly on plateaus & ramps!)
export function createGrassClusterGeometry() {
  const positions = [];
  const uvs = [];
  const indices = [];
  const bladeCount = 4;
  let vertOffset = 0;

  for (let b = 0; b < bladeCount; b++) {
    const angle = (b / bladeCount) * Math.PI + (b % 2) * 0.22;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const w = 0.095;
    const h = 0.25 + (b % 2) * 0.08;
    const lean = ((b % 2) * 2 - 1) * 0.05;

    const pts = [
      [-w * cos, 0, -w * sin, 0, 0],
      [w * cos, 0, w * sin, 1, 0],
      [-w * 0.6 * cos + lean * 0.45, h * 0.54, -w * 0.6 * sin + lean * 0.45, 0, 0.55],
      [w * 0.6 * cos + lean * 0.45, h * 0.54, w * 0.6 * sin + lean * 0.45, 1, 0.55],
      [lean, h, lean * 0.7, 0.5, 1],
    ];

    for (const [x, y, z, u, v] of pts) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }

    indices.push(
      vertOffset + 0, vertOffset + 1, vertOffset + 2,
      vertOffset + 1, vertOffset + 3, vertOffset + 2,
      vertOffset + 2, vertOffset + 3, vertOffset + 4
    );
    vertOffset += 5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createBotwGrassMaterial(timeUniform, pathMaskTex = null) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: timeUniform,
      uPathMask: { value: pathMaskTex },
      uHasPathMask: { value: pathMaskTex ? 1.0 : 0.0 },
      uPathExtent: { value: PATH_WORLD_EXTENT },
      uPathMaxY: { value: PATH_MAX_Y },
    },
    vertexShader: `
      uniform float uTime;
      varying float vHeight;
      varying float vTint;
      varying vec3 vWorldBase;
      void main() {
        vHeight = uv.y;
        vec4 worldBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vWorldBase = worldBase.xyz;
        vTint = fract(sin(dot(worldBase.xz, vec2(12.9898, 78.233))) * 43758.5453);

        vec3 pos = position;
        float sway = sin(uTime * 2.1 + worldBase.x * 0.55 + worldBase.z * 0.45) * 0.08 * (uv.y * uv.y);
        float gust = cos(uTime * 1.4 + worldBase.x * 0.25 - worldBase.z * 0.35) * 0.04 * (uv.y * uv.y);
        pos.x += sway;
        pos.z += gust;

        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uPathMask;
      uniform float uHasPathMask;
      uniform float uPathExtent;
      uniform float uPathMaxY;
      varying float vHeight;
      varying float vTint;
      varying vec3 vWorldBase;
      void main() {
        vec3 rootCol = vec3(0.32, 0.62, 0.17);
        vec3 midCol  = mix(vec3(0.44, 0.76, 0.22), vec3(0.52, 0.82, 0.25), vTint);
        vec3 tipCol  = mix(vec3(0.58, 0.86, 0.29), vec3(0.68, 0.91, 0.34), vTint);
        vec3 col = mix(rootCol, midCol, smoothstep(0.0, 0.55, vHeight));
        col = mix(col, tipCol, smoothstep(0.55, 1.0, vHeight));

        if (uHasPathMask > 0.5) {
          vec2 localUv = clamp(vec2(vWorldBase.x / uPathExtent + 0.5, vWorldBase.z / uPathExtent + 0.5), 0.004, 0.996);
          float lf = clamp(vWorldBase.y / uPathMaxY * 7.0, 0.0, 7.0);
          float i0 = floor(lf);
          float i1 = min(i0 + 1.0, 7.0);
          vec2 uv0 = (vec2(mod(i0, 4.0), floor(i0 / 4.0)) + localUv) / vec2(4.0, 2.0);
          vec2 uv1 = (vec2(mod(i1, 4.0), floor(i1 / 4.0)) + localUv) / vec2(4.0, 2.0);
          uv0.y = 1.0 - uv0.y;
          uv1.y = 1.0 - uv1.y;
          vec4 grassMask = mix(texture2D(uPathMask, uv0), texture2D(uPathMask, uv1), lf - i0);
          if (grassMask.g > 0.02) {
            vec3 lushCol = mix(vec3(0.14, 0.44, 0.16), vec3(0.28, 0.66, 0.24), vHeight);
            col = mix(col, lushCol, smoothstep(0.04, 0.72, grassMask.g));
          }
          if (grassMask.b > 0.02) {
            vec3 snowGrass = mix(vec3(0.80, 0.89, 0.97), vec3(0.98, 0.99, 1.0), vHeight);
            col = mix(col, snowGrass, smoothstep(0.03, 0.65, grassMask.b));
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function applyIslandMaterials(root, timeUniform, pathMaskTex) {
  let detectedWaterY = null;
  const treeCenters = [];
  const pondCenters = [];
  const grassTriangles = [];
  const matCache = new Map();

  root.updateMatrixWorld(true);

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const triNormal = new THREE.Vector3();

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const name = (obj.name || obj.parent?.name || '').toLowerCase();

    if (name.includes('water')) {
      const box = new THREE.Box3().setFromObject(obj);
      detectedWaterY = box.max.y;
      obj.visible = false;
      return;
    }

    obj.castShadow = true;
    obj.receiveShadow = true;

    const isPond = name.includes('cascada');
    const isTerrain = name.includes('grass') || name.includes('base') || name.includes('tierra');
    const isBridgeWood = name.includes('valla') || name.includes('puente') || name.includes('muelle') || name.includes('escalera');
    const isRockMesh = name.includes('rock') || name.includes('stone');
    const isTreeMesh = name.includes('arbol') || name.includes('leaves') || name.includes('greenery');

    const mapOneMaterial = (origMat) => {
      const mName = (origMat?.name || '').toLowerCase();
      const sourceMap = origMat?.map || null;
      const baseColor = origMat?.color ? origMat.color.clone().convertLinearToSRGB() : new THREE.Color('#a6855c');
      if (sourceMap) {
        sourceMap.colorSpace = THREE.SRGBColorSpace;
        sourceMap.needsUpdate = true;
      }

      const isBark = (isTreeMesh && (mName.includes('wood') || mName.includes('trunk') || mName.includes('bark'))) || mName === 'wood';
      const isTree = !isBark && (mName.includes('greenery') || mName.includes('leaves') || isTreeMesh);
      const isStone = mName.includes('stone') || isRockMesh;
      const isWood = !isBark && isBridgeWood;

      const tag = isPond ? 'w' : isBark ? 'bk' : isTree ? 'tr' : isStone ? 'st' : isWood ? 'wd' : isTerrain ? 'te' : 'o';
      const cacheKey = `${sourceMap?.uuid || baseColor.getHexString()}_${tag}`;
      if (!matCache.has(cacheKey)) {
        matCache.set(
          cacheKey,
          createHybridCartoonMaterial(
            sourceMap,
            baseColor,
            { isTerrain, isWood, isBark, isTree, isStone, isWater: isPond },
            timeUniform,
            pathMaskTex
          )
        );
      }
      return matCache.get(cacheKey);
    };

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(mapOneMaterial);
    } else {
      obj.material = mapOneMaterial(obj.material);
    }

    if (name.includes('arbol') || name.includes('leaves')) {
      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      treeCenters.push({ pos: [center.x, box.max.y - size.y * 0.25, center.z], radius: Math.max(0.6, size.x * 0.55) });
    } else if (isPond) {
      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      pondCenters.push({ pos: [center.x, box.max.y + 0.08, center.z], sx: Math.max(0.6, size.x * 0.45), sz: Math.max(0.6, size.z * 0.45) });
    }

    // Use Math.abs(triNormal.y) > 0.62 so inverted-winding Blender grass plateaus & ramps ALL get grass!
    if (isTerrain) {
      const geo = obj.geometry;
      const posAttr = geo?.attributes?.position;
      if (posAttr) {
        const idxAttr = geo.index;
        const triCount = idxAttr ? idxAttr.count / 3 : posAttr.count / 3;
        for (let t = 0; t < triCount; t++) {
          const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
          const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
          const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;
          a.fromBufferAttribute(posAttr, i0).applyMatrix4(obj.matrixWorld);
          b.fromBufferAttribute(posAttr, i1).applyMatrix4(obj.matrixWorld);
          c.fromBufferAttribute(posAttr, i2).applyMatrix4(obj.matrixWorld);
          ab.subVectors(b, a);
          ac.subVectors(c, a);
          triNormal.crossVectors(ab, ac);
          const area = triNormal.length() * 0.5;
          if (area < 0.005) continue;
          triNormal.normalize();
          if (Math.abs(triNormal.y) > 0.62) {
            grassTriangles.push({
              a: [a.x, a.y, a.z],
              b: [b.x, b.y, b.z],
              c: [c.x, c.y, c.z],
              area,
            });
          }
        }
      }
    }
  });

  // Dense, neat cartoon grass across ALL flat & gently sloped green surfaces (~5,200 clusters!)
  const grassTufts = [];
  const flowerSpots = [];
  let totalArea = 0;
  for (const tri of grassTriangles) totalArea += tri.area;

  if (totalArea > 0) {
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const targetCount = 5200;
    for (const tri of grassTriangles) {
      const nSamples = Math.max(0, Math.round((tri.area / totalArea) * targetCount));
      for (let s = 0; s < nSamples; s++) {
        let r1 = rand();
        let r2 = rand();
        if (r1 + r2 > 1) {
          r1 = 1 - r1;
          r2 = 1 - r2;
        }
        // Pull slightly inward from cliff lips so grass never hangs off edges!
        const r0 = 1 - r1 - r2;
        const w0 = 0.08 + r0 * 0.76;
        const w1 = 0.08 + r1 * 0.76;
        const w2 = 1 - w0 - w1;
        const x = tri.a[0] * w0 + tri.b[0] * w1 + tri.c[0] * w2;
        const y = tri.a[1] * w0 + tri.b[1] * w1 + tri.c[1] * w2;
        const z = tri.a[2] * w0 + tri.b[2] * w1 + tri.c[2] * w2;
        if (detectedWaterY !== null && y <= detectedWaterY + 0.16) continue;

        grassTufts.push({
          pos: [x, y, z],
          rotY: rand() * Math.PI * 2,
          scale: 0.65 + rand() * 0.42,
        });
        if (rand() < 0.032) {
          const flowerPalette = ['#ffffff', '#facc15', '#ef4444', '#38bdf8', '#c084fc', '#f472b6', '#fb923c'];
          const fCol = flowerPalette[Math.floor(rand() * flowerPalette.length)];
          flowerSpots.push({
            pos: [x, y + 0.24, z],
            color: fCol,
            scale: 0.08 + rand() * 0.055,
          });
        }
      }
    }
  }

  return {
    waterY: detectedWaterY,
    treeCenters,
    pondCenters,
    grassTufts,
    flowerSpots,
  };
}
