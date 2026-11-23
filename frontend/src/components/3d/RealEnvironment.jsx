import React, { useState, useEffect, useRef } from 'react';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';

/**
 * RealEnvironment Component
 * 
 * Sets up Poly Haven HDRI environment reflections and lighting:
 * - Automatically checks for local `public/hdr/golden_sunset_1k.hdr`
 * - Falls back seamlessly to built-in `sunset` preset if local HDR is not yet downloaded
 * - Configures golden-hour key light with soft shadow mapping
 */
export default function RealEnvironment({ mainLightRef }) {
  const [useLocalHdr, setUseLocalHdr] = useState(false);

  useEffect(() => {
    fetch('/hdr/golden_sunset_1k.hdr', { method: 'HEAD' })
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        if (res.ok && !ct.includes('text/html')) {
          setUseLocalHdr(true);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <>
      {/* 1. Real HDRI Environment Reflections & Ambient Lighting */}
      {useLocalHdr ? (
        <Environment files="/hdr/golden_sunset_1k.hdr" environmentIntensity={0.85} />
      ) : (
        <Environment preset="sunset" environmentIntensity={0.85} />
      )}

      {/* 2. Key Golden Hour Directional Sun with Soft Cascading Shadows */}
      <directionalLight
        ref={mainLightRef}
        position={[6, 8, 3]}
        intensity={2.2}
        color="#ffaa3b"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
      />

      {/* 3. Subtle Warm Horizon Rim Fill */}
      <directionalLight
        position={[-6, 4, -8]}
        intensity={1.4}
        color="#f59e0b"
      />
    </>
  );
}
