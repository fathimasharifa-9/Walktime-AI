import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * VolumetricAtmosphere Component
 * 
 * Subtle, cinematic atmospheric environmental effects:
 * - Soft warm sunbeams / god rays with gentle breathing opacity
 * - Low-density golden dust motes drifting naturally
 * - Light horizontal river haze over the water
 */
export default function VolumetricAtmosphere() {
  const embersRef = useRef();
  const hazeGroupRef = useRef();
  const godRaysGroupRef = useRef();

  const emberCount = 220;

  // Initialize random floating dust particles
  const [positions, scales, twinklePhases] = useMemo(() => {
    const pos = new Float32Array(emberCount * 3);
    const sca = new Float32Array(emberCount);
    const twk = new Float32Array(emberCount);

    for (let i = 0; i < emberCount; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 24;
      pos[i3 + 1] = Math.random() * 8.0 - 2.5;
      pos[i3 + 2] = (Math.random() - 0.5) * 16;

      sca[i] = Math.random() * 0.06 + 0.025;
      twk[i] = Math.random() * Math.PI * 2;
    }

    return [pos, sca, twk];
  }, []);

  // Subtle angled sunbeam planes
  const godRays = useMemo(() => [
    { pos: [-3.8, 3.5, -9], rot: [0.12, 0.35, -0.42], scale: [4.8, 15, 1] },
    { pos: [0.5, 4.2, -11], rot: [0.15, 0.0, -0.12], scale: [5.6, 17, 1] },
    { pos: [4.2, 3.8, -10], rot: [0.12, -0.32, 0.38], scale: [5.0, 16, 1] },
  ], []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Gentle dust drift
    if (embersRef.current) {
      const posAttr = embersRef.current.geometry.attributes.position;
      const array = posAttr.array;

      for (let i = 0; i < emberCount; i++) {
        const i3 = i * 3;
        array[i3 + 1] += 0.004 * (0.8 + Math.sin(twinklePhases[i] + t) * 0.3);
        array[i3] += Math.sin(t * 0.4 + twinklePhases[i]) * 0.0025;

        if (array[i3 + 1] > 6.0) {
          array[i3 + 1] = -2.5;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Gentle river haze drift
    if (hazeGroupRef.current) {
      hazeGroupRef.current.children.forEach((child, idx) => {
        child.position.x = Math.sin(t * 0.1 + idx * 1.5) * 1.2;
      });
    }

    // Subtle sunbeam opacity breathing
    if (godRaysGroupRef.current) {
      const pulse = 0.9 + Math.sin(t * 0.35) * 0.1;
      godRaysGroupRef.current.children.forEach((ray) => {
        if (ray.material) {
          ray.material.opacity = 0.10 * pulse;
        }
      });
    }
  });

  return (
    <group name="VolumetricAtmosphere">
      {/* 1. Subtle God Rays */}
      <group ref={godRaysGroupRef}>
        {godRays.map((ray, idx) => (
          <mesh
            key={idx}
            position={ray.pos}
            rotation={ray.rot}
            scale={ray.scale}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              color="#f97316"
              transparent
              opacity={0.10}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* 2. Floating Golden Dust Motes */}
      <points ref={embersRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.055}
          color="#fde047"
          transparent
          opacity={0.7}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* 3. Soft River Haze Layer */}
      <group ref={hazeGroupRef} position={[0, -2.6, 2]}>
        {[-2, 2].map((zOffset, idx) => (
          <mesh
            key={idx}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, idx * 0.1, zOffset]}
          >
            <planeGeometry args={[38, 12]} />
            <meshBasicMaterial
              color="#d97706"
              transparent
              opacity={0.05}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
