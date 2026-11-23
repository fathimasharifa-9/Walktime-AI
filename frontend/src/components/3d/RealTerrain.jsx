import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * RealTerrain Component
 * 
 * Clean, organic water plane for the sacred Tungabhadra river (zero boxes, zero cylinders).
 * Features dynamic vertex wave current and realistic specular reflections.
 */
export default function RealTerrain() {
  const riverRef = useRef();
  const riverGeoRef = useRef();

  useFrame(({ clock }) => {
    if (!riverGeoRef.current) return;
    const t = clock.getElapsedTime() * 0.4;
    const pos = riverGeoRef.current.attributes.position;

    // Gentle flowing current ripples
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const v = pos.getY(i);
      const wave =
        Math.sin(u * 0.35 + t * 2.0) * 0.035 +
        Math.cos(v * 0.55 + t * 1.5) * 0.025;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;
    riverGeoRef.current.computeVertexNormals();
  });

  return (
    <group name="RealTerrain">
      {/* Sacred Tungabhadra River Water Plane */}
      <mesh
        ref={riverRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -2.85, 0]}
        receiveShadow
      >
        <planeGeometry ref={riverGeoRef} args={[64, 48, 48, 36]} />
        <meshStandardMaterial
          color="#120c08"
          roughness={0.10}
          metalness={0.90}
          envMapIntensity={2.0}
        />
      </mesh>
    </group>
  );
}
