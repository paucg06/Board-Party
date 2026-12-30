import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MAP_DEFAULTS } from '../../shared/mapEffectsConfig.js';
import { BOARD_TILES } from '../../shared/boardData.js';
import {
  applyIslandMaterials,
  createHybridCartoonMaterial,
  createGrassClusterGeometry,
  createBotwGrassMaterial,
  createPathMaskTexture,
} from './islandMaterials.js';

function SkyDome() {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color('#4a98e8') },
        midColor: { value: new THREE.Color('#a6d6f7') },
        horizonColor: { value: new THREE.Color('#ffdec2') },
        sunDir: { value: new THREE.Vector3(0.42, 0.24, -0.87).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 c = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
          c = mix(c, topColor, smoothstep(0.24, 0.68, h));

          // Glowing Sunrise Sun Disc + Soft Golden Halo!
          float sunDot = max(dot(dir, normalize(sunDir)), 0.0);
          float halo = pow(sunDot, 12.0) * 0.55 + pow(sunDot, 48.0) * 0.45;
          float disc = smoothstep(0.9965, 0.9985, sunDot);
          c += vec3(1.0, 0.82, 0.52) * halo;
          c = mix(c, vec3(1.0, 0.98, 0.90), disc);

          gl_FragColor = vec4(c, 1.0);
        }
      `,
    });
  }, []);

  return (
    <mesh material={material} scale={[420, 420, 420]}>
      <sphereGeometry args={[1, 28, 28]} />
    </mesh>
  );
}

// Infinite Animated Cartoon Ocean with finer wave scale + sunrise shimmer!
function InfiniteOcean({ waterY = 0.35 }) {
  const timeUniform = useMemo(() => ({ value: 0 }), []);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: timeUniform,
        uNearColor: { value: new THREE.Color('#199ee0') },
        uMidColor: { value: new THREE.Color('#3bb6f0') },
        uHorizonColor: { value: new THREE.Color('#f7e4d2') },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float dist = length(wp.xz);
          float wave = (sin(wp.x * 0.9 + uTime * 1.5) + cos(wp.z * 0.85 + uTime * 1.25)) * 0.045;
          wp.y += wave * smoothstep(4.0, 22.0, dist);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uNearColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;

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
          float dist = length(vWorldPos.xz);

          // Finer, tighter stylized cartoon ocean ripples (2.5x smaller pattern!)
          vec2 uv1 = vWorldPos.xz * 0.88 + vec2(uTime * 0.24, uTime * 0.16);
          vec2 uv2 = vWorldPos.xz * 1.52 - vec2(uTime * 0.20, -uTime * 0.22);
          float n = noise(uv1) * 0.6 + noise(uv2) * 0.4;
          float ripple = smoothstep(0.66, 0.88, n);

          vec3 water = mix(uNearColor, uMidColor, smoothstep(8.0, 42.0, dist));
          water = mix(water, vec3(0.74, 0.95, 1.0), ripple * 0.30 * (1.0 - smoothstep(32.0, 95.0, dist)));

          // Subtle golden sunrise sheen on the distant horizon side (-Z)
          float sunSheen = smoothstep(0.2, 0.95, normalize(vWorldPos.xz).y * -1.0) * smoothstep(14.0, 90.0, dist);
          water += vec3(0.32, 0.20, 0.08) * sunSheen * (0.4 + ripple * 0.6);

          // Gentle fine shore foam near the island
          float shoreWave = sin(dist * 2.2 - uTime * 2.4) * 0.5 + 0.5;
          float shoreBand = (1.0 - smoothstep(6.0, 14.0, dist)) * smoothstep(0.70, 0.92, shoreWave * n * 1.35);
          water = mix(water, vec3(0.95, 0.99, 1.0), shoreBand * 0.45);

          // Seamless infinite fade into the sunrise horizon!
          float horizonFade = smoothstep(45.0, 195.0, dist);
          vec3 finalCol = mix(water, uHorizonColor, horizonFade);
          float alpha = 1.0 - smoothstep(185.0, 290.0, dist);

          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
    });
  }, [timeUniform]);

  useFrame(({ clock }) => {
    timeUniform.value = clock.getElapsedTime();
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, waterY, 0]} material={material} receiveShadow>
      <circleGeometry args={[310, 72]} />
    </mesh>
  );
}

// Lush BOTW-style Swaying Grass Blades + Tiny Daisies + Falling Tree Leaves + Pond Sparkles!
function IslandDecorations({ anchors, leafTexture, pathMaskTex }) {
  const grassRef = useRef();
  const flowerRef = useRef();
  const leavesGroupRef = useRef();
  const pondGroupRef = useRef();
  const timeUniform = useMemo(() => ({ value: 0 }), []);
  const grassGeo = useMemo(() => createGrassClusterGeometry(), []);
  const grassMat = useMemo(() => createBotwGrassMaterial(timeUniform, pathMaskTex), [timeUniform, pathMaskTex]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { visibleTufts, visibleFlowers, treeLeafSeeds, pondSeeds } = useMemo(() => {
    const cutPaths = MAP_DEFAULTS.grassPaths || [];
    const isCut = (pt) => {
      if (
        cutPaths.some((cp) => {
          if (cp.mode === 'green' || cp.mode === 'snow') return false;
          const dx = pt[0] - cp.x;
          const dy = pt[1] - cp.y;
          const dz = pt[2] - cp.z;
          return dx * dx + dz * dz < cp.r * cp.r && Math.abs(dy) < 1.2;
        })
      ) {
        return true;
      }
      // Auto-clear grass underneath EVERY board tile (even if noPath is true!)
      if (
        BOARD_TILES.some((t) => {
          const dx = pt[0] - t.pos[0];
          const dy = pt[1] - t.pos[1];
          const dz = pt[2] - t.pos[2];
          const rad = (t.radius || 0.24) + 0.36;
          return dx * dx + dz * dz < rad * rad && Math.abs(dy) < 0.85;
        })
      ) {
        return true;
      }
      // Auto-clear grass along connected auto-path segments
      for (let i = 0; i < BOARD_TILES.length - 1; i++) {
        if (BOARD_TILES[i].noPath || BOARD_TILES[i + 1].noPath) continue;
        const a = BOARD_TILES[i].pos;
        const b = BOARD_TILES[i + 1].pos;
        const vx = b[0] - a[0];
        const vz = b[2] - a[2];
        const lenSq = vx * vx + vz * vz;
        if (lenSq > 30.25 || lenSq < 0.0001) continue;
        const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * vx + (pt[2] - a[2]) * vz) / lenSq));
        const cx = a[0] + vx * t;
        const cy = a[1] + (b[1] - a[1]) * t;
        const cz = a[2] + vz * t;
        const cutRad = (MAP_DEFAULTS.autoPathWidth ?? 0.36) + 0.04;
        if ((pt[0] - cx) ** 2 + (pt[2] - cz) ** 2 < cutRad * cutRad && Math.abs(pt[1] - cy) < 0.95) {
          return true;
        }
      }
      return false;
    };

    const tufts = (anchors?.grassTufts || []).filter((t) => !isCut(t.pos));
    const flowers = (anchors?.flowerSpots || []).filter((f) => !isCut(f.pos));

    const leaves = [];
    (anchors?.treeCenters || []).forEach((tc, ti) => {
      for (let k = 0; k < 4; k++) {
        leaves.push({
          cx: tc.pos[0],
          cy: tc.pos[1],
          cz: tc.pos[2],
          r: tc.radius * (0.45 + (k % 3) * 0.3),
          phase: (ti * 0.37 + k * 0.25) % 1,
          speed: 0.16 + (k % 3) * 0.05,
        });
      }
    });

    const droplets = [];
    (anchors?.pondCenters || []).forEach((pc, pi) => {
      for (let k = 0; k < 10; k++) {
        droplets.push({
          cx: pc.pos[0],
          cy: pc.pos[1],
          cz: pc.pos[2],
          ox: Math.sin(k * 2.1 + pi) * 0.75 * pc.sx,
          oz: Math.cos(k * 1.7 + pi) * 0.75 * pc.sz,
          phase: (pi * 0.29 + k * 0.11) % 1,
          speed: 0.45 + (k % 4) * 0.12,
        });
      }
    });

    return { visibleTufts: tufts, visibleFlowers: flowers, treeLeafSeeds: leaves, pondSeeds: droplets };
  }, [anchors]);

  useEffect(() => {
    if (grassRef.current) {
      visibleTufts.forEach((item, i) => {
        dummy.position.set(item.pos[0], item.pos[1], item.pos[2]);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.setScalar(item.scale);
        dummy.updateMatrix();
        grassRef.current.setMatrixAt(i, dummy.matrix);
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
    }
    if (flowerRef.current) {
      const col = new THREE.Color();
      visibleFlowers.forEach((item, i) => {
        dummy.position.set(item.pos[0], item.pos[1], item.pos[2]);
        dummy.rotation.set(-Math.PI / 2, i * 0.7, 0);
        dummy.scale.setScalar(item.scale);
        dummy.updateMatrix();
        flowerRef.current.setMatrixAt(i, dummy.matrix);
        flowerRef.current.setColorAt(i, col.set(item.color));
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true;
    }
  }, [visibleTufts, visibleFlowers, dummy]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    timeUniform.value = t;

    if (leavesGroupRef.current) {
      leavesGroupRef.current.children.forEach((child, idx) => {
        const s = treeLeafSeeds[idx];
        if (!s) return;
        const cyc = (t * s.speed + s.phase) % 1;
        child.position.set(
          s.cx + Math.sin(t * 2.0 + s.phase * 12) * s.r,
          s.cy - cyc * 1.95,
          s.cz + Math.cos(t * 1.7 + s.phase * 12) * s.r
        );
        child.material.rotation = Math.sin(t * 3.1 + s.phase * 9) * 0.9;
        child.material.opacity = Math.sin(cyc * Math.PI) * 0.85;
      });
    }

    if (pondGroupRef.current) {
      pondGroupRef.current.children.forEach((child, idx) => {
        const s = pondSeeds[idx];
        if (!s) return;
        const cyc = (t * s.speed + s.phase) % 1;
        child.position.set(
          s.cx + s.ox + Math.sin(t * 2.6 + s.phase * 10) * 0.14,
          s.cy + cyc * 0.75,
          s.cz + s.oz + Math.cos(t * 2.2 + s.phase * 10) * 0.14
        );
        const sc = Math.sin(cyc * Math.PI) * 0.95;
        child.scale.setScalar(Math.max(0.01, sc));
      });
    }
  });

  if (!anchors) return null;

  return (
    <group>
      {/* Dense Breath-of-the-Wild Swaying Grass Meadow */}
      {visibleTufts.length > 0 && (
        <instancedMesh ref={grassRef} args={[grassGeo, grassMat, visibleTufts.length]} frustumCulled={false} />
      )}

      {/* Tiny White & Red Daisy Petals */}
      {visibleFlowers.length > 0 && (
        <instancedMesh ref={flowerRef} args={[null, null, visibleFlowers.length]}>
          <circleGeometry args={[1, 6]} />
          <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
        </instancedMesh>
      )}

      {/* Falling Leaves around EVERY Pine Tree */}
      <group ref={leavesGroupRef}>
        {treeLeafSeeds.map((_, idx) => (
          <sprite key={idx} scale={[0.24, 0.24, 1]}>
            <spriteMaterial map={leafTexture} transparent depthWrite={false} />
          </sprite>
        ))}
      </group>

      {/* Shimmering Water Droplets over EVERY Pond */}
      <group ref={pondGroupRef}>
        {pondSeeds.map((_, idx) => (
          <mesh key={idx}>
            <octahedronGeometry args={[0.085, 0]} />
            <meshBasicMaterial color={idx % 2 === 0 ? '#e0faff' : '#38bdf8'} transparent opacity={0.88} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function createWiiPartyMaterial(sourceMap, preset = MAP_DEFAULTS.shader) {
  const uniforms = {
    uMap: { value: sourceMap },
    uUvOffset: { value: sourceMap ? sourceMap.offset.clone() : new THREE.Vector2(0, 0) },
    uUvRepeat: { value: sourceMap ? sourceMap.repeat.clone() : new THREE.Vector2(1, 1) },
    uLightDir: { value: new THREE.Vector3(-0.55, 0.78, 0.45).normalize() },
    uDelight: { value: preset.delight },
    uPoster: { value: preset.poster },
    uRim: { value: preset.rim },
    uSat: { value: preset.sat },
    uOutline: { value: preset.outline },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec2 uUvOffset;
      uniform vec2 uUvRepeat;
      uniform vec3 uLightDir;
      uniform float uDelight;
      uniform float uPoster;
      uniform float uRim;
      uniform float uSat;
      uniform float uOutline;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      vec3 adjustSat(vec3 col, float sat) {
        float l = dot(col, vec3(0.299, 0.587, 0.114));
        return mix(vec3(l), col, sat);
      }

      void main() {
        vec2 uv = vUv * uUvRepeat + uUvOffset;
        vec3 albedo = texture2D(uMap, uv).rgb;

        float lum = dot(albedo, vec3(0.299, 0.587, 0.114));
        vec3 lifted = pow(max(albedo, 0.001), vec3(mix(1.0, 0.78, uDelight)));
        albedo = mix(albedo, lifted, smoothstep(0.6, 0.05, lum) * uDelight);
        albedo = adjustSat(albedo, uSat);

        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        float ndotl = dot(N, normalize(uLightDir));
        float light = 0.78 + smoothstep(-0.3, 0.85, ndotl) * 0.28;
        vec3 lightTint = mix(vec3(0.92, 0.96, 1.02), vec3(1.03, 1.01, 0.96), smoothstep(-0.2, 0.5, ndotl));
        vec3 col = albedo * light * lightTint;

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        col += vec3(1.0, 0.96, 0.86) * fresnel * uRim * 0.32;

        float edgeInk = smoothstep(0.22, 0.06, max(dot(N, V), 0.0));
        col = mix(col, vec3(0.24, 0.16, 0.12), edgeInk * uOutline * 0.32);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function MapaGLB({ onLoadProgress, onLoaded, onAnchorsReady, pathMaskTex }) {
  const [modelScene, setModelScene] = useState(null);
  const timeUniform = useMemo(() => ({ value: 0 }), []);

  useFrame(({ clock }) => {
    timeUniform.value = clock.getElapsedTime();
  });

  useEffect(() => {
    let mounted = true;
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://unpkg.com/three@0.174.0/examples/jsm/libs/draco/');
    loader.setDRACOLoader(draco);

    loader.load(
      './models/mapa.glb?v=10',
      (gltf) => {
        if (!mounted) return;
        const root = gltf.scene;

        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        // 1.5x bigger island (27 units instead of 18!)
        const scale = 27 / (Math.max(size.x, size.y, size.z) || 1);
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

        const anchors = applyIslandMaterials(root, timeUniform, pathMaskTex);
        if (onAnchorsReady) {
          onAnchorsReady(anchors);
        }

        // Load preserved grey cartoon rocks on top of the updated terrain
        fetch('./models/rocks.json?v=1')
          .then((r) => (r.ok ? r.json() : []))
          .then((rocks) => {
            if (!mounted || !Array.isArray(rocks) || rocks.length === 0) return;
            const stoneMat = createHybridCartoonMaterial(
              null,
              new THREE.Color('#9ca3af'),
              { isStone: true },
              timeUniform,
              pathMaskTex
            );
            const rocksGroup = new THREE.Group();
            rocksGroup.name = 'PreservedRocks';
            for (const rk of rocks) {
              const g = new THREE.BufferGeometry();
              g.setAttribute('position', new THREE.Float32BufferAttribute(rk.pos, 3));
              g.setAttribute('normal', new THREE.Float32BufferAttribute(rk.norm, 3));
              if (rk.idx) g.setIndex(rk.idx);
              const m = new THREE.Mesh(g, stoneMat);
              m.name = rk.name;
              m.castShadow = true;
              m.receiveShadow = true;
              rocksGroup.add(m);
            }
            // Counteract root transform since rocks.json is already in normalized world space
            rocksGroup.position.set(center.x, box.min.y, center.z);
            rocksGroup.scale.setScalar(1 / scale);
            root.add(rocksGroup);
          })
          .catch(() => {});

        setModelScene(root);
        if (onLoadProgress) onLoadProgress(100);
        if (onLoaded) onLoaded();
      },
      (xhr) => {
        if (!mounted || !onLoadProgress) return;
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          onLoadProgress(pct);
        }
      },
      () => {
        if (mounted && onLoaded) onLoaded();
      }
    );

    return () => {
      mounted = false;
    };
  }, []);

  if (!modelScene) return null;
  return <primitive object={modelScene} />;
}

function WaterfallsLayer() {
  const timeUniform = useMemo(() => ({ uTime: { value: 0 } }), []);
  const puffsRefs = useRef([]);

  const wfMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: timeUniform,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y);
        }
        void main() {
          vec2 uv1 = vec2(vUv.x * 6.0, vUv.y * 3.5 + uTime * 2.2);
          vec2 uv2 = vec2(vUv.x * 11.0 + 1.7, vUv.y * 6.0 + uTime * 3.4);
          float n = noise(uv1) * 0.65 + noise(uv2) * 0.35;
          float foam = smoothstep(0.54, 0.82, n);
          float edgeFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float topBottomFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          float splash = smoothstep(0.24, 0.0, vUv.y) * 0.7;
          vec3 waterCol = mix(vec3(0.42, 0.84, 0.98), vec3(0.96, 0.99, 1.0), clamp(foam + splash, 0.0, 1.0));
          float alpha = (0.4 + foam * 0.5 + splash * 0.35) * edgeFade * topBottomFade;
          gl_FragColor = vec4(waterCol, alpha);
        }
      `,
    });
  }, [timeUniform]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    timeUniform.uTime.value = t;
    puffsRefs.current.forEach((group, wIdx) => {
      if (!group) return;
      const wf = MAP_DEFAULTS.waterfalls[wIdx];
      const baseY = -(wf.h || 2.3) / 2 + 0.08;
      group.children.forEach((pf, idx) => {
        const cyc = (t * 2.2 + idx * 0.37) % 1;
        pf.position.y = baseY + Math.sin(cyc * Math.PI) * 0.2;
        pf.scale.setScalar(0.65 + Math.sin(cyc * Math.PI) * 0.7);
      });
    });
  });

  return (
    <group>
      {MAP_DEFAULTS.waterfalls.map((wf, idx) => (
        <group
          key={idx}
          position={wf.pos}
          rotation={[
            THREE.MathUtils.degToRad(wf.rot[0] || 0),
            THREE.MathUtils.degToRad(wf.rot[1] || 0),
            THREE.MathUtils.degToRad(wf.rot[2] || 0),
          ]}
        >
          <mesh material={wfMaterial} scale={[wf.w || 0.95, wf.h || 2.3, 1]}>
            <planeGeometry args={[1, 1]} />
          </mesh>
          <group ref={(el) => (puffsRefs.current[idx] = el)}>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh
                key={i}
                position={[(i - 2) * 0.14 * (wf.w || 1), -(wf.h || 2.3) / 2 + 0.08, 0.1]}
              >
                <dodecahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial color="#eaf9ff" transparent opacity={0.72} roughness={0.9} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

// Flat Solid-Color Leaf Texture (clean flat teardrop shape, no veins or relief)
function createFlatLeafTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.translate(64, 64);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#5ec944';
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.bezierCurveTo(36, -20, 34, 26, 0, 44);
  ctx.bezierCurveTo(-34, 26, -36, -20, 0, -46);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMistTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(195, 202, 212, 0.7)');
  g.addColorStop(0.5, 'rgba(175, 184, 196, 0.32)');
  g.addColorStop(1, 'rgba(160, 170, 182, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ParticleEmitter({ fx, leafTexture, mistTexture }) {
  const groupRef = useRef();
  const isFire = fx.fxType === 'fire';
  const isSnow = fx.fxType === 'snow';
  const isHeat = fx.fxType === 'heat';
  const isMist = fx.fxType === 'mist';
  const count = isFire ? 16 : isSnow ? 26 : isHeat ? 20 : isMist ? 14 : 18;

  const seeds = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      ox: Math.sin(i * 12.7) * 0.5 * (isFire ? 0.45 : 2.6),
      oz: Math.cos(i * 9.3) * 0.5 * (isFire ? 0.45 : 2.6),
      phase: i / count,
      speed: isFire ? 1.4 + (i % 4) * 0.3 : isHeat ? 0.5 + (i % 4) * 0.12 : isMist ? 0.14 + (i % 4) * 0.04 : isSnow ? 0.32 + (i % 5) * 0.08 : 0.24 + (i % 4) * 0.06,
      color: isFire
        ? i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#f97316' : '#ef4444'
        : isHeat
          ? i % 2 === 0 ? '#fef08a' : '#fb923c'
          : '#ffffff',
    }));
  }, [count, isFire, isSnow, isHeat, isMist]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const op = fx.opacity ?? 0.72;
    groupRef.current.children.forEach((child, idx) => {
      const p = seeds[idx];
      if (!p) return;
      const cyc = (t * p.speed + p.phase) % 1;
      if (isFire) {
        child.position.set(
          p.ox * (1 - cyc * 0.5) + Math.sin(t * 7 + p.phase * 12) * 0.08,
          cyc * 1.15,
          p.oz * (1 - cyc * 0.5)
        );
        const sc = Math.sin(cyc * Math.PI) * 1.15;
        child.scale.setScalar(Math.max(0.01, sc));
      } else if (isSnow) {
        child.position.set(
          p.ox + Math.sin(t * 1.8 + p.phase * 10) * 0.35,
          1.4 - cyc * 2.8,
          p.oz + Math.cos(t * 1.5 + p.phase * 10) * 0.35
        );
      } else if (isHeat) {
        child.position.set(
          p.ox + Math.sin(t * 3.0 + p.phase * 12) * 0.25,
          -0.2 + cyc * 1.8,
          p.oz + Math.cos(t * 2.5 + p.phase * 10) * 0.25
        );
        const sc = Math.sin(cyc * Math.PI) * 1.1;
        child.scale.setScalar(Math.max(0.01, sc));
        child.rotation.y = t * 4;
      } else if (isMist) {
        child.position.set(
          p.ox + Math.sin(t * 0.8 + p.phase * 9) * 0.65,
          Math.sin(t * 0.6 + p.phase * 6) * 0.22,
          p.oz + Math.cos(t * 0.7 + p.phase * 9) * 0.55
        );
        const pulse = 1.25 + Math.sin(cyc * Math.PI) * 0.65;
        child.scale.set(pulse * 1.35, pulse * 0.95, 1);
        child.material.opacity = Math.sin(cyc * Math.PI) * op * 0.75;
      } else {
        child.position.set(
          p.ox + Math.sin(t * 2.1 + p.phase * 9) * 0.6,
          1.4 - cyc * 2.6,
          p.oz + Math.cos(t * 1.8 + p.phase * 9) * 0.45
        );
        child.material.rotation = Math.sin(t * 3.0 + p.phase * 8) * 0.85;
        child.material.opacity = Math.sin(cyc * Math.PI) * op;
      }
    });
  });

  return (
    <group
      position={fx.pos}
      rotation={[
        THREE.MathUtils.degToRad(fx.rot?.[0] || 0),
        THREE.MathUtils.degToRad(fx.rot?.[1] || 0),
        THREE.MathUtils.degToRad(fx.rot?.[2] || 0),
      ]}
      scale={fx.scale || 1}
    >
      <group ref={groupRef}>
        {seeds.map((s, idx) =>
          isFire ? (
            <mesh key={idx}>
              <dodecahedronGeometry args={[0.11, 0]} />
              <meshBasicMaterial color={s.color} transparent opacity={0.9} />
            </mesh>
          ) : isSnow ? (
            <mesh key={idx}>
              <sphereGeometry args={[0.055, 6, 6]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.92} />
            </mesh>
          ) : isHeat ? (
            <mesh key={idx}>
              <octahedronGeometry args={[0.045, 0]} />
              <meshBasicMaterial color={s.color} transparent opacity={0.78} />
            </mesh>
          ) : isMist ? (
            <sprite key={idx} scale={[1.6, 1.15, 1]}>
              <spriteMaterial map={mistTexture} transparent depthWrite={false} />
            </sprite>
          ) : (
            <sprite key={idx} scale={[0.22, 0.22, 1]}>
              <spriteMaterial map={leafTexture} transparent depthWrite={false} />
            </sprite>
          )
        )}
      </group>
    </group>
  );
}

export default function MountainEnvironment({ onLoadProgress, onLoaded, pawnPositionsRef }) {
  const leafTexture = useMemo(() => createFlatLeafTexture(), []);
  const mistTexture = useMemo(() => createMistTexture(), []);
  const pathMaskTex = useMemo(() => {
    const autoTiles = BOARD_TILES.map((t) => ({
      x: t.pos[0],
      y: t.pos[1],
      z: t.pos[2],
      r: t.radius || 0.24,
      noPath: Boolean(t.noPath),
    }));
    return createPathMaskTexture(MAP_DEFAULTS.grassPaths || [], autoTiles, MAP_DEFAULTS.autoPathWidth ?? 0.36);
  }, []);
  const [anchors, setAnchors] = useState(null);
  const waterY = anchors?.waterY ?? 0.35;

  return (
    <group>
      <SkyDome />
      <InfiniteOcean waterY={waterY} />
      <MapaGLB onLoadProgress={onLoadProgress} onLoaded={onLoaded} onAnchorsReady={setAnchors} pathMaskTex={pathMaskTex} />
      <IslandDecorations anchors={anchors} leafTexture={leafTexture} pathMaskTex={pathMaskTex} pawnPositionsRef={pawnPositionsRef} />
      <WaterfallsLayer />
      {MAP_DEFAULTS.effects.map((fx, idx) => (
        <ParticleEmitter key={idx} fx={fx} leafTexture={leafTexture} mistTexture={mistTexture} />
      ))}
    </group>
  );
}
