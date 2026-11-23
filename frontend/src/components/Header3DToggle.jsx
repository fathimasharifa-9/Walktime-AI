import React from 'react';
import { useThreeD } from '../context/ThreeDContext';

/**
 * Header3DToggle Component
 * 
 * Allows users to toggle 3D visual effects on/off.
 * Persists to localStorage and notifies if reduced-motion is in effect.
 */
export default function Header3DToggle({ className = '' }) {
  const { is3DEnabled, toggle3D, isWebGLSupported, reducedMotion } = useThreeD();

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={toggle3D}
        title={
          reducedMotion
            ? '3D effects disabled due to system prefers-reduced-motion setting'
            : !isWebGLSupported
            ? 'WebGL is not supported by your browser'
            : is3DEnabled
            ? 'Click to disable 3D effects'
            : 'Click to enable 3D effects'
        }
        className={`relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border ${
          is3DEnabled
            ? 'bg-amber-950/50 border-amber-500/40 text-amber-300 hover:border-amber-400'
            : 'bg-stone-900/60 border-stone-700/60 text-stone-400 hover:border-stone-500'
        }`}
      >
        {/* 3D Cube Icon */}
        <svg
          className={`w-3.5 h-3.5 transition-transform duration-300 ${is3DEnabled ? 'rotate-12 text-amber-400' : 'text-stone-500'}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"
          />
        </svg>

        <span>3D Scene: {is3DEnabled ? 'ON' : 'OFF'}</span>

        {/* Small status indicator pill */}
        <span
          className={`w-1.5 h-1.5 rounded-full transition-colors ${
            is3DEnabled ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]' : 'bg-stone-600'
          }`}
        />
      </button>

      {reducedMotion && (
        <span className="text-[10px] text-amber-400/60 italic hidden lg:inline">
          (Reduced motion active)
        </span>
      )}
    </div>
  );
}
