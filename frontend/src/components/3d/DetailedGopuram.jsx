import React, { useRef, useMemo, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * TWEAKABLE CONSTANTS
 * Rich architectural palette for Vijayanagara granite and sandstone masonry
 */
export const GOPURAM_CONFIG = {
  stoneBase: '#3a2417',
  stoneTier: '#482d1c',
  stoneHighlight: '#5e3a24',
  goldPinnacle: '#f59e0b',
  lampColor: '#fde047',
  lampIntensity: 3.5,
};

/**
 * Generates procedural granite/sandstone normal and bump maps
 * via HTML5 Canvas in-memory (0 external network requests, 0 bundle overhead).
 */
function createProceduralStoneTextures() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  const heightMap = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      // Multi-frequency noise: macro stone blocks, chisel grooves, micro grain
      const n1 = Math.sin(x * 0.12) * Math.cos(y * 0.12) * 0.28;
      const n2 = Math.sin(x * 0.04 + y * 0.03) * 0.32;
      const n3 = (Math.random() - 0.5) * 0.22;
      const chisel = Math.sin(y * 0.75) * 0.1;
      const h = Math.max(0, Math.min(1, 0.5 + n1 + n2 + n3 + chisel));
      heightMap[idx] = h;

      const pIdx = idx * 4;
      const c = Math.floor(h * 255);
      data[pIdx] = c;
      data[pIdx + 1] = c;
      data[pIdx + 2] = c;
      data[pIdx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  // Sobel normal map generation
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d');
  const nImgData = nCtx.createImageData(size, size);
  const nData = nImgData.data;

  const strength = 3.0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xLeft = (x - 1 + size) % size;
      const xRight = (x + 1) % size;
      const yUp = (y - 1 + size) % size;
      const yDown = (y + 1) % size;

      const dX = (heightMap[y * size + xRight] - heightMap[y * size + xLeft]) * strength;
      const dY = (heightMap[yDown * size + x] - heightMap[yUp * size + x]) * strength;
      const dZ = 1.0;

      const len = Math.sqrt(dX * dX + dY * dY + dZ * dZ);
      const nx = (dX / len) * 0.5 + 0.5;
      const ny = (dY / len) * 0.5 + 0.5;
      const nz = (dZ / len) * 0.5 + 0.5;

      const idx = (y * size + x) * 4;
      nData[idx] = Math.floor(nx * 255);
      nData[idx + 1] = Math.floor(ny * 255);
      nData[idx + 2] = Math.floor(nz * 255);
      nData[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImgData, 0, 0);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);

  return { bumpMap, normalMap };
}

/**
 * DetailedGopuram Component
 * 
 * Authentic Vijayanagara-era Virupaksha Temple:
 * - Multi-stepped Adhisthana plinth & Sopana river-facing flight of stairs
 * - Hypostyle Ranga Mandapa pillared hall with carved capitals and cross-beams
 * - Deep sanctum garbhagriha portal with flickering ghee diya lamp
 * - 7 stepped vimana tiers with carved cornice dentils and glowing niche lanterns
 * - Vaulted Shikhara crown with 5 golden Kalasha finials
 * - Flanking monolithic Deepa Stambha (stone lamp pillar)
 */
export default function DetailedGopuram({ isTransitioning = false }) {
  const sanctumGlowRef = useRef();
  const crownGlowRef = useRef();
  const deepaGlowRef = useRef();
  const groupRef = useRef();
  const ridgesInstancedRef = useRef();
  const lampsInstancedRef = useRef();
  const mandapaPillarsRef = useRef();

  // Procedural stone maps
  const { bumpMap, normalMap } = useMemo(() => createProceduralStoneTextures(), []);

  // 7 Tier dimensions: [width, height, depth, yPosition]
  const tiers = useMemo(() => [
    { w: 5.8, h: 0.68, d: 3.9, y: 1.7 },
    { w: 5.0, h: 0.65, d: 3.3, y: 2.38 },
    { w: 4.3, h: 0.62, d: 2.8, y: 3.02 },
    { w: 3.6, h: 0.59, d: 2.3, y: 3.63 },
    { w: 2.9, h: 0.56, d: 1.9, y: 4.21 },
    { w: 2.3, h: 0.53, d: 1.5, y: 4.75 },
    { w: 1.7, h: 0.50, d: 1.2, y: 5.27 },
  ], []);

  // Cornice dentil matrices
  const ridgeTransforms = useMemo(() => {
    const matrices = [];
    const dummy = new THREE.Object3D();

    tiers.forEach((t) => {
      const numRidges = Math.floor(t.w * 3.8);
      const step = (t.w - 0.3) / (numRidges - 1);
      const startX = -(t.w - 0.3) / 2;

      for (let i = 0; i < numRidges; i++) {
        const x = startX + i * step;
        const y = t.y + t.h / 2;

        // Front cornice
        dummy.position.set(x, y, t.d / 2 + 0.09);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.12, 0.13, 0.14);
        dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());

        // Back cornice
        dummy.position.set(x, y, -(t.d / 2 + 0.09));
        dummy.rotation.set(0, Math.PI, 0);
        dummy.scale.set(0.12, 0.13, 0.14);
        dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());
      }
    });

    return matrices;
  }, [tiers]);

  // Glowing lamp niches on tier facades
  const lampTransforms = useMemo(() => {
    const matrices = [];
    const dummy = new THREE.Object3D();

    tiers.forEach((t) => {
      const numLamps = Math.max(2, Math.floor(t.w * 0.95));
      const step = (t.w - 0.8) / (numLamps - 1);
      const startX = -(t.w - 0.8) / 2;

      for (let i = 0; i < numLamps; i++) {
        const x = startX + i * step;
        dummy.position.set(x, t.y, t.d / 2 + 0.06);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.18, 0.26, 0.08);
        dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());
      }
    });

    return matrices;
  }, [tiers]);

  // Mandapa hypostyle pillars (8 fluted stone columns with capitals)
  const pillarTransforms = useMemo(() => {
    const matrices = [];
    const dummy = new THREE.Object3D();

    const positions = [
      [-2.4, 0.75, 2.8], [-1.0, 0.75, 2.8], [1.0, 0.75, 2.8], [2.4, 0.75, 2.8],
      [-2.4, 0.75, 4.2], [-1.0, 0.75, 4.2], [1.0, 0.75, 4.2], [2.4, 0.75, 4.2],
    ];

    positions.forEach(([px, py, pz]) => {
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.24, 1.5, 0.24);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    });

    return matrices;
  }, []);

  useLayoutEffect(() => {
    if (ridgesInstancedRef.current) {
      ridgeTransforms.forEach((matrix, i) => {
        ridgesInstancedRef.current.setMatrixAt(i, matrix);
      });
      ridgesInstancedRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lampsInstancedRef.current) {
      lampTransforms.forEach((matrix, i) => {
        lampsInstancedRef.current.setMatrixAt(i, matrix);
      });
      lampsInstancedRef.current.instanceMatrix.needsUpdate = true;
    }

    if (mandapaPillarsRef.current) {
      pillarTransforms.forEach((matrix, i) => {
        mandapaPillarsRef.current.setMatrixAt(i, matrix);
      });
      mandapaPillarsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [ridgeTransforms, lampTransforms, pillarTransforms]);

  // Sacred diya pulse and subtle temple breathing
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (sanctumGlowRef.current) {
      // Natural fire flicker: layered sine frequencies
      sanctumGlowRef.current.intensity =
        GOPURAM_CONFIG.lampIntensity +
        Math.sin(t * 3.2) * 0.45 +
        Math.sin(t * 7.1) * 0.25;
    }

    if (crownGlowRef.current) {
      crownGlowRef.current.intensity = 1.9 + Math.cos(t * 1.6) * 0.35;
    }

    if (deepaGlowRef.current) {
      deepaGlowRef.current.intensity = 2.2 + Math.sin(t * 4.5) * 0.4;
    }

    if (groupRef.current && !isTransitioning) {
      groupRef.current.rotation.y = Math.sin(t * 0.08) * 0.012;
    }
  });

  const stoneProps = {
    color: GOPURAM_CONFIG.stoneBase,
    roughness: 0.80,
    metalness: 0.16,
    bumpMap,
    bumpScale: 0.04,
    normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
  };

  const goldProps = {
    color: GOPURAM_CONFIG.goldPinnacle,
    roughness: 0.20,
    metalness: 0.92,
  };

  return (
    <group ref={groupRef} position={[0, -2.8, -4]}>
      {/* 1. Multi-Stepped Adhisthana Plinth Foundation */}
      <mesh position={[0, 0.2, 0.8]} castShadow receiveShadow>
        <boxGeometry args={[11.5, 0.4, 9.2]} />
        <meshStandardMaterial {...stoneProps} />
      </mesh>
      <mesh position={[0, 0.55, 0.8]} castShadow receiveShadow>
        <boxGeometry args={[10.2, 0.35, 8.0]} />
        <meshStandardMaterial {...stoneProps} color={GOPURAM_CONFIG.stoneHighlight} />
      </mesh>
      <mesh position={[0, 0.85, 0.8]} castShadow receiveShadow>
        <boxGeometry args={[9.0, 0.3, 7.0]} />
        <meshStandardMaterial {...stoneProps} />
      </mesh>

      {/* Sopana: Grand River-facing Stepped Flight of Stairs */}
      {[
        { y: 0.15, z: 5.5, w: 3.4, d: 0.6 },
        { y: 0.35, z: 5.0, w: 3.2, d: 0.6 },
        { y: 0.55, z: 4.5, w: 3.0, d: 0.6 },
        { y: 0.75, z: 4.0, w: 2.8, d: 0.6 },
      ].map((step, idx) => (
        <mesh key={idx} position={[0, step.y, step.z]} castShadow receiveShadow>
          <boxGeometry args={[step.w, 0.22, step.d]} />
          <meshStandardMaterial {...stoneProps} />
        </mesh>
      ))}

      {/* Flanking Balustrades on the steps */}
      {[-1.8, 1.8].map((x, idx) => (
        <mesh key={idx} position={[x, 0.45, 4.8]} castShadow receiveShadow>
          <boxGeometry args={[0.25, 0.65, 2.0]} />
          <meshStandardMaterial {...stoneProps} />
        </mesh>
      ))}

      {/* 2. Ranga Mandapa Hypostyle Hall Roof & Beams */}
      <mesh position={[0, 1.55, 3.5]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 0.22, 3.4]} />
        <meshStandardMaterial {...stoneProps} color={GOPURAM_CONFIG.stoneHighlight} />
      </mesh>

      {/* Instanced Mandapa Pillars */}
      <instancedMesh
        ref={mandapaPillarsRef}
        args={[null, null, pillarTransforms.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial {...stoneProps} />
      </instancedMesh>

      {/* 3. Ground Floor Main Sanctuary Block */}
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.2, 0.8, 4.6]} />
        <meshStandardMaterial {...stoneProps} />
      </mesh>

      {/* Deep Sanctum Garbhagriha Portal */}
      <mesh position={[0, 1.05, 2.32]}>
        <planeGeometry args={[1.6, 2.1]} />
        <meshBasicMaterial color="#060402" />
      </mesh>

      {/* Sacred Flickering Ghee Diya Light inside Sanctum */}
      <pointLight
        ref={sanctumGlowRef}
        position={[0, 1.15, 1.9]}
        color="#fbbf24"
        intensity={GOPURAM_CONFIG.lampIntensity}
        distance={11}
        decay={2}
        castShadow
        shadow-bias={-0.001}
      />

      {/* Ornate Portal Brass/Stone Doorway Frame */}
      {[-0.95, 0.95].map((x, idx) => (
        <mesh key={idx} position={[x, 1.05, 2.34]} castShadow>
          <boxGeometry args={[0.22, 2.1, 0.24]} />
          <meshStandardMaterial {...stoneProps} color={GOPURAM_CONFIG.stoneHighlight} />
        </mesh>
      ))}
      <mesh position={[0, 2.15, 2.34]} castShadow>
        <boxGeometry args={[2.2, 0.25, 0.28]} />
        <meshStandardMaterial {...stoneProps} color={GOPURAM_CONFIG.stoneHighlight} />
      </mesh>

      {/* 4. Seven Stepped Gopuram Tiers */}
      {tiers.map((t, idx) => (
        <group key={idx}>
          {/* Main Tier Block */}
          <mesh position={[0, t.y, 0]} castShadow receiveShadow>
            <boxGeometry args={[t.w, t.h, t.d]} />
            <meshStandardMaterial {...stoneProps} color={idx % 2 === 0 ? GOPURAM_CONFIG.stoneTier : GOPURAM_CONFIG.stoneBase} />
          </mesh>
          {/* Tier Overhanging Cornice Eave (Kapota) */}
          <mesh position={[0, t.y + t.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[t.w + 0.35, 0.12, t.d + 0.35]} />
            <meshStandardMaterial {...stoneProps} color={GOPURAM_CONFIG.stoneHighlight} />
          </mesh>
        </group>
      ))}

      {/* Instanced Cornice Ridges/Dentils across all tiers */}
      <instancedMesh
        ref={ridgesInstancedRef}
        args={[null, null, ridgeTransforms.length]}
        castShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial {...stoneProps} roughness={0.7} />
      </instancedMesh>

      {/* Instanced Glowing Emissive Lamp Niches on all tiers */}
      <instancedMesh
        ref={lampsInstancedRef}
        args={[null, null, lampTransforms.length]}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={GOPURAM_CONFIG.lampColor} />
      </instancedMesh>

      {/* 5. Barrel-Vaulted Shikhara Crown */}
      <mesh position={[0, 5.75, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.7, 0.7, 1.6, 20]} />
        <meshStandardMaterial {...stoneProps} color={GOPURAM_CONFIG.stoneHighlight} />
      </mesh>

      {/* 6. Five Golden Kalasha Pinnacles (Virupaksha signature) */}
      {[-0.6, -0.3, 0, 0.3, 0.6].map((x, idx) => (
        <group key={idx} position={[x, 6.45, 0]}>
          {/* Sacred Kumbha Urn Base */}
          <mesh position={[0, 0, 0]} castShadow>
            <sphereGeometry args={[0.13, 14, 14]} />
            <meshStandardMaterial {...goldProps} />
          </mesh>
          {/* Golden Spire Needle */}
          <mesh position={[0, 0.22, 0]} castShadow>
            <coneGeometry args={[0.065, 0.32, 14]} />
            <meshStandardMaterial {...goldProps} />
          </mesh>
        </group>
      ))}

      {/* Golden crown pinnacle point light */}
      <pointLight
        ref={crownGlowRef}
        position={[0, 6.7, 0.4]}
        color="#f59e0b"
        intensity={2.2}
        distance={7}
        decay={2}
      />

      {/* 7. Monolithic Deepa Stambha (Stone Lamp Pillar) on Riverbank */}
      <group position={[4.6, 0.6, 3.8]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.28, 2.6, 12]} />
          <meshStandardMaterial {...stoneProps} />
        </mesh>
        <mesh position={[0, 1.85, 0]} castShadow>
          <boxGeometry args={[0.65, 0.15, 0.65]} />
          <meshStandardMaterial {...stoneProps} />
        </mesh>
        {/* Burning Oil Lamp at Top of Pillar */}
        <mesh position={[0, 2.0, 0]}>
          <coneGeometry args={[0.16, 0.25, 10]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
        <pointLight
          ref={deepaGlowRef}
          position={[0, 2.1, 0]}
          color="#f59e0b"
          intensity={2.2}
          distance={8}
          decay={2}
        />
      </group>

      {/* Flanking Cloister Colonnades */}
      {[-4.2, 4.2].map((x, idx) => (
        <group key={idx} position={[x, 0.75, 0]}>
          <mesh position={[0, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 1.5, 4.2]} />
            <meshStandardMaterial {...stoneProps} />
          </mesh>
          <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.4, 0.16, 4.4]} />
            <meshStandardMaterial {...stoneProps} color={GOPURAM_CONFIG.stoneHighlight} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
