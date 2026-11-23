import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * TWEAKABLE SKY PALETTES ACROSS THE JOURNEY
 * Defines the atmospheric colors as the user travels from Hampi to Gol Gumbaz.
 */
const PALETTES = [
  // 0.0 - Hampi: Golden Sunset
  {
    zenith: new THREE.Color('#0b1026'),
    horizon: new THREE.Color('#ea580c'),
    sun: new THREE.Color('#fef08a'),
    ambient: new THREE.Color('#fed7aa'),
    lightIntensity: 2.2,
  },
  // 0.25 - Badami: Crimson Ravine Dusk
  {
    zenith: new THREE.Color('#1c0510'),
    horizon: new THREE.Color('#b91c1c'),
    sun: new THREE.Color('#f97316'),
    ambient: new THREE.Color('#fca5a5'),
    lightIntensity: 1.6,
  },
  // 0.50 - Belur: Amber Starlight Twilight
  {
    zenith: new THREE.Color('#030712'),
    horizon: new THREE.Color('#b45309'),
    sun: new THREE.Color('#f59e0b'),
    ambient: new THREE.Color('#cbd5e1'),
    lightIntensity: 1.3,
  },
  // 0.75 - Mysore Palace: Midnight Illumination
  {
    zenith: new THREE.Color('#020617'),
    horizon: new THREE.Color('#1e1b4b'),
    sun: new THREE.Color('#fef08a'),
    ambient: new THREE.Color('#e2e8f0'),
    lightIntensity: 0.8,
  },
  // 1.0 - Gol Gumbaz: Deep Deccan Indigo Dusk
  {
    zenith: new THREE.Color('#09090b'),
    horizon: new THREE.Color('#4c1d95'),
    sun: new THREE.Color('#c084fc'),
    ambient: new THREE.Color('#ddd6fe'),
    lightIntensity: 0.9,
  },
];

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;

  void main() {
    vec3 sky = mix(uHorizonColor, uZenithColor, smoothstep(0.0, 0.8, vUv.y));
    // Soft horizon sun glow
    float sunGlow = smoothstep(0.4, 0.0, distance(vUv, vec2(0.5, 0.25))) * 0.5;
    gl_FragColor = vec4(sky + (sunGlow * uSunColor), 1.0);
  }
`;

/**
 * DynamicJourneySky Component
 * 
 * Smoothly interpolates the sky backdrop and directional lighting
 * based on native window scroll progress.
 */
export default function DynamicJourneySky({ mainLightRef, scrollProgressRef }) {
  const uniforms = useMemo(() => ({
    uZenithColor: { value: PALETTES[0].zenith.clone() },
    uHorizonColor: { value: PALETTES[0].horizon.clone() },
    uSunColor: { value: PALETTES[0].sun.clone() },
  }), []);

  useFrame(() => {
    const rawOffset = scrollProgressRef?.current ?? 0;
    const offset = Math.min(Math.max(rawOffset, 0), 0.999);

    // Determine palette segment
    const totalSegments = PALETTES.length - 1;
    const segment = offset * totalSegments;
    const index = Math.floor(segment);
    const fraction = segment - index;

    const current = PALETTES[index];
    const next = PALETTES[Math.min(index + 1, totalSegments)];

    // Lerp shader uniforms
    uniforms.uZenithColor.value.lerpColors(current.zenith, next.zenith, fraction);
    uniforms.uHorizonColor.value.lerpColors(current.horizon, next.horizon, fraction);
    uniforms.uSunColor.value.lerpColors(current.sun, next.sun, fraction);

    // Lerp main directional sunlight
    if (mainLightRef?.current) {
      mainLightRef.current.intensity = THREE.MathUtils.lerp(
        current.lightIntensity,
        next.lightIntensity,
        fraction
      );
      mainLightRef.current.color.lerpColors(current.sun, next.sun, fraction);
    }
  });

  return (
    <mesh position={[0, 6, -55]}>
      <planeGeometry args={[140, 75]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
      />
    </mesh>
  );
}
