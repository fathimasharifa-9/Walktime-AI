import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * TWEAKABLE CONSTANTS (Beginner-friendly)
 * Adjust sunset colors, sun position, and glow size here.
 */
export const SKY_CONFIG = {
  // Deep indigo at the zenith (top of the sky)
  zenithColor: '#0b1026',
  // Crimson/amethyst sunset tone in the mid-upper sky
  midSkyColor: '#431407',
  // Burning saffron/terracotta tone near the horizon
  horizonColor: '#ea580c',
  // Radiant golden glow at the horizon line
  groundColor: '#fbbf24',
  // Sun center coordinates [x, y] in UV space (0 to 1)
  sunPosition: [0.5, 0.36],
  // Radius of the bright sun core
  sunRadius: 0.045,
  // Extent of the soft glowing corona surrounding the sun
  coronaRadius: 0.38,
};

// GLSL Vertex Shader: passes UV coordinates to the fragment shader
const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// GLSL Fragment Shader: renders gradient sky and glowing sun disc
const fragmentShader = `
  varying vec2 vUv;
  uniform vec3 uZenithColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGroundColor;
  uniform vec2 uSunPos;
  uniform float uSunRadius;
  uniform float uCoronaRadius;

  void main() {
    // 1. Multi-stop sky gradient from ground to zenith
    vec3 skyColor;
    if (vUv.y < 0.3) {
      float t = vUv.y / 0.3;
      skyColor = mix(uGroundColor, uHorizonColor, t);
    } else if (vUv.y < 0.65) {
      float t = (vUv.y - 0.3) / 0.35;
      skyColor = mix(uHorizonColor, uMidColor, t);
    } else {
      float t = (vUv.y - 0.65) / 0.35;
      skyColor = mix(uMidColor, uZenithColor, t);
    }

    // 2. Glowing Sun Disc and Corona calculation
    float distToSun = distance(vUv, uSunPos);
    
    // Bright golden-white sun core
    float sunDisc = smoothstep(uSunRadius, uSunRadius * 0.7, distToSun);
    
    // Soft outer atmospheric halo/corona
    float corona = smoothstep(uCoronaRadius, 0.0, distToSun) * 0.75;
    
    // Blend sun and corona with the sky gradient
    vec3 sunColor = vec3(1.0, 0.95, 0.85); // Warm white
    vec3 coronaColor = vec3(1.0, 0.75, 0.35); // Warm gold
    
    vec3 finalColor = skyColor + (corona * coronaColor) + (sunDisc * sunColor * 1.5);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

/**
 * SunsetSky Component
 * 
 * Renders a full-backdrop panoramic curved sky dome using a custom GLSL shader.
 * Produces the signature "Karnataka Golden Hour" deep indigo to saffron sunset.
 */
export default function SunsetSky() {
  const uniforms = useMemo(() => {
    return {
      uZenithColor: { value: new THREE.Color(SKY_CONFIG.zenithColor) },
      uMidColor: { value: new THREE.Color(SKY_CONFIG.midSkyColor) },
      uHorizonColor: { value: new THREE.Color(SKY_CONFIG.horizonColor) },
      uGroundColor: { value: new THREE.Color(SKY_CONFIG.groundColor) },
      uSunPos: { value: new THREE.Vector2(...SKY_CONFIG.sunPosition) },
      uSunRadius: { value: SKY_CONFIG.sunRadius },
      uCoronaRadius: { value: SKY_CONFIG.coronaRadius },
    };
  }, []);

  return (
    <mesh position={[0, 4, -18]} rotation={[0, 0, 0]}>
      {/* Large backdrop plane curved slightly into distance */}
      <planeGeometry args={[65, 38]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
      />
    </mesh>
  );
}
