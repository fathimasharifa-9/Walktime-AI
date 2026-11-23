import React from 'react';
import { useThreeD } from '../context/ThreeDContext';

/**
 * Radar3DEffect Component
 * 
 * Renders a pulsing 3D radar ring effect with expanding acoustic/sonar waves
 * and a sweeping radar beam to give real-time vitality to nearby detection.
 */
export default function Radar3DEffect({ className = '', isAtLocation = false }) {
  const { is3DEnabled } = useThreeD();

  return (
    <div className={`relative flex items-center justify-center w-28 h-28 ${className}`}>
      {/* 3D Perspective container */}
      <div
        style={{
          transform: is3DEnabled ? 'perspective(500px) rotateX(60deg)' : 'none',
          transformStyle: is3DEnabled ? 'preserve-3d' : 'flat',
        }}
        className="relative w-24 h-24 flex items-center justify-center"
      >
        {/* Ring 1 (Inner) */}
        <div className="absolute inset-0 rounded-full border border-amber-500/40 animate-ping opacity-75" />

        {/* Ring 2 (Middle) */}
        <div className="absolute -inset-2 rounded-full border border-amber-400/30 animate-pulse" />

        {/* Ring 3 (Outer subtle rim) */}
        <div className="absolute -inset-4 rounded-full border border-amber-500/20" />

        {/* Rotating Radar Sweep Cone */}
        {is3DEnabled && (
          <div
            style={{
              background: 'conic-gradient(from 0deg, transparent 70%, rgba(245, 158, 11, 0.4) 100%)',
            }}
            className="absolute -inset-4 rounded-full animate-spin [animation-duration:3s]"
          />
        )}

        {/* Center Beacon */}
        <div
          style={{
            transform: is3DEnabled ? 'translateZ(12px)' : 'none',
          }}
          className={`relative w-6 h-6 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.9)] ${
            isAtLocation
              ? 'bg-gradient-to-r from-emerald-400 to-amber-300'
              : 'bg-gradient-to-r from-amber-500 to-amber-300'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-stone-950 animate-ping" />
        </div>
      </div>
    </div>
  );
}
