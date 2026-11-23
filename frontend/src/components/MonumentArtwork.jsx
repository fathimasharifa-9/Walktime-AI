import React from 'react';

/**
 * MonumentArtwork Component
 * 
 * Renders a rich procedural SVG and CSS illustration capturing each monument
 * in its signature architectural style and golden-hour atmosphere.
 */
export default function MonumentArtwork({ monumentId, className = '' }) {
  switch (monumentId) {
    case 'hampi-virupaksha':
      return (
        <div className={`relative w-full h-full overflow-hidden bg-gradient-to-b from-[#1c0c05] via-[#2c1308] to-[#0c0502] ${className}`}>
          {/* Glowing Sunset Sky */}
          <div className="absolute inset-0 bg-gradient-to-t from-amber-600/30 via-orange-600/20 to-transparent" />
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-400/25 rounded-full blur-2xl" />

          {/* Virupaksha Gopuram Silhouette */}
          <svg viewBox="0 0 320 200" className="absolute bottom-0 inset-x-0 w-full h-full text-[#140b07] fill-current">
            {/* River water */}
            <path d="M 0 200 L 0 170 Q 80 160 160 168 Q 240 176 320 165 L 320 200 Z" className="fill-[#080402]" />
            {/* Foreground Boulders */}
            <path d="M 0 200 L 0 165 Q 40 150 70 175 Q 90 190 110 200 Z" />
            <path d="M 320 200 L 320 160 Q 280 145 250 172 Q 230 190 210 200 Z" />
            {/* Gopuram Tiers */}
            <rect x="125" y="145" width="70" height="25" />
            <rect x="132" y="125" width="56" height="20" />
            <rect x="139" y="105" width="42" height="20" />
            <rect x="145" y="85" width="30" height="20" />
            <rect x="150" y="70" width="20" height="15" />
            {/* Kalasha Pinnacle */}
            <polygon points="160,50 155,70 165,70" className="fill-amber-500" />
            <circle cx="160" cy="48" r="3" className="fill-amber-400" />
            {/* Sanctum Glow */}
            <rect x="154" y="152" width="12" height="18" className="fill-amber-400 animate-pulse" />
          </svg>
        </div>
      );

    case 'badami-caves':
      return (
        <div className={`relative w-full h-full overflow-hidden bg-gradient-to-b from-[#24080e] via-[#3f0f18] to-[#120407] ${className}`}>
          {/* Crimson Ravine Sky */}
          <div className="absolute inset-0 bg-gradient-to-t from-red-600/25 via-rose-600/15 to-transparent" />
          <div className="absolute top-1/3 right-1/4 w-40 h-40 bg-red-500/20 rounded-full blur-2xl" />

          {/* Red Sandstone Cliffs & Rock-cut Caves */}
          <svg viewBox="0 0 320 200" className="absolute bottom-0 inset-x-0 w-full h-full text-[#1a070b] fill-current">
            {/* Cliff Ravines */}
            <path d="M 0 200 L 0 70 Q 90 50 160 85 Q 230 120 320 60 L 320 200 Z" />
            {/* Lake Surface */}
            <rect x="0" y="170" width="320" height="30" className="fill-[#090204]" />
            {/* 4 Cave Openings with Pillar verandas */}
            {[-60, -20, 20, 60].map((xOffset, i) => (
              <g key={i} transform={`translate(${160 + xOffset}, 120)`}>
                <rect x="-12" y="0" width="24" height="25" className="fill-[#050102]" />
                <rect x="-10" y="0" width="3" height="25" className="fill-[#7f1d1d]" />
                <rect x="7" y="0" width="3" height="25" className="fill-[#7f1d1d]" />
                <circle cx="0" cy="12" r="2.5" className="fill-orange-400 animate-pulse" />
              </g>
            ))}
          </svg>
        </div>
      );

    case 'belur-chennakeshava':
      return (
        <div className={`relative w-full h-full overflow-hidden bg-gradient-to-b from-[#090d16] via-[#131b2c] to-[#06080e] ${className}`}>
          {/* Starlight Twilight Sky */}
          <div className="absolute inset-0 bg-gradient-to-t from-amber-500/20 via-sky-600/10 to-transparent" />
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-44 h-44 bg-amber-400/20 rounded-full blur-2xl" />

          {/* Stellate Star Temple Silhouette & Gravity Pillar */}
          <svg viewBox="0 0 320 200" className="absolute bottom-0 inset-x-0 w-full h-full text-[#0d131f] fill-current">
            {/* Star Plinth */}
            <polygon points="160,175 190,185 220,175 200,165 220,155 190,145 160,155 130,145 100,155 120,165 100,175 130,185" className="fill-[#1e293b]" />
            {/* Stepped Vimana Tower */}
            <rect x="135" y="130" width="50" height="25" />
            <rect x="142" y="110" width="36" height="20" />
            <rect x="148" y="90" width="24" height="20" />
            <polygon points="160,65 152,90 168,90" className="fill-amber-500" />
            <circle cx="160" cy="62" r="3.5" className="fill-amber-300" />
            {/* Gravity Pillar in Courtyard */}
            <rect x="70" y="80" width="5" height="95" className="fill-[#334155]" />
            <polygon points="72.5,70 68,80 77,80" className="fill-amber-400" />
            <circle cx="72.5,68" r="2" className="fill-amber-300 animate-pulse" />
          </svg>
        </div>
      );

    case 'mysore-palace':
      return (
        <div className={`relative w-full h-full overflow-hidden bg-gradient-to-b from-[#020512] via-[#091129] to-[#02050e] ${className}`}>
          {/* Midnight Royal Sky with Golden Radiance */}
          <div className="absolute inset-0 bg-gradient-to-t from-amber-500/35 via-yellow-600/15 to-transparent" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-64 h-32 bg-amber-400/30 rounded-full blur-3xl" />

          {/* Mysore Palace Facade with 100,000 Lights */}
          <svg viewBox="0 0 320 200" className="absolute bottom-0 inset-x-0 w-full h-full text-[#080d1e] fill-current">
            {/* Building base */}
            <rect x="30" y="125" width="260" height="55" />
            {/* Central Archways */}
            <rect x="120" y="110" width="80" height="70" />
            {/* Central Grand Dome */}
            <path d="M 135 110 Q 160 65 185 110 Z" className="fill-[#831843]" />
            <polygon points="160,52 157,65 163,65" className="fill-amber-400" />
            {/* Left & Right Corner Domes */}
            <path d="M 40 125 Q 55 95 70 125 Z" className="fill-[#831843]" />
            <path d="M 250 125 Q 265 95 280 125 Z" className="fill-[#831843]" />
            {/* Glowing Golden Bulbs along Roofline and Domes */}
            {Array.from({ length: 28 }).map((_, i) => (
              <circle
                key={i}
                cx={35 + i * 9}
                cy="124"
                r="1.8"
                className="fill-yellow-200 drop-shadow-[0_0_4px_rgba(254,240,138,0.9)]"
              />
            ))}
            {Array.from({ length: 12 }).map((_, i) => (
              <circle
                key={`d-${i}`}
                cx={138 + i * 4}
                cy={105 - Math.sin((i / 11) * Math.PI) * 28}
                r="1.8"
                className="fill-yellow-200 drop-shadow-[0_0_4px_rgba(254,240,138,0.9)]"
              />
            ))}
          </svg>
        </div>
      );

    case 'gol-gumbaz':
    default:
      return (
        <div className={`relative w-full h-full overflow-hidden bg-gradient-to-b from-[#0b0816] via-[#1a1230] to-[#07050d] ${className}`}>
          {/* Deccan Indigo-Purple Dusk Sky */}
          <div className="absolute inset-0 bg-gradient-to-t from-purple-600/25 via-indigo-600/15 to-transparent" />
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-52 h-40 bg-purple-500/20 rounded-full blur-2xl" />

          {/* Gol Gumbaz Monumental Dome & Minarets */}
          <svg viewBox="0 0 320 200" className="absolute bottom-0 inset-x-0 w-full h-full text-[#0a0712] fill-current">
            {/* Cubic Chamber */}
            <rect x="90" y="115" width="140" height="65" />
            {/* Archway */}
            <rect x="140" y="135" width="40" height="45" className="fill-[#040306]" />
            {/* Colossal Hemispherical Dome */}
            <path d="M 100 115 Q 160 35 220 115 Z" className="fill-[#241e33]" />
            <polygon points="160,25 157,35 163,35" className="fill-amber-400" />
            {/* Four Corner Minaret Towers */}
            <rect x="75" y="65" width="15" height="115" />
            <path d="M 72 65 Q 82.5 45 93 65 Z" className="fill-[#241e33]" />
            <rect x="230" y="65" width="15" height="115" />
            <path d="M 227 65 Q 237.5 45 248 65 Z" className="fill-[#241e33]" />
          </svg>
        </div>
      );
  }
}
