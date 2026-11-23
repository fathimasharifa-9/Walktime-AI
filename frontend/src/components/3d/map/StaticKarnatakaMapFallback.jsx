import React from 'react';
import boundaryData from '../../../data/karnatakaBoundary.json';
import monuments from '../../../data/monuments.json';

/**
 * StaticKarnatakaMapFallback Component
 * 
 * Displayed when 3D effects are disabled or WebGL is unsupported.
 * Renders an SVG visualization of the extruded Karnataka map with interactive pins.
 */
export default function StaticKarnatakaMapFallback({
  userCoords,
  nearestMonument,
  onSelectMonument,
}) {
  // Map longitude to SVG X (0 to 400) and latitude to SVG Y (0 to 500, inverted)
  const { minLon, maxLon, minLat, maxLat } = boundaryData.bounds;

  const project = (lon, lat) => {
    const x = ((lon - minLon) / (maxLon - minLon)) * 340 + 30;
    const y = 470 - ((lat - minLat) / (maxLat - minLat)) * 440;
    return [x, y];
  };

  const pointsString = boundaryData.coordinates
    .map(([lon, lat]) => project(lon, lat).join(','))
    .join(' ');

  const userPoint = userCoords ? project(userCoords.longitude, userCoords.latitude) : null;
  const nearestPoint = nearestMonument
    ? project(nearestMonument.longitude, nearestMonument.latitude)
    : null;

  return (
    <div className="relative w-full h-[380px] sm:h-[460px] rounded-3xl border border-amber-500/30 bg-gradient-to-b from-[#160f0a] via-[#100a06] to-[#0a0705] p-4 flex items-center justify-center overflow-hidden shadow-2xl">
      {/* Background radial glow */}
      <div 
        aria-hidden="true" 
        className="absolute inset-0 bg-radial from-amber-500/10 via-transparent to-transparent pointer-events-none" 
      />

      <svg viewBox="0 0 400 500" className="w-full h-full max-w-md max-h-full drop-shadow-[0_0_20px_rgba(245,158,11,0.2)]">
        {/* Animated grid lines in the background */}
        <defs>
          <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(245, 158, 11, 0.08)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#gridPattern)" />

        {/* Karnataka Polygon with glowing gold border */}
        <polygon
          points={pointsString}
          className="fill-amber-950/40 stroke-amber-500/60 transition-all duration-300"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Line from User to Nearest Monument */}
        {userPoint && nearestPoint && (
          <line
            x1={userPoint[0]}
            y1={userPoint[1]}
            x2={nearestPoint[0]}
            y2={nearestPoint[1]}
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            className="animate-pulse"
          />
        )}

        {/* Monument Pins */}
        {monuments.map((m) => {
          const [px, py] = project(m.longitude, m.latitude);
          return (
            <g
              key={m.id}
              onClick={() => onSelectMonument(m)}
              className="cursor-pointer group"
            >
              {/* Outer halo */}
              <circle cx={px} cy={py} r="10" className="fill-amber-500/20 group-hover:fill-amber-400/40 transition-colors" />
              {/* Core jewel */}
              <circle cx={px} cy={py} r="4.5" className="fill-amber-400 stroke-[#18110b] stroke-2" />
              {/* Label */}
              <text
                x={px + 8}
                y={py + 4}
                className="fill-amber-200 text-[10px] font-heritage font-bold pointer-events-none drop-shadow"
              >
                {m.name.split(',')[0]}
              </text>
            </g>
          );
        })}

        {/* User Location GPS Marker */}
        {userPoint && (
          <g>
            <circle cx={userPoint[0]} cy={userPoint[1]} r="12" className="fill-emerald-400/20 animate-ping" />
            <circle cx={userPoint[0]} cy={userPoint[1]} r="5" className="fill-emerald-400 stroke-[#0a0705] stroke-2" />
            <text
              x={userPoint[0] + 8}
              y={userPoint[1] - 4}
              className="fill-emerald-300 text-[9px] font-mono font-bold drop-shadow"
            >
              Your Location
            </text>
          </g>
        )}
      </svg>

      <div className="absolute bottom-3 right-4 text-[10px] font-mono text-amber-400/60 bg-stone-900/80 px-2 py-0.5 rounded border border-amber-900/40">
        2D Karnataka Schematic Map
      </div>
    </div>
  );
}
