import React from 'react';

/**
 * TWEAKABLE CONSTANTS (Beginner-friendly)
 * Adjust Belur soapstone hues and star plinth dimensions here.
 */
export const BELUR_CONFIG = {
  soapstoneBase: '#1e293b', // Chloritic schist soapstone hue
  soapstoneAccent: '#334155',
  goldEmblem: '#f59e0b',
  pillarColor: '#475569',
};

/**
 * BelurVignette Component
 * 
 * Procedural representation of Chennakeshava Temple at Belur:
 * - Star-shaped (stellate) raised Jagati platform
 * - Ornate stepped soapstone vimana tower
 * - The famous freestanding Gravity Pillar (Deepa Stambha) in the courtyard
 */
export default function BelurVignette({ position = [4, -2.6, -22] }) {
  const soapstoneProps = {
    color: BELUR_CONFIG.soapstoneBase,
    roughness: 0.78,
    metalness: 0.22,
  };

  const goldProps = {
    color: BELUR_CONFIG.goldEmblem,
    roughness: 0.3,
    metalness: 0.8,
  };

  return (
    <group position={position}>
      {/* 1. Stellate / Star-Shaped Platform (Interlocking rotated plinths) */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.5, 0.6, 7.5]} />
        <meshStandardMaterial {...soapstoneProps} />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.5, 0.6, 7.5]} />
        <meshStandardMaterial {...soapstoneProps} color={BELUR_CONFIG.soapstoneAccent} />
      </mesh>

      {/* 2. Main Temple Sanctum with Intricate Stepped Tiers */}
      <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 1.6, 4.8]} />
        <meshStandardMaterial {...soapstoneProps} />
      </mesh>
      <mesh position={[0, 1.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 1.6, 4.8]} />
        <meshStandardMaterial {...soapstoneProps} />
      </mesh>

      {/* Receding Stellate Tower Tiers */}
      {[
        { w: 3.8, h: 0.6, y: 2.5 },
        { w: 3.0, h: 0.6, y: 3.1 },
        { w: 2.2, h: 0.55, y: 3.65 },
        { w: 1.5, h: 0.5, y: 4.15 },
      ].map((tier, idx) => (
        <group key={idx}>
          <mesh position={[0, tier.y, 0]} castShadow>
            <boxGeometry args={[tier.w, tier.h, tier.w]} />
            <meshStandardMaterial {...soapstoneProps} color={BELUR_CONFIG.soapstoneAccent} />
          </mesh>
          <mesh position={[0, tier.y, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <boxGeometry args={[tier.w, tier.h, tier.w]} />
            <meshStandardMaterial {...soapstoneProps} />
          </mesh>
        </group>
      ))}

      {/* 3. Hoysala Crest & Golden Kalasha Spire */}
      <mesh position={[0, 4.65, 0]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial {...goldProps} />
      </mesh>
      <mesh position={[0, 5.0, 0]}>
        <coneGeometry args={[0.15, 0.5, 16]} />
        <meshStandardMaterial {...goldProps} />
      </mesh>

      {/* Golden pinnacle point light */}
      <pointLight position={[0, 5.2, 0.5]} color="#f59e0b" intensity={2.0} distance={5} decay={2} />

      {/* 4. Freestanding Gravity Pillar (Deepa Stambha) in courtyard */}
      <group position={[-4.5, 0, 3.2]}>
        {/* Base */}
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[1.0, 0.4, 1.0]} />
          <meshStandardMaterial {...soapstoneProps} />
        </mesh>
        {/* Slender monolithic pillar shaft */}
        <mesh position={[0, 2.4, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.18, 4.2, 12]} />
          <meshStandardMaterial {...soapstoneProps} color={BELUR_CONFIG.pillarColor} />
        </mesh>
        {/* Pillar capital & lamp niche */}
        <mesh position={[0, 4.6, 0]}>
          <boxGeometry args={[0.45, 0.2, 0.45]} />
          <meshStandardMaterial {...goldProps} />
        </mesh>
        <pointLight position={[0, 4.8, 0]} color="#fbbf24" intensity={1.5} distance={4} />
      </group>
    </group>
  );
}
