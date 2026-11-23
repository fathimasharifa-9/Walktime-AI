import React from 'react';

/**
 * TWEAKABLE CONSTANTS (Beginner-friendly)
 * Adjust Gol Gumbaz basalt tone, dome size, and dusk illumination here.
 */
export const GOL_GUMBAZ_CONFIG = {
  basaltColor: '#1e1b24', // Dark Deccan basalt stone
  domeColor: '#2d2836',
  accentColor: '#4338ca', // Twilight indigo reflection
  glowColor: '#a855f7',
};

/**
 * GolGumbazVignette Component
 * 
 * Procedural representation of Gol Gumbaz at Vijayapura:
 * - Colossal unsupported hemispherical masonry dome
 * - Massive cubic mausoleum hall
 * - Four distinctive 7-storey octagonal corner minaret towers
 * - Twilight Deccan dusk illumination
 */
export default function GolGumbazVignette({ position = [0, -2.2, -44] }) {
  const basaltProps = {
    color: GOL_GUMBAZ_CONFIG.basaltColor,
    roughness: 0.85,
    metalness: 0.15,
  };

  const domeProps = {
    color: GOL_GUMBAZ_CONFIG.domeColor,
    roughness: 0.7,
    metalness: 0.3,
  };

  return (
    <group position={position}>
      {/* 1. Massive Cubic Tomb Chamber */}
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[9.5, 5.0, 9.5]} />
        <meshStandardMaterial {...basaltProps} />
      </mesh>

      {/* Arched facade relief on front face */}
      <mesh position={[0, 2.2, 4.8]}>
        <planeGeometry args={[3.2, 4.0]} />
        <meshBasicMaterial color="#0b0a0e" />
      </mesh>
      <mesh position={[0, 4.5, 4.85]}>
        <cylinderGeometry args={[1.6, 1.6, 0.2, 16, 1, false, 0, Math.PI]} />
        <meshStandardMaterial {...basaltProps} />
      </mesh>

      {/* 2. The Colossal Circular Dome (Second largest masonry dome in ancient world) */}
      <mesh position={[0, 5.0, 0]} castShadow>
        <sphereGeometry args={[4.2, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial {...domeProps} />
      </mesh>

      {/* Central Brass Crescent / Pinnacle Finial */}
      <mesh position={[0, 9.4, 0]}>
        <cylinderGeometry args={[0.08, 0.25, 0.8, 12]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* 3. Four 7-Storey Octagonal Corner Minarets */}
      {[
        [-5.2, -5.2],
        [5.2, -5.2],
        [-5.2, 5.2],
        [5.2, 5.2],
      ].map(([x, z], idx) => (
        <group key={idx} position={[x, 0, z]}>
          {/* Main octagonal tower shaft */}
          <mesh position={[0, 3.6, 0]} castShadow>
            <cylinderGeometry args={[0.85, 0.95, 7.2, 8]} />
            <meshStandardMaterial {...basaltProps} />
          </mesh>

          {/* 7 subtle storey rings */}
          {[1, 2, 3, 4, 5, 6].map((lvl) => (
            <mesh key={lvl} position={[0, lvl * 1.0, 0]}>
              <cylinderGeometry args={[0.98, 0.98, 0.08, 8]} />
              <meshStandardMaterial {...basaltProps} color="#383244" />
            </mesh>
          ))}

          {/* Minaret Crowning Cupola Dome */}
          <mesh position={[0, 7.6, 0]} castShadow>
            <sphereGeometry args={[0.85, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial {...domeProps} />
          </mesh>
        </group>
      ))}

      {/* Deccan Twilight Dusk Point Lights */}
      <pointLight position={[0, 6.5, 4.5]} color="#c084fc" intensity={2.5} distance={15} decay={2} />
      <pointLight position={[0, 1.5, 5.0]} color="#fbbf24" intensity={1.8} distance={7} />
    </group>
  );
}
