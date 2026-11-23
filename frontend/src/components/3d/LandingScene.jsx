import React, { useRef, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import RealEnvironment from './RealEnvironment';
import RealTerrain from './RealTerrain';
import HampiMonument from './HampiMonument';
import VolumetricAtmosphere from './VolumetricAtmosphere';
import BadamiVignette from './journey/BadamiVignette';
import BelurVignette from './journey/BelurVignette';
import MysorePalaceVignette from './journey/MysorePalaceVignette';
import GolGumbazVignette from './journey/GolGumbazVignette';
import DynamicJourneySky from './journey/DynamicJourneySky';
import ScrollCameraFlythrough from './journey/ScrollCameraFlythrough';
import CinematicPostProcessing from './CinematicPostProcessing';

/**
 * LandingScene Component
 * 
 * Clean, pure 3D canvas layer:
 * - Fixed background WebGL viewport
 * - Real HDRI Environment & ACES filmic tone mapping
 * - Real 3D GLB Model loader with 2.5D Depth-Parallax Photographic fallback (zero boxes/cylinders)
 * - Pure organic Tungabhadra river plane
 * - Driven by native browser window scroll progress (100% reliable)
 */
export default function LandingScene({
  mouseRef,
  scrollProgressRef,
  isTransitioning,
  onTransitionComplete,
}) {
  const mainLightRef = useRef();
  const [isTabVisible, setIsTabVisible] = useState(true);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <Canvas
      shadows
      camera={{ position: [0, 1.2, 8.4], fov: 46 }}
      dpr={[1, Math.min(window.devicePixelRatio || 1, 2)]}
      frameloop={isTabVisible ? 'always' : 'never'}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      className="w-full h-full"
    >
      {/* Natural Depth Fog matching sunset horizon */}
      <fog attach="fog" args={['#1c0f09', 10, 42]} />

      {/* 1. Real HDRI Environment & Soft Key Sun */}
      <RealEnvironment mainLightRef={mainLightRef} />

      {/* 0. Dynamic Shifting Sky across the odyssey */}
      <DynamicJourneySky
        mainLightRef={mainLightRef}
        scrollProgressRef={scrollProgressRef}
      />

      {/* 1. Hampi Vignette (Real Model / 2.5D Parallax Reconstruction + Organic River) */}
      <group position={[0, 0, 0]}>
        <RealTerrain />
        <HampiMonument mouseRef={mouseRef} />
        <VolumetricAtmosphere />
      </group>

      {/* 2. Badami Vignette (Red Sandstone Ravine & Caves) */}
      <BadamiVignette position={[12, -2.5, -6.5]} />

      {/* 3. Belur Vignette (Soapstone Star Temple & Gravity Pillar) */}
      <BelurVignette position={[4, -2.6, -17.5]} />

      {/* 4. Mysore Palace Vignette (950+ Glowing Electric Bulbs) */}
      <MysorePalaceVignette position={[-8, -2.5, -26.5]} />

      {/* 5. Gol Gumbaz Vignette (Massive Unsupported Dome & Minarets) */}
      <GolGumbazVignette position={[0, -2.2, -37.5]} />

      {/* Spline Flythrough Camera Controller */}
      <ScrollCameraFlythrough
        mouseRef={mouseRef}
        scrollProgressRef={scrollProgressRef}
        isTransitioning={isTransitioning}
        onTransitionComplete={onTransitionComplete}
      />

      {/* Post-Processing: Subtle Bloom, Soft Vignette */}
      <CinematicPostProcessing enabled={isTabVisible} />
    </Canvas>
  );
}
