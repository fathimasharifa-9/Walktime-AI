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
    <div className="relative flex h-[380px] w-full items-center justify-center overflow-hidden rounded-sm border border-line bg-paper-2 p-4 sm:h-[460px]">
      {/* Background radial glow */}
      <div 
        aria-hidden="true" 
        className="hidden" 
      />

      <svg viewBox="0 0 400 500" className="h-full max-h-full w-full max-w-md">
        {/* Animated grid lines in the background */}
        <defs>
          <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(31, 27, 22, 0.06)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#gridPattern)" />

        {/* Karnataka Polygon with glowing gold border */}
        <polygon
          points={pointsString}
          className="fill-[#e7dccb] stroke-[#b9a88f]"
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
            stroke="#3f5a3a"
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
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectMonument(m);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Open ${m.name}`}
              className="cursor-pointer group focus:outline-none"
            >
              {/* Outer halo */}
              <circle cx={px} cy={py} r="10" className="fill-[#a3401b]/15 transition-colors group-hover:fill-[#a3401b]/30" />
              {/* Core jewel */}
              <circle cx={px} cy={py} r="4.5" className="fill-[#a3401b] stroke-white stroke-2" />
              {/* Label */}
              <text
                x={px + 8}
                y={py + 4}
                className="pointer-events-none fill-[#1f1b16] font-display text-[11px] font-medium"
              >
                {m.name.split(',')[0]}
              </text>
            </g>
          );
        })}

        {/* User Location GPS Marker */}
        {userPoint && (
          <g>
            <circle cx={userPoint[0]} cy={userPoint[1]} r="12" className="fill-[#3f5a3a]/20" />
            <circle cx={userPoint[0]} cy={userPoint[1]} r="5" className="fill-[#3f5a3a] stroke-white stroke-2" />
            <text
              x={userPoint[0] + 8}
              y={userPoint[1] - 4}
              className="fill-[#3f5a3a] text-[10px] font-semibold"
            >
              Your Location
            </text>
          </g>
        )}
      </svg>

      <div className="absolute bottom-3 right-4 text-xs text-ink-3">
        Simplified map
      </div>
    </div>
  );
}
