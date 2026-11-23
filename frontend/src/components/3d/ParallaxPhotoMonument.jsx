import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

/**
 * ParallaxPhotoMonument Component
 * 
 * Clean, cinematic 2.5D depth-parallax monument presentation (zero boxes, zero cylinders).
 * Renders the high-resolution archival photograph with responsive 3D tilt,
 * atmospheric golden rim aura, and subtle depth displacement.
 */
export default function ParallaxPhotoMonument({
  photoUrl = '/photos/hampi.jpg',
  mouseRef,
}) {
  const groupRef = useRef();
  const photoMeshRef = useRef();
  const auraRef = useRef();

  // Load high-resolution photograph
  const texture = useTexture(photoUrl);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const mx = mouseRef?.current?.x || 0;
    const my = mouseRef?.current?.y || 0;

    if (groupRef.current) {
      // Smooth 3D tilt and parallax responding to cursor position
      const targetRotY = mx * 0.15;
      const targetRotX = -my * 0.10;
      const targetPosX = mx * 0.25;
      const targetPosY = -my * 0.15;

      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.05);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.05);
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetPosX, 0.05);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.3 + targetPosY, 0.05);
    }

    if (auraRef.current) {
      // Breathing golden atmospheric sunset aura behind the monument
      auraRef.current.material.opacity = 0.25 + Math.sin(t * 1.4) * 0.06;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.3, -3.2]}>
      {/* 1. Soft Golden Horizon Sunset Aura */}
      <mesh ref={auraRef} position={[0, 0.2, -0.2]}>
        <planeGeometry args={[11.5, 7.5]} />
        <meshBasicMaterial
          color="#f59e0b"
          transparent
          opacity={0.25}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 2. Floating High-Res Archival Photographic Canvas (2.5D Parallax) */}
      <mesh ref={photoMeshRef} position={[0, 0, 0]}>
        <planeGeometry args={[9.2, 5.6]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.7}
          metalness={0.05}
          envMapIntensity={0.6}
        />
      </mesh>

      {/* 3. Subtle River Water Reflection Plane */}
      <mesh position={[0, -2.85, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.2, 4.0]} />
        <meshStandardMaterial
          map={texture}
          transparent
          opacity={0.22}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>
    </group>
  );
}
