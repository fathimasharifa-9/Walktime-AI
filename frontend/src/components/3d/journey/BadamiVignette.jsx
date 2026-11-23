import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * TWEAKABLE CONSTANTS (Beginner-friendly)
 * Adjust Badami cliff colors, torch intensities, and cliff dimensions here.
 */
export const BADAMI_CONFIG = {
  cliffColor: '#881337', // Deep red-sandstone cliff tone
  rockHighlight: '#b91c1c',
  caveShadow: '#050202',
  torchColor: '#f97316',
};

/**
 * BadamiVignette Component
 * 
 * Procedural representation of Badami Cave Temples:
 * - Towering red sandstone ravine bluffs carved with 4 rock-cut sanctuaries
 * - Monolithic verandah colonnades
 * - Glowing oil torches outside the cave entrances
 */
export default function BadamiVignette({ position = [12, -2.5, -12] }) {
  const torchLightRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (torchLightRef.current) {
      // Natural torch flicker effect
      torchLightRef.current.intensity = 2.4 + Math.sin(t * 7.0) * 0.4 + Math.cos(t * 11.0) * 0.3;
    }
  });

  const cliffProps = {
    color: BADAMI_CONFIG.cliffColor,
    roughness: 0.9,
    metalness: 0.1,
    flatShading: true,
  };

  const caveProps = {
    color: BADAMI_CONFIG.caveShadow,
    roughness: 1.0,
  };

  return (
    <group position={position}>
      {/* 1. Main Red Sandstone Cliff Face */}
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[14, 8, 4]} />
        <meshStandardMaterial {...cliffProps} />
      </mesh>

      {/* Stepped Cliff Outcrops flanking the ravine */}
      <mesh position={[-6.5, 2.5, 1.5]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 6, 5]} />
        <meshStandardMaterial {...cliffProps} color={BADAMI_CONFIG.rockHighlight} />
      </mesh>
      <mesh position={[6.5, 3.0, 1.2]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 7, 4.5]} />
        <meshStandardMaterial {...cliffProps} />
      </mesh>

      {/* 2. Four Rock-Cut Cave Excavations (Caves 1 to 4) */}
      {[-4.2, -1.4, 1.4, 4.2].map((x, idx) => (
        <group key={idx} position={[x, 1.2, 2.02]}>
          {/* Dark carved cave entrance hollow */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[2.0, 2.2, 0.4]} />
            <meshStandardMaterial {...caveProps} />
          </mesh>

          {/* Cave verandah monolithic columns */}
          {[-0.6, 0.6].map((colX, cIdx) => (
            <mesh key={cIdx} position={[colX, 0, 0.22]} castShadow>
              <cylinderGeometry args={[0.12, 0.14, 2.1, 8]} />
              <meshStandardMaterial {...cliffProps} color={BADAMI_CONFIG.rockHighlight} />
            </mesh>
          ))}

          {/* Overhanging cave roof lintel */}
          <mesh position={[0, 1.15, 0.3]}>
            <boxGeometry args={[2.3, 0.2, 0.5]} />
            <meshStandardMaterial {...cliffProps} />
          </mesh>
        </group>
      ))}

      {/* 3. Glowing Evening Torch Point Light outside Cave 3 */}
      <pointLight
        ref={torchLightRef}
        position={[1.4, 1.6, 2.8]}
        color={BADAMI_CONFIG.torchColor}
        intensity={2.8}
        distance={8}
        decay={2}
      />

      {/* Stone steps ascending the ravine */}
      {[0, 1, 2, 3].map((step) => (
        <mesh key={step} position={[0, step * 0.25, 2.5 + step * 0.4]} receiveShadow>
          <boxGeometry args={[3.5, 0.25, 0.5]} />
          <meshStandardMaterial {...cliffProps} />
        </mesh>
      ))}
    </group>
  );
}
