import React, { useState, useRef } from 'react';
import MonumentArtwork from './MonumentArtwork';
import { useThreeD } from '../context/ThreeDContext';

/**
 * MonumentCard Component (Stage 4 Polish)
 * 
 * Features:
 * - Large visual imagery area with procedural golden-hour artwork
 * - Premium glassmorphism dark aesthetic
 * - Dynamic gold border light that follows cursor coordinates
 * - Smooth spring tilt with layered 3D depth (translateZ for title, tags, buttons)
 * - Live GPS distance indicator
 * - Fallback to flat styling when 3D is toggled OFF
 */
export default function MonumentCard({ monument, index = 0, onSelect }) {
  const { is3DEnabled } = useThreeD();
  const cardRef = useRef(null);

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const [isHovered, setIsHovered] = useState(false);

  // Smooth mouse tilt, glare, and border-light tracking
  const handleMouseMove = (e) => {
    if (!cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Set CSS variables for cursor-following border glow
    cardRef.current.style.setProperty('--mouse-x', `${x}px`);
    cardRef.current.style.setProperty('--mouse-y', `${y}px`);
    cardRef.current.style.setProperty('--border-opacity', '1');

    if (!is3DEnabled) return;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const percentX = (x - centerX) / centerX;
    const percentY = (y - centerY) / centerY;

    const maxTilt = 8.5; // degrees

    setTilt({
      x: -percentY * maxTilt,
      y: percentX * maxTilt,
    });

    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.22,
    });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (cardRef.current) {
      cardRef.current.style.setProperty('--border-opacity', '1');
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ x: 0, y: 0 });
    setGlare((prev) => ({ ...prev, opacity: 0 }));
    if (cardRef.current) {
      cardRef.current.style.setProperty('--border-opacity', '0');
    }
  };

  const transformStyle = is3DEnabled
    ? {
        transform: isHovered
          ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale3d(1.025, 1.025, 1.025)`
          : 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
        transition: isHovered
          ? 'transform 0.12s cubic-bezier(0.16, 1, 0.3, 1)'
          : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        animationDelay: `${index * 90}ms`,
      }
    : {
        transform: 'none',
        transition: 'none',
      };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={() => onSelect(monument)}
      style={transformStyle}
      className={`card-border-glow group relative flex flex-col justify-between rounded-3xl border border-amber-500/25 bg-gradient-to-b from-[#18110b]/85 via-[#120d09]/85 to-[#0b0705]/90 backdrop-blur-xl shadow-2xl shadow-black/80 cursor-pointer overflow-hidden transition-all duration-300 ${
        is3DEnabled
          ? 'preserve-3d animate-card-entrance hover:shadow-[0_15px_35px_rgba(245,158,11,0.18)]'
          : 'hover:border-amber-400/50'
      }`}
    >
      {/* 1. Large Imagery Area with Procedural Artwork */}
      <div className="relative w-full h-48 overflow-hidden rounded-t-3xl border-b border-amber-900/30">
        <MonumentArtwork
          monumentId={monument.id}
          className="transition-transform duration-700 group-hover:scale-105"
        />

        {/* Gradient vignette overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#140e0a] via-transparent to-transparent opacity-90" />

        {/* Distance Badge Floating in Top Right */}
        {monument.formattedDistance && (
          <div className="absolute top-3.5 right-3.5 z-20">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0e0906]/85 border border-amber-400/40 text-amber-300 text-xs font-mono font-bold shadow-lg backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              {monument.formattedDistance}
            </span>
          </div>
        )}

        {/* District & Era pill floating in Top Left */}
        <div className="absolute top-3.5 left-3.5 z-20">
          <span className="px-3 py-1 rounded-full bg-[#0e0906]/85 border border-amber-500/30 text-amber-200 text-xs font-semibold tracking-wider uppercase backdrop-blur-md">
            {monument.district}
          </span>
        </div>
      </div>

      {/* Dynamic soft glare overlay */}
      {is3DEnabled && (
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(251, 191, 36, ${glare.opacity}), transparent 65%)`,
          }}
          className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-30"
        />
      )}

      {/* 2. Card Content Body */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div className={is3DEnabled ? 'translate-z-30 transition-transform duration-200' : ''}>
          <div className="text-[11px] font-mono text-amber-400/80 mb-1.5">
            {monument.dynasty} &bull; {monument.period}
          </div>

          <h3 className="text-xl sm:text-2xl font-bold font-heritage text-amber-100 group-hover:text-amber-300 transition-colors line-clamp-2">
            {monument.name}
          </h3>

          <p className="mt-2.5 text-stone-300/80 text-xs sm:text-sm leading-relaxed line-clamp-3 font-light">
            {monument.shortSummary}
          </p>
        </div>

        {/* 3. Bottom Action Bar */}
        <div
          className={`mt-5 pt-4 border-t border-amber-900/30 flex items-center justify-between ${
            is3DEnabled ? 'translate-z-40' : ''
          }`}
        >
          <span className="text-xs text-amber-300/80 flex items-center gap-1.5 font-medium">
            <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[10px] font-bold">
              ✓
            </span>
            {monument.facts.length} Verified Chronicles
          </span>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500/15 group-hover:bg-amber-500 group-hover:text-stone-950 border border-amber-500/30 group-hover:border-amber-400 text-amber-300 text-xs font-bold transition-all duration-300 shadow-sm">
            <span>Explore</span>
            <svg
              className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}
