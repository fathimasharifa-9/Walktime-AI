import React from 'react';
import { useThreeD } from '../context/ThreeDContext';

/**
 * MonumentEmblem3D Component
 * 
 * A rotating 3D decorative emblem inspired by Hoysala/Vijayanagara royal seals.
 * Constructed with layered geometric CSS 3D transforms to strictly abide by
 * the performance constraint: "never render more than ONE WebGL <Canvas> on screen at a time".
 */
export default function MonumentEmblem3D({ className = '' }) {
  const { is3DEnabled } = useThreeD();

  return (
    <div className={`relative w-24 h-24 flex items-center justify-center perspective-[600px] ${className}`}>
      {/* Outer ambient glow */}
      <div 
        aria-hidden="true" 
        className="absolute inset-0 rounded-full bg-amber-500/20 blur-xl pointer-events-none"
      />

      <div className={`relative w-20 h-20 flex items-center justify-center ${is3DEnabled ? 'animate-emblem-spin preserve-3d' : ''}`}>
        {/* Layer 1: Outer Star / Cog Plinth (-8px Z) */}
        <div
          style={{ transform: is3DEnabled ? 'translateZ(-10px)' : 'none' }}
          className="absolute inset-0 rounded-2xl rotate-45 border-2 border-amber-600/40 bg-amber-950/60 shadow-lg"
        />

        {/* Layer 2: Intermediate Octagonal Ring (0px Z) */}
        <div
          style={{ transform: is3DEnabled ? 'translateZ(0px)' : 'none' }}
          className="absolute inset-1 rounded-xl rotate-12 border-2 border-amber-500/60 bg-[#1e150d] flex items-center justify-center"
        >
          {/* Inner decorative cross */}
          <div className="w-10 h-0.5 bg-amber-500/40" />
          <div className="h-10 w-0.5 bg-amber-500/40 absolute" />
        </div>

        {/* Layer 3: Central Golden Sun Pin (+12px Z) */}
        <div
          style={{ transform: is3DEnabled ? 'translateZ(14px)' : 'none' }}
          className="relative w-8 h-8 rounded-full bg-gradient-to-tr from-amber-600 to-amber-300 border border-amber-200 flex items-center justify-center shadow-[0_0_15px_rgba(251,191,36,0.8)]"
        >
          <span className="text-stone-950 font-bold text-xs select-none">
            ⚜
          </span>
        </div>
      </div>
    </div>
  );
}
