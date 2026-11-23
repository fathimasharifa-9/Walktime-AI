import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * TWEAKABLE CONSTANTS (Beginner-friendly)
 * Adjust Mysore palace facade colors and incandescent bulb counts here.
 */
export const MYSORE_CONFIG = {
  graniteColor: '#1e2029',
  domePink: '#831843', // Pink marble tone
  goldTrim: '#d97706',
  bulbColor: '#fef08a', // Warm incandescent electric glow
  bulbCount: 950,
};

/**
 * MysorePalaceVignette Component
 * 
 * Procedural representation of Mysore Palace (Amba Vilas) illuminated at night:
 * - Grand Indo-Saracenic symmetrical facade with central dome & corner towers
 * - Over 900 instanced glowing points outlining the arches and domes
 * - Golden night illumination reminiscent of the royal Dasara festival
 */
export default function MysorePalaceVignette({ position = [-8, -2.5, -32] }) {
  // Generate coordinates for glowing bulbs outlining domes and arches
  const bulbPositions = useMemo(() => {
    const pos = [];

    // 1. Central Dome Rim & Meridian Arches
    const domeRadius = 2.0;
    const domeY = 4.8;
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      pos.push(Math.cos(angle) * domeRadius, domeY, Math.sin(angle) * domeRadius);
    }

    // 2. Main Facade Rooflines & Parapets
    for (let x = -8; x <= 8; x += 0.35) {
      pos.push(x, 3.4, 1.8);
      pos.push(x, 1.8, 1.8);
    }

    // 3. Durbar Hall Arches (7 arched openings across facade)
    for (let arch = -3; arch <= 3; arch++) {
      const archCenterX = arch * 2.2;
      for (let a = 0; a <= Math.PI; a += 0.2) {
        pos.push(
          archCenterX + Math.cos(a) * 0.9,
          1.8 + Math.sin(a) * 0.9,
          1.82
        );
      }
    }

    // 4. Four Corner Tower Domes
    [-7.5, 7.5].forEach((towerX) => {
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        pos.push(towerX + Math.cos(angle) * 1.1, 4.2, Math.sin(angle) * 1.1);
      }
    });

    const floatArray = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i++) {
      floatArray[i] = pos[i];
    }
    return floatArray;
  }, []);

  const graniteProps = {
    color: MYSORE_CONFIG.graniteColor,
    roughness: 0.75,
    metalness: 0.25,
  };

  const domeProps = {
    color: MYSORE_CONFIG.domePink,
    roughness: 0.4,
    metalness: 0.6,
  };

  return (
    <group position={position}>
      {/* 1. Main Palace Building Mass */}
      <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[16.5, 3.2, 5.0]} />
        <meshStandardMaterial {...graniteProps} />
      </mesh>

      {/* 2. Central Grand Durbar Hall Archway Facade */}
      <mesh position={[0, 2.0, 1.5]} castShadow>
        <boxGeometry args={[6.5, 3.8, 1.5]} />
        <meshStandardMaterial {...graniteProps} />
      </mesh>

      {/* 3. Central Grand Dome (Pink marble) */}
      <mesh position={[0, 4.6, 0]} castShadow>
        <sphereGeometry args={[2.0, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial {...domeProps} />
      </mesh>
      {/* Golden Kalasha on Central Dome */}
      <mesh position={[0, 6.7, 0]}>
        <coneGeometry args={[0.18, 0.6, 12]} />
        <meshStandardMaterial color={MYSORE_CONFIG.goldTrim} metalness={0.9} roughness={0.2} />
      </mesh>

      {/* 4. Left & Right Flanking Corner Minaret Towers */}
      {[-7.5, 7.5].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          {/* Tower shaft */}
          <mesh position={[0, 2.2, 0]} castShadow>
            <cylinderGeometry args={[1.1, 1.25, 4.4, 16]} />
            <meshStandardMaterial {...graniteProps} />
          </mesh>
          {/* Tower Pink Dome */}
          <mesh position={[0, 4.4, 0]} castShadow>
            <sphereGeometry args={[1.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial {...domeProps} />
          </mesh>
          {/* Pinnacle */}
          <mesh position={[0, 5.6, 0]}>
            <coneGeometry args={[0.12, 0.4, 8]} />
            <meshStandardMaterial color={MYSORE_CONFIG.goldTrim} metalness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 5. Instanced Electric Light Bulbs (Over 900 points) */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[bulbPositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.11}
          color={MYSORE_CONFIG.bulbColor}
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Golden Radiance Light illuminating the courtyard */}
      <pointLight position={[0, 3.2, 3.5]} color="#fef08a" intensity={3.5} distance={14} decay={2} />
      <pointLight position={[-6.0, 3.0, 3.0]} color="#fef08a" intensity={2.0} distance={9} />
      <pointLight position={[6.0, 3.0, 3.0]} color="#fef08a" intensity={2.0} distance={9} />
    </group>
  );
}
