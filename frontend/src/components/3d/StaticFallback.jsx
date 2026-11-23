import React from 'react';

/**
 * StaticFallback Component
 * 
 * Displayed when WebGL is unavailable, when 'prefers-reduced-motion' is active,
 * or when the user toggles off 3D effects.
 * 
 * Styled to match the new "Karnataka Heritage at Golden Hour" art direction:
 * Deep indigo-to-saffron gradient sky, warm horizon halo, and subtle boulder/temple vector silhouettes.
 */
export default function StaticFallback({ isHero = false }) {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none bg-[#0a0705]">
      {/* Deep indigo-to-saffron sunset sky gradient */}
      <div 
        className="absolute inset-0 bg-gradient-to-b from-[#0b1026] via-[#431407] to-[#1a0a04]" 
      />
      
      {/* Radiant golden sun halo at the horizon */}
      <div 
        className="absolute bottom-1/3 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-t from-amber-500/25 via-orange-600/20 to-transparent rounded-full blur-[100px]" 
      />
      <div 
        className="absolute bottom-1/3 left-1/2 -translate-x-1/2 w-[220px] h-[220px] bg-amber-300/35 rounded-full blur-[60px]" 
      />

      {/* Water reflection horizon bar */}
      <div className="absolute bottom-0 inset-x-0 h-1/3 bg-gradient-to-t from-[#060403] to-[#1a0a05] opacity-90 border-t border-amber-500/20" />

      {isHero && (
        /* Stylised Gopuram and Boulders Silhouette */
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-3xl opacity-25 flex justify-center">
          <svg viewBox="0 0 500 320" className="w-full h-auto text-amber-500 fill-current">
            {/* Left Boulder Outcrop */}
            <path d="M 0 320 L 0 240 Q 60 210 110 260 Q 140 300 170 320 Z" />
            {/* Right Boulder Outcrop */}
            <path d="M 500 320 L 500 230 Q 430 200 380 250 Q 350 290 320 320 Z" />
            {/* Center Gopuram Tiers */}
            <rect x="180" y="270" width="140" height="30" />
            <rect x="195" y="240" width="110" height="30" />
            <rect x="210" y="210" width="80" height="30" />
            <rect x="225" y="180" width="50" height="30" />
            <rect x="235" y="150" width="30" height="30" />
            {/* Kalasha Spire */}
            <polygon points="250,110 242,150 258,150" />
            <circle cx="250" cy="105" r="5" />
          </svg>
        </div>
      )}
    </div>
  );
}
