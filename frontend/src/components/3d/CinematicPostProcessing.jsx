import React from 'react';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

/**
 * CinematicPostProcessing Component
 * 
 * Subtle, film-grade post-processing for real lighting:
 * - Bloom: catches bright golden sun reflections and highlights without over-saturation
 * - Vignette: soft focal framing drawing the gaze to the monument
 * - multisampling={0} to guarantee 60fps on standard laptop GPUs
 */
export default function CinematicPostProcessing({ enabled = true }) {
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0} disableNormalPass>
      <Bloom
        luminanceThreshold={0.72}
        luminanceSmoothing={0.35}
        intensity={0.45}
        mipmapBlur
      />
      <Vignette
        eskil={false}
        offset={0.30}
        darkness={0.55}
      />
    </EffectComposer>
  );
}
