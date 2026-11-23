import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * TWEAKABLE CONSTANTS
 * Deep sacred river colors reflecting twilight sky and temple lamps
 */
export const RIVER_CONFIG = {
  waterColor: '#140c08',
  shallowColor: '#2d180d',
  roughness: 0.10,
  metalness: 0.88,
  flowSpeed: 0.35,
};

/**
 * TungabhadraRiver Component
 * 
 * Renders the holy Tungabhadra river flowing in front of the Virupaksha complex.
 * Features:
 * - Subdivided plane with flowing vertex wave displacement in useFrame
 * - High specular reflection reflecting sunset god rays and golden gopuram lanterns
 * - Stepped granite ghats along the edge grounding the river with the temple architecture
 */
export default function TungabhadraRiver() {
  const meshRef = useRef();
  const geoRef = useRef();

  // Store original vertex coordinates for wave simulation
  const [initialYPositions] = useMemo(() => {
    // 56x56 grid with 48x48 segments
    const count = 49 * 49;
    const yPos = new Float32Array(count);
    return [yPos];
  }, []);

  useFrame(({ clock }) => {
    if (!geoRef.current) return;
    const t = clock.getElapsedTime() * RIVER_CONFIG.flowSpeed;
    const pos = geoRef.current.attributes.position;

    // Gentle flowing current across the river surface
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const v = pos.getY(i);
      // Dual wave interference: long swell + quick ripple
      const wave =
        Math.sin(u * 0.45 + t * 2.2) * 0.045 +
        Math.cos(v * 0.65 + t * 1.8) * 0.035 +
        Math.sin((u + v) * 0.8 - t * 3.0) * 0.02;

      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;
    geoRef.current.computeVertexNormals();
  });

  return (
    <group name="TungabhadraRiver">
      {/* Dynamic Water Mesh */}
      <mesh
        ref={meshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -2.85, 0]}
        receiveShadow
      >
        <planeGeometry ref={geoRef} args={[56, 56, 48, 48]} />
        <meshStandardMaterial
          color={RIVER_CONFIG.waterColor}
          roughness={RIVER_CONFIG.roughness}
          metalness={RIVER_CONFIG.metalness}
          envMapIntensity={2.0}
        />
      </mesh>

      {/* Stepped Granite Bathing Ghats (Pushkarini style steps) along the foreground */}
      <group position={[0, -2.8, 1.2]}>
        {[
          { y: -0.15, z: 0.0, w: 22, d: 2.2 },
          { y: -0.05, z: -0.8, w: 20, d: 1.8 },
          { y: 0.08, z: -1.6, w: 18, d: 1.6 },
        ].map((ghat, idx) => (
          <mesh key={idx} position={[0, ghat.y, ghat.z]} receiveShadow castShadow>
            <boxGeometry args={[ghat.w, 0.22, ghat.d]} />
            <meshStandardMaterial
              color="#3a2518"
              roughness={0.85}
              metalness={0.15}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
